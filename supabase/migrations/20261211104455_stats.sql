-- =====================================================================
-- Phase 5: finish the stats RPCs (docs/PLAN.md sections 5.3 and 8)
--
-- Both functions now also accept p_season (filter by matches.season_id),
-- and return hat-trick counts. player_profile_stats adds poker counts,
-- the best single match, goals per month and the field type split.
--
-- Rules (unchanged):
--   * only final matches count; dates are Asia/Ho_Chi_Minh calendar days
--   * W/D/L ignore internal matches
--   * attendance = matches attended / team final matches in the range that
--     fall between joined_on and left_on (if any), x 100, rounded
-- Both stay SECURITY INVOKER so RLS still applies.
-- =====================================================================

drop function if exists public.player_profile_stats(uuid, date, date);
drop function if exists public.team_leaderboard(uuid, date, date);

create function public.team_leaderboard(
  p_team uuid, p_from date default null, p_to date default null, p_season uuid default null
)
returns table (
  player_id uuid, full_name text, display_name text, jersey_number int,
  player_position public.player_pos, player_status public.player_status,
  matches_played int, goals int, goals_per_match numeric, attendance_pct int,
  mvp_count int, wins int, draws int, losses int, hat_tricks int
) language sql stable security invoker set search_path = '' as $$
  with fm as (
    select m.id, m.type, m.goals_for, m.goals_against, m.mvp_participant_id,
           (m.played_at at time zone 'Asia/Ho_Chi_Minh')::date as d
      from public.matches m
     where m.team_id = p_team and m.status = 'final'
       and (p_season is null or m.season_id = p_season)
       and (m.played_at at time zone 'Asia/Ho_Chi_Minh')::date
           between coalesce(p_from, '-infinity'::date) and coalesce(p_to, 'infinity'::date)
  ),
  app as (
    select mp.player_id, mp.id as participant_id, mp.goals, fm.*
      from public.match_participants mp
      join fm on fm.id = mp.match_id
     where mp.player_id is not null
  ),
  att as (
    select p.id as player_id,
           (select count(*) from fm
             where fm.d >= p.joined_on and (p.left_on is null or fm.d <= p.left_on)) as n_eligible,
           (select count(*) from app a
             where a.player_id = p.id and a.d >= p.joined_on
               and (p.left_on is null or a.d <= p.left_on)) as n_attended
      from public.players p
     where p.team_id = p_team
  )
  select p.id, p.full_name, p.display_name, p.jersey_number, p.position, p.status,
         count(app.participant_id)::int,
         coalesce(sum(app.goals), 0)::int,
         coalesce(round(sum(app.goals)::numeric / nullif(count(app.participant_id), 0), 2), 0),
         coalesce(round(100.0 * max(att.n_attended) / nullif(max(att.n_eligible), 0)), 0)::int,
         count(*) filter (where app.mvp_participant_id = app.participant_id)::int,
         count(*) filter (where app.type <> 'internal' and app.goals_for > app.goals_against)::int,
         count(*) filter (where app.type <> 'internal' and app.goals_for = app.goals_against)::int,
         count(*) filter (where app.type <> 'internal' and app.goals_for < app.goals_against)::int,
         count(*) filter (where app.goals >= 3)::int
    from public.players p
    join att on att.player_id = p.id
    left join app on app.player_id = p.id
   where p.team_id = p_team
   group by p.id
  having count(app.participant_id) > 0 or p.status <> 'left';
$$;

create function public.player_profile_stats(
  p_player uuid, p_from date default null, p_to date default null, p_season uuid default null
)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  v_team uuid;
  v_base jsonb;
  v_extra jsonb;
  v_non_internal int;
begin
  select team_id into v_team from public.players where id = p_player;
  if v_team is null then
    return null;
  end if;

  select to_jsonb(lb) into v_base
    from public.team_leaderboard(v_team, p_from, p_to, p_season) lb
   where lb.player_id = p_player;

  with apps as (
    select m.id as match_id, m.played_at, m.field_type, mp.goals,
           to_char(m.played_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') as month,
           row_number() over (order by m.played_at, m.id) as rn_all
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where mp.player_id = p_player and m.status = 'final'
       and (p_season is null or m.season_id = p_season)
       and (m.played_at at time zone 'Asia/Ho_Chi_Minh')::date
           between coalesce(p_from, '-infinity'::date) and coalesce(p_to, 'infinity'::date)
  ),
  -- Gaps and islands: consecutive appearances with at least one goal.
  scoring as (
    select rn_all - row_number() over (order by rn_all) as grp
      from apps where goals > 0
  ),
  best as (
    select match_id, goals from apps where goals > 0 order by goals desc, played_at desc limit 1
  )
  select jsonb_build_object(
    'longest_scoring_streak', coalesce((select max(cnt) from (select count(*) as cnt from scoring group by grp) s), 0),
    'max_goals_in_match', coalesce((select goals from best), 0),
    'best_match_id', (select match_id from best),
    'pokers', (select count(*) from apps where goals >= 4),
    'field_types', jsonb_build_object(
      '5',  (select count(*) from apps where field_type = 5),
      '7',  (select count(*) from apps where field_type = 7),
      '11', (select count(*) from apps where field_type = 11)
    ),
    'goals_by_month', coalesce((
      select jsonb_agg(jsonb_build_object('month', month, 'goals', g, 'matches', n) order by month)
        from (select month, sum(goals)::int as g, count(*)::int as n from apps group by month) gm
    ), '[]'),
    'positions', coalesce((
      select jsonb_agg(jsonb_build_object('slot_key', slot_key, 'count', cnt) order by cnt desc, slot_key)
        from (
          select ls.slot_key, count(*) as cnt
            from public.lineup_slots ls
            join public.lineups l on l.id = ls.lineup_id
            join apps on apps.match_id = l.match_id
           where ls.player_id = p_player and not ls.is_bench
           group by ls.slot_key
        ) pos
    ), '[]')
  ) into v_extra;

  v_non_internal := coalesce((v_base->>'wins')::int, 0)
                  + coalesce((v_base->>'draws')::int, 0)
                  + coalesce((v_base->>'losses')::int, 0);

  return coalesce(v_base, jsonb_build_object('player_id', p_player, 'matches_played', 0, 'goals', 0))
    || v_extra
    || jsonb_build_object(
      'win_rate_pct', case when v_non_internal > 0
                           then round(100.0 * (v_base->>'wins')::int / v_non_internal)::int
                           else 0 end
    );
end;
$$;

revoke execute on function public.team_leaderboard(uuid, date, date, uuid) from public;
revoke execute on function public.player_profile_stats(uuid, date, date, uuid) from public;
grant execute on function public.team_leaderboard(uuid, date, date, uuid) to anon, authenticated, service_role;
grant execute on function public.player_profile_stats(uuid, date, date, uuid) to anon, authenticated, service_role;
