-- =====================================================================
-- Several receiving accounts per team; each match picks one.
-- - bank_accounts: the team's accounts (public on purpose: they are shown
--   with VietQR), one of them the default.
-- - matches.bank_account_id: where this match's money goes. null = the
--   team's default (also after the chosen account is deleted).
-- - The single account in teams.bank_* is copied over as the default and
--   every existing match is pinned to it. teams.bank_* is no longer read by
--   the app; drop it in a later migration once this one is live.
-- =====================================================================

create table public.bank_accounts (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams (id) on delete cascade,
  label        text check (label is null or char_length(label) <= 40),
  bin          text not null check (bin ~ '^[0-9]{6}$'),
  account_no   text not null check (account_no ~ '^[0-9]{6,20}$'),
  account_name text check (account_name is null or char_length(account_name) <= 50),
  is_default   boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (id, team_id) -- target of the matches FK below (keeps the account in the match's team)
);
create index on public.bank_accounts (team_id);
create unique index bank_accounts_one_default on public.bank_accounts (team_id) where is_default;

alter table public.bank_accounts enable row level security;
create policy bank_accounts_select on public.bank_accounts for select to anon, authenticated using (true);
create policy bank_accounts_write on public.bank_accounts for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

grant select on public.bank_accounts to anon, authenticated;
grant insert, update, delete on public.bank_accounts to authenticated;
grant all on public.bank_accounts to service_role;

create trigger audit_bank_accounts after insert or update or delete on public.bank_accounts
  for each row execute function private.audit_row();

-- A match can only point at an account of its own team.
alter table public.matches add column bank_account_id uuid;
alter table public.matches
  add constraint matches_bank_account_fk
  foreign key (bank_account_id, team_id) references public.bank_accounts (id, team_id)
  on delete set null (bank_account_id);
create index on public.matches (bank_account_id);

-- Carry over the current single account.
insert into public.bank_accounts (team_id, bin, account_no, account_name, is_default)
select id, bank_bin, bank_account_no, bank_account_name, true
  from public.teams
 where bank_bin ~ '^[0-9]{6}$' and bank_account_no ~ '^[0-9]{6,20}$';

update public.matches m
   set bank_account_id = b.id
  from public.bank_accounts b
 where b.team_id = m.team_id and b.is_default;

comment on column public.teams.bank_bin is 'Deprecated: moved to bank_accounts.';
comment on column public.teams.bank_account_no is 'Deprecated: moved to bank_accounts.';
comment on column public.teams.bank_account_name is 'Deprecated: moved to bank_accounts.';

-- Make one account the default (both updates in one transaction, so the
-- one-default index never sees two).
create or replace function public.set_default_bank_account(p_account uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_team uuid;
begin
  select team_id into v_team from public.bank_accounts where id = p_account;
  if v_team is null then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  if not public.is_team_admin(v_team) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.bank_accounts set is_default = false where team_id = v_team and is_default and id <> p_account;
  update public.bank_accounts set is_default = true where id = p_account and not is_default;
end;
$$;
revoke execute on function public.set_default_bank_account(uuid) from public, anon;
grant execute on function public.set_default_bank_account(uuid) to authenticated;

-- save_match_sheet: unchanged except that it stores bank_account_id.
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
        is_paid           = v_paid,
        paid_at           = case when not v_paid then null
                                 when v_old_paid then v_old_paid_at
                                 else now() end,
        payment_note      = nullif(v_part->>'payment_note', '')
      where id = v_pid;
    else
      insert into public.match_participants (
        match_id, team_id, player_id, guest_name, jersey_number, side, goals,
        amount_due, amount_overridden, is_paid, paid_at, payment_note
      ) values (
        v_match, v_team, v_player,
        case when v_player is null then nullif(trim(v_part->>'guest_name'), '') end,
        coalesce((v_part->>'jersey_number')::int,
                 (select jersey_number from public.players where id = v_player)),
        nullif(v_part->>'side', ''),
        coalesce((v_part->>'goals')::int, 0),
        coalesce((v_part->>'amount_due')::bigint, 0),
        coalesce((v_part->>'amount_overridden')::boolean, false),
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
