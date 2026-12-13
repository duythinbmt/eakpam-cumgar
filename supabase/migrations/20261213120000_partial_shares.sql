-- =====================================================================
-- Partial shares: a participant can pay 50% / 75% / 80% of a full share.
-- - match_participants.share_pct: percent of a full share (null = full).
--   Kept so the match sheet can recompute the split when the match is
--   edited; amount_due stays the source of truth for what is owed.
-- - A fixed amount (amount_overridden) and a share never go together.
-- =====================================================================

alter table public.match_participants
  add column share_pct smallint
    check (share_pct is null or (share_pct between 1 and 99));
alter table public.match_participants
  add constraint match_participants_share_or_override
    check (share_pct is null or not amount_overridden);

-- save_match_sheet: as in 20261213100000_bank_accounts, plus share_pct per participant.
create or replace function public.save_match_sheet(p jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_team    uuid := (p->>'team_id')::uuid;
  v_match   uuid := nullif(p->>'id', '')::uuid;
  v_before  jsonb;
  v_part    jsonb;
  v_pid     uuid;
  v_player  uuid;
  v_old_paid boolean;
  v_old_paid_at timestamptz;
  v_paid    boolean;
  v_keep    uuid[] := '{}';
  v_mvp     uuid;
  v_lineup  uuid := nullif(p->>'lineup_id', '')::uuid;
  v_season  uuid := nullif(p->>'season_id', '')::uuid;
  v_bank    uuid := nullif(p->>'bank_account_id', '')::uuid;
  v_played  timestamptz := coalesce((p->>'played_at')::timestamptz, now());
  v_count   int;
begin
  if v_team is null or not public.is_team_admin(v_team) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Participants: each member at most once, guests need a name.
  select count(*) into v_count
    from jsonb_array_elements(coalesce(p->'participants', '[]')) e
   where nullif(e->>'player_id', '') is null and nullif(trim(e->>'guest_name'), '') is null;
  if v_count > 0 then
    raise exception 'participant without player or guest name' using errcode = '22023';
  end if;
  select count(*) - count(distinct e->>'player_id') into v_count
    from jsonb_array_elements(coalesce(p->'participants', '[]')) e
   where nullif(e->>'player_id', '') is not null;
  if v_count > 0 then
    raise exception 'duplicate participant' using errcode = '22023';
  end if;

  -- The receiving account must belong to the team (the FK says so too; this gives a clear error).
  if v_bank is not null and not exists (select 1 from public.bank_accounts where id = v_bank and team_id = v_team) then
    raise exception 'bank account not in team' using errcode = '22023';
  end if;

  -- No season given: pick the season whose dates contain the match day.
  if v_season is null then
    select s.id into v_season
      from public.seasons s
     where s.team_id = v_team
       and (v_played at time zone 'Asia/Ho_Chi_Minh')::date >= s.starts_on
       and (s.ends_on is null or (v_played at time zone 'Asia/Ho_Chi_Minh')::date <= s.ends_on)
     order by s.starts_on desc
     limit 1;
  end if;

  if v_match is not null then
    select jsonb_build_object(
             'match', to_jsonb(m),
             'participants', coalesce((select jsonb_agg(to_jsonb(mp) order by mp.id)
                                       from public.match_participants mp where mp.match_id = m.id), '[]'))
      into v_before
      from public.matches m where m.id = v_match and m.team_id = v_team;
    if v_before is null then
      raise exception 'match not found' using errcode = 'P0002';
    end if;

    update public.matches set
      season_id          = v_season,
      played_at          = v_played,
      type               = coalesce((p->>'type')::public.match_type, type),
      opponent_name      = nullif(p->>'opponent_name', ''),
      side_a_name        = nullif(p->>'side_a_name', ''),
      side_b_name        = nullif(p->>'side_b_name', ''),
      venue              = nullif(p->>'venue', ''),
      field_type         = coalesce((p->>'field_type')::smallint, field_type),
      kit_id             = nullif(p->>'kit_id', '')::uuid,
      bank_account_id    = v_bank,
      goals_for          = coalesce((p->>'goals_for')::int, 0),
      goals_against      = coalesce((p->>'goals_against')::int, 0),
      opponent_own_goals = coalesce((p->>'opponent_own_goals')::int, 0),
      total_cost         = coalesce((p->>'total_cost')::bigint, 0),
      cost_breakdown     = coalesce(p->'cost_breakdown', '{}'),
      rounding_step      = coalesce((p->>'rounding_step')::int, rounding_step),
      note               = nullif(p->>'note', ''),
      status             = coalesce((p->>'status')::public.match_status, status),
      mvp_participant_id = null
    where id = v_match;
  else
    insert into public.matches (
      team_id, season_id, played_at, type, opponent_name, side_a_name, side_b_name, venue,
      field_type, kit_id, bank_account_id, goals_for, goals_against, opponent_own_goals, total_cost,
      cost_breakdown, rounding_step, note, status
    ) values (
      v_team,
      v_season,
      v_played,
      coalesce((p->>'type')::public.match_type, 'friendly'),
      nullif(p->>'opponent_name', ''),
      nullif(p->>'side_a_name', ''),
      nullif(p->>'side_b_name', ''),
      nullif(p->>'venue', ''),
      (p->>'field_type')::smallint,
      nullif(p->>'kit_id', '')::uuid,
      v_bank,
      coalesce((p->>'goals_for')::int, 0),
      coalesce((p->>'goals_against')::int, 0),
      coalesce((p->>'opponent_own_goals')::int, 0),
      coalesce((p->>'total_cost')::bigint, 0),
      coalesce(p->'cost_breakdown', '{}'),
      coalesce((p->>'rounding_step')::int, 1000),
      nullif(p->>'note', ''),
      coalesce((p->>'status')::public.match_status, 'final')
    ) returning id into v_match;
  end if;

  -- Sync participants.
  for v_part in select * from jsonb_array_elements(coalesce(p->'participants', '[]'))
  loop
    v_player := nullif(v_part->>'player_id', '')::uuid;
    v_paid   := coalesce((v_part->>'is_paid')::boolean, false);
    v_pid    := null;

    select id, is_paid, paid_at into v_pid, v_old_paid, v_old_paid_at
      from public.match_participants
     where match_id = v_match
       and (id = nullif(v_part->>'id', '')::uuid or (v_player is not null and player_id = v_player))
     order by (id = nullif(v_part->>'id', '')::uuid) desc nulls last
     limit 1;

    if v_pid is not null then
      update public.match_participants set
        player_id         = v_player,
        guest_name        = case when v_player is null then nullif(trim(v_part->>'guest_name'), '') end,
        jersey_number     = coalesce((v_part->>'jersey_number')::int,
                              (select jersey_number from public.players where id = v_player)),
        side              = nullif(v_part->>'side', ''),
        goals             = coalesce((v_part->>'goals')::int, 0),
        amount_due        = coalesce((v_part->>'amount_due')::bigint, 0),
        amount_overridden = coalesce((v_part->>'amount_overridden')::boolean, false),
        share_pct         = nullif(v_part->>'share_pct', '')::smallint,
        is_paid           = v_paid,
        paid_at           = case when not v_paid then null
                                 when v_old_paid then v_old_paid_at
                                 else now() end,
        payment_note      = nullif(v_part->>'payment_note', '')
      where id = v_pid;
    else
      insert into public.match_participants (
        match_id, team_id, player_id, guest_name, jersey_number, side, goals,
        amount_due, amount_overridden, share_pct, is_paid, paid_at, payment_note
      ) values (
        v_match, v_team, v_player,
        case when v_player is null then nullif(trim(v_part->>'guest_name'), '') end,
        coalesce((v_part->>'jersey_number')::int,
                 (select jersey_number from public.players where id = v_player)),
        nullif(v_part->>'side', ''),
        coalesce((v_part->>'goals')::int, 0),
        coalesce((v_part->>'amount_due')::bigint, 0),
        coalesce((v_part->>'amount_overridden')::boolean, false),
        nullif(v_part->>'share_pct', '')::smallint,
        v_paid,
        case when v_paid then now() end,
        nullif(v_part->>'payment_note', '')
      ) returning id into v_pid;
    end if;

    v_keep := v_keep || v_pid;
    if coalesce((v_part->>'is_mvp')::boolean, false) and v_mvp is null then
      v_mvp := v_pid;
    end if;
  end loop;

  delete from public.match_participants
   where match_id = v_match and not (id = any (v_keep));

  update public.matches set mvp_participant_id = v_mvp where id = v_match;

  -- Attach the lineup (one lineup per match).
  if v_lineup is not null then
    update public.lineups set match_id = null
     where match_id = v_match and id <> v_lineup;
    update public.lineups set match_id = v_match
     where id = v_lineup and team_id = v_team;
  end if;

  perform private.log_audit(
    v_team,
    case when v_before is null then 'match.create' else 'match.update' end,
    v_match,
    jsonb_build_object('before', v_before, 'after', p)
  );

  return v_match;
end;
$$;

revoke execute on function public.save_match_sheet(jsonb) from public, anon;
grant execute on function public.save_match_sheet(jsonb) to authenticated;
