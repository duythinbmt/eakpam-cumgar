-- =====================================================================
-- eakpam-cumgar · initial schema (docs/PLAN.md section 5)
-- Tables, permission functions, RLS, RPCs, storage bucket and seed data.
--
-- New Supabase projects (created after 2026-05-30) do not expose new
-- tables to the Data API automatically, so every grant below is explicit.
-- Grants decide WHICH roles can reach a table; RLS decides WHICH ROWS.
-- =====================================================================

-- Helpers that must not be callable through the Data API live in a
-- schema that is not exposed (only "public" and "graphql_public" are).
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- ========== Enums ==========
create type public.match_type    as enum ('friendly','internal','tournament');
create type public.match_status  as enum ('draft','final');
create type public.player_status as enum ('active','paused','left');
create type public.player_pos    as enum ('GK','DF','MF','FW');
create type public.foot          as enum ('right','left','both');
create type public.kit_kind      as enum ('home','away','training','tournament','other');
create type public.kit_pattern   as enum ('plain','stripes','hoops','halves','sash');
create type public.admin_role    as enum ('owner','admin');

-- ========== Teams & admins ==========
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,40}$'
        and slug not in ('admin','auth','api','login','manifest','icon')),
  name text not null,
  short_name text,
  motto text,
  founded_year int,
  home_city text default 'Ea Kpam, Cư M''gar',
  logo_path text,
  primary_color text default '#B5452A',
  secondary_color text default '#F4ECDF',
  default_field_type smallint default 7 check (default_field_type in (5,7,11)),
  default_kit_id uuid,
  rounding_step int not null default 1000 check (rounding_step >= 1),
  bank_bin text,              -- bank code for VietQR
  bank_account_no text,
  bank_account_name text,
  created_at timestamptz default now()
);

-- People who can create teams and are admins of every team.
create table public.platform_admins (
  email text primary key check (email = lower(email))
);

create table public.team_admins (
  team_id uuid references public.teams(id) on delete cascade,
  email text not null check (email = lower(email)),
  role public.admin_role not null default 'admin',
  created_at timestamptz default now(),
  primary key (team_id, email)
);

-- ========== Squad ==========
create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,           -- "Mùa 2026", "Giải Cà phê Cup 2026"
  starts_on date not null,
  ends_on date,
  created_at timestamptz default now(),
  check (ends_on is null or ends_on >= starts_on)
);
create index on public.seasons (team_id, starts_on desc);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  full_name text not null,
  display_name text,            -- playing name; falls back to full_name
  jersey_number int check (jersey_number between 0 and 99),
  birth_year int check (birth_year between 1940 and 2025),
  position public.player_pos,
  preferred_foot public.foot,
  status public.player_status not null default 'active',
  joined_on date not null default current_date,
  left_on date,
  avatar_path text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index on public.players (team_id);
-- No duplicate jersey numbers among players who have not left the team.
create unique index players_unique_jersey
  on public.players (team_id, jersey_number)
  where status <> 'left' and jersey_number is not null;

create table public.kits (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,
  kind public.kit_kind not null default 'home',
  season_label text,            -- "2026"
  primary_color text not null,
  secondary_color text not null,
  number_color text not null default '#FFFFFF',
  pattern public.kit_pattern not null default 'plain',
  image_path text,
  description text,
  sort_order int default 0,
  created_at timestamptz default now()
);
create index on public.kits (team_id, sort_order);
alter table public.teams add constraint teams_default_kit_fk
  foreign key (default_kit_id) references public.kits(id) on delete set null;

-- ========== Matches ==========
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  season_id uuid references public.seasons(id) on delete set null,
  played_at timestamptz not null default now(),
  type public.match_type not null default 'friendly',
  opponent_name text,           -- null for internal matches
  side_a_name text,             -- internal only, e.g. "Áo cam"
  side_b_name text,
  venue text,
  field_type smallint not null check (field_type in (5,7,11)),
  kit_id uuid references public.kits(id) on delete set null,
  goals_for int not null default 0 check (goals_for >= 0),          -- internal: side A
  goals_against int not null default 0 check (goals_against >= 0),  -- internal: side B
  opponent_own_goals int not null default 0 check (opponent_own_goals >= 0),
  total_cost bigint not null default 0 check (total_cost >= 0),
  cost_breakdown jsonb not null default '{}',   -- {"pitch":..,"water":..,"referee":..,"other":..}
  rounding_step int not null default 1000 check (rounding_step >= 1),
  mvp_participant_id uuid,
  note text,
  status public.match_status not null default 'final',
  -- auth user id, NOT the email: matches are public and admin emails must not leak.
  created_by uuid default auth.uid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index on public.matches (team_id, played_at desc);

create table public.match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid references public.players(id) on delete restrict,
  guest_name text,
  jersey_number int,            -- jersey number snapshot at match time
  side char(1) check (side in ('A','B')),   -- internal matches only
  goals int not null default 0 check (goals >= 0),
  amount_due bigint not null default 0 check (amount_due >= 0),
  amount_overridden boolean not null default false,
  is_paid boolean not null default false,
  paid_at timestamptz,
  payment_note text,
  check ((player_id is not null) <> (guest_name is not null)),
  unique (match_id, player_id)
);
create index on public.match_participants (player_id);
create index on public.match_participants (team_id);
alter table public.matches add constraint matches_mvp_fk
  foreign key (mvp_participant_id) references public.match_participants(id) on delete set null;

-- ========== Tactics ==========
create table public.lineups (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  match_id uuid unique references public.matches(id) on delete cascade,  -- null = template / draft
  name text not null,
  field_type smallint not null check (field_type in (5,7,11)),
  formation text not null check (formation in ('1-2-1','2-1-1','2-3-1','3-2-1','4-3-3','4-4-2')),
  kit_id uuid references public.kits(id) on delete set null,
  is_template boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index on public.lineups (team_id);

create table public.lineup_slots (
  id uuid primary key default gen_random_uuid(),
  lineup_id uuid not null references public.lineups(id) on delete cascade,
  slot_key text not null,       -- 'GK','LCB','ST'... or 'BENCH-1'...
  is_bench boolean not null default false,
  player_id uuid references public.players(id) on delete set null,
  guest_name text,
  jersey_number int,            -- a slot may hold only a number, no player yet
  unique (lineup_id, slot_key)
);
create index on public.lineup_slots (player_id);

-- ========== Announcements & audit ==========
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  title text not null,
  body text,
  is_pinned boolean not null default false,
  created_at timestamptz default now()
);
create index on public.announcements (team_id, is_pinned desc, created_at desc);

create table public.audit_log (
  id bigint generated always as identity primary key,
  team_id uuid not null references public.teams(id) on delete cascade,
  actor_email text,
  action text not null,         -- 'match.create','match.update','player.update','payment.mark'...
  entity_id uuid,
  diff jsonb,
  created_at timestamptz default now()
);
create index on public.audit_log (team_id, created_at desc);

-- =====================================================================
-- 5.1 Permission functions
-- =====================================================================
create or replace function public.current_email()
returns text language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins where email = public.current_email());
$$;

create or replace function public.is_team_admin(p_team uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin()
      or exists (select 1 from public.team_admins
                 where team_id = p_team and email = public.current_email());
$$;

create or replace function public.is_team_owner(p_team uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin()
      or exists (select 1 from public.team_admins
                 where team_id = p_team and email = public.current_email() and role = 'owner');
$$;

-- 'owner' | 'admin' | null for the signed-in user. Platform admins count as owner.
create or replace function public.my_team_role(p_team uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.is_platform_admin() then 'owner'
    else (select role::text from public.team_admins
          where team_id = p_team and email = public.current_email())
  end;
$$;

-- =====================================================================
-- Internal helpers & triggers (private schema, not reachable via API)
-- =====================================================================
create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger players_updated_at before update on public.players
  for each row execute function private.set_updated_at();
create trigger matches_updated_at before update on public.matches
  for each row execute function private.set_updated_at();
create trigger lineups_updated_at before update on public.lineups
  for each row execute function private.set_updated_at();

-- Audit entries are written only through this function (from RPCs and
-- Server-Action-backed RPCs); nobody can insert into audit_log directly.
create or replace function private.log_audit(
  p_team uuid, p_action text, p_entity uuid, p_diff jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_team_admin(p_team) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.audit_log (team_id, actor_email, action, entity_id, diff)
  values (p_team, public.current_email(), p_action, p_entity, p_diff);
end;
$$;

-- Never leave a team without an owner.
create or replace function private.protect_last_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role <> 'owner' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'owner' and new.team_id = old.team_id then
    return new;
  end if;
  -- The team itself is being deleted (cascade): allow.
  if not exists (select 1 from public.teams where id = old.team_id) then
    return coalesce(new, old);
  end if;
  if not exists (
    select 1 from public.team_admins
    where team_id = old.team_id and role = 'owner' and email <> old.email
  ) then
    raise exception 'Không thể xóa hoặc hạ quyền Owner cuối cùng của đội'
      using errcode = 'P0001', hint = 'last_owner';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger team_admins_protect_last_owner
  before update or delete on public.team_admins
  for each row execute function private.protect_last_owner();

-- Rows that point at other rows must stay inside the same team.
create or replace function private.check_participant_team()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.matches where id = new.match_id and team_id = new.team_id) then
    raise exception 'match_participants.team_id does not match the match';
  end if;
  if new.player_id is not null
     and not exists (select 1 from public.players where id = new.player_id and team_id = new.team_id) then
    raise exception 'player belongs to another team';
  end if;
  return new;
end;
$$;

create trigger match_participants_same_team
  before insert or update on public.match_participants
  for each row execute function private.check_participant_team();

create or replace function private.check_lineup_team()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.match_id is not null
     and not exists (select 1 from public.matches where id = new.match_id and team_id = new.team_id) then
    raise exception 'lineup match belongs to another team';
  end if;
  if new.kit_id is not null
     and not exists (select 1 from public.kits where id = new.kit_id and team_id = new.team_id) then
    raise exception 'lineup kit belongs to another team';
  end if;
  return new;
end;
$$;

create trigger lineups_same_team
  before insert or update on public.lineups
  for each row execute function private.check_lineup_team();

create or replace function private.check_lineup_slot_team()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.player_id is not null and not exists (
    select 1 from public.lineups l join public.players p on p.team_id = l.team_id
    where l.id = new.lineup_id and p.id = new.player_id
  ) then
    raise exception 'player belongs to another team';
  end if;
  return new;
end;
$$;

create trigger lineup_slots_same_team
  before insert or update on public.lineup_slots
  for each row execute function private.check_lineup_slot_team();

create or replace function private.check_match_refs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.season_id is not null
     and not exists (select 1 from public.seasons where id = new.season_id and team_id = new.team_id) then
    raise exception 'season belongs to another team';
  end if;
  if new.kit_id is not null
     and not exists (select 1 from public.kits where id = new.kit_id and team_id = new.team_id) then
    raise exception 'kit belongs to another team';
  end if;
  if new.mvp_participant_id is not null
     and not exists (select 1 from public.match_participants
                     where id = new.mvp_participant_id and match_id = new.id) then
    raise exception 'mvp must be a participant of this match';
  end if;
  return new;
end;
$$;

create trigger matches_same_team
  before insert or update on public.matches
  for each row execute function private.check_match_refs();

-- Storage paths look like "{team_id}/logo/...". Returns null if the first
-- folder is not a uuid, so a bad path is denied instead of raising.
create or replace function private.storage_team_id(p_name text)
returns uuid language sql immutable set search_path = '' as $$
  select case
    when split_part(p_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end;
$$;

-- =====================================================================
-- 5.2 Row Level Security (enabled on every table)
-- =====================================================================
alter table public.teams              enable row level security;
alter table public.platform_admins    enable row level security;
alter table public.team_admins        enable row level security;
alter table public.seasons            enable row level security;
alter table public.players            enable row level security;
alter table public.kits               enable row level security;
alter table public.matches            enable row level security;
alter table public.match_participants enable row level security;
alter table public.lineups            enable row level security;
alter table public.lineup_slots       enable row level security;
alter table public.announcements      enable row level security;
alter table public.audit_log          enable row level security;

-- teams: public read (bank_* is the team's receiving account, public on purpose)
create policy teams_select on public.teams for select to anon, authenticated using (true);
create policy teams_insert on public.teams for insert to authenticated
  with check (public.is_platform_admin());
create policy teams_update on public.teams for update to authenticated
  using (public.is_team_admin(id)) with check (public.is_team_admin(id));
create policy teams_delete on public.teams for delete to authenticated
  using (public.is_platform_admin());

-- platform_admins: read by platform admins only, changed only via SQL.
create policy platform_admins_select on public.platform_admins for select to authenticated
  using (public.is_platform_admin());

-- team_admins: emails visible to that team's admins only; owners manage.
create policy team_admins_select on public.team_admins for select to authenticated
  using (public.is_team_admin(team_id));
create policy team_admins_insert on public.team_admins for insert to authenticated
  with check (public.is_team_owner(team_id));
create policy team_admins_update on public.team_admins for update to authenticated
  using (public.is_team_owner(team_id)) with check (public.is_team_owner(team_id));
create policy team_admins_delete on public.team_admins for delete to authenticated
  using (public.is_team_owner(team_id));

-- Simple team-scoped tables: public read, admin write.
create policy seasons_select on public.seasons for select to anon, authenticated using (true);
create policy seasons_write on public.seasons for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

create policy players_select on public.players for select to anon, authenticated using (true);
create policy players_write on public.players for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

create policy kits_select on public.kits for select to anon, authenticated using (true);
create policy kits_write on public.kits for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

create policy announcements_select on public.announcements for select to anon, authenticated using (true);
create policy announcements_write on public.announcements for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

-- matches: public sees final matches; admins also see drafts.
create policy matches_select on public.matches for select to anon, authenticated
  using (status = 'final' or public.is_team_admin(team_id));
create policy matches_write on public.matches for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

-- match_participants: visible when the match is visible.
create policy match_participants_select on public.match_participants for select to anon, authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_id and (m.status = 'final' or public.is_team_admin(m.team_id))
  ));
create policy match_participants_write on public.match_participants for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

-- lineups: templates/drafts and lineups of final matches are public.
create policy lineups_select on public.lineups for select to anon, authenticated
  using (
    match_id is null
    or public.is_team_admin(team_id)
    or exists (select 1 from public.matches m where m.id = match_id and m.status = 'final')
  );
create policy lineups_write on public.lineups for all to authenticated
  using (public.is_team_admin(team_id)) with check (public.is_team_admin(team_id));

-- lineup_slots: follow their lineup.
create policy lineup_slots_select on public.lineup_slots for select to anon, authenticated
  using (exists (select 1 from public.lineups l where l.id = lineup_id));  -- lineups RLS applies
create policy lineup_slots_write on public.lineup_slots for all to authenticated
  using (exists (select 1 from public.lineups l where l.id = lineup_id and public.is_team_admin(l.team_id)))
  with check (exists (select 1 from public.lineups l where l.id = lineup_id and public.is_team_admin(l.team_id)));

-- audit_log: read by team admins; inserts only via private.log_audit; no update/delete.
create policy audit_log_select on public.audit_log for select to authenticated
  using (public.is_team_admin(team_id));

-- =====================================================================
-- Data API grants (explicit: new projects do not auto-expose tables)
-- =====================================================================
grant select on
  public.teams, public.seasons, public.players, public.kits, public.matches,
  public.match_participants, public.lineups, public.lineup_slots, public.announcements
  to anon, authenticated;

grant insert, update, delete on
  public.teams, public.seasons, public.players, public.kits, public.matches,
  public.match_participants, public.lineups, public.lineup_slots, public.announcements
  to authenticated;

-- Admin emails must never reach anonymous visitors, whatever the platform defaults are.
revoke all on public.team_admins, public.platform_admins, public.audit_log from anon;

grant select, insert, update, delete on public.team_admins to authenticated;
grant select on public.platform_admins to authenticated;
grant select on public.audit_log to authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- =====================================================================
-- 5.3 RPC
-- =====================================================================

-- Save the whole match sheet in one transaction.
-- Payload:
-- {
--   "id": uuid|null, "team_id": uuid, "season_id": uuid|null, "played_at": timestamptz,
--   "type": "friendly"|"internal"|"tournament", "opponent_name", "side_a_name", "side_b_name",
--   "venue", "field_type": 5|7|11, "kit_id", "goals_for", "goals_against", "opponent_own_goals",
--   "total_cost", "cost_breakdown": {}, "rounding_step", "note", "status": "draft"|"final",
--   "lineup_id": uuid|null,
--   "participants": [{ "id": uuid|null, "player_id": uuid|null, "guest_name": text|null,
--       "jersey_number", "side": "A"|"B"|null, "goals", "amount_due", "amount_overridden",
--       "is_paid", "payment_note", "is_mvp": bool }]
-- }
-- Existing participants keep their id (matched by id, else by player_id) so paid_at survives edits.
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
begin
  if v_team is null or not public.is_team_admin(v_team) then
    raise exception 'forbidden' using errcode = '42501';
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
      season_id          = nullif(p->>'season_id', '')::uuid,
      played_at          = coalesce((p->>'played_at')::timestamptz, played_at),
      type               = coalesce((p->>'type')::public.match_type, type),
      opponent_name      = nullif(p->>'opponent_name', ''),
      side_a_name        = nullif(p->>'side_a_name', ''),
      side_b_name        = nullif(p->>'side_b_name', ''),
      venue              = nullif(p->>'venue', ''),
      field_type         = coalesce((p->>'field_type')::smallint, field_type),
      kit_id             = nullif(p->>'kit_id', '')::uuid,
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
      field_type, kit_id, goals_for, goals_against, opponent_own_goals, total_cost,
      cost_breakdown, rounding_step, note, status
    ) values (
      v_team,
      nullif(p->>'season_id', '')::uuid,
      coalesce((p->>'played_at')::timestamptz, now()),
      coalesce((p->>'type')::public.match_type, 'friendly'),
      nullif(p->>'opponent_name', ''),
      nullif(p->>'side_a_name', ''),
      nullif(p->>'side_b_name', ''),
      nullif(p->>'venue', ''),
      (p->>'field_type')::smallint,
      nullif(p->>'kit_id', '')::uuid,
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

-- Mark one participant as paid / unpaid.
create or replace function public.set_payment(p_participant uuid, p_paid boolean, p_note text default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_row public.match_participants%rowtype;
begin
  select * into v_row from public.match_participants where id = p_participant;
  if not found then
    raise exception 'participant not found' using errcode = 'P0002';
  end if;
  if not public.is_team_admin(v_row.team_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.match_participants set
    is_paid      = p_paid,
    paid_at      = case when not p_paid then null
                        when v_row.is_paid then v_row.paid_at
                        else now() end,
    payment_note = coalesce(p_note, payment_note)
  where id = p_participant;

  perform private.log_audit(
    v_row.team_id, 'payment.mark', p_participant,
    jsonb_build_object('match_id', v_row.match_id, 'is_paid', p_paid,
                       'was_paid', v_row.is_paid, 'note', p_note)
  );
end;
$$;

-- Per-player stats over final matches in [p_from, p_to] (Asia/Ho_Chi_Minh dates).
-- W/D/L ignore internal matches. Attendance = matches attended / team final
-- matches between joined_on and left_on (within the range) x 100, rounded.
create or replace function public.team_leaderboard(p_team uuid, p_from date default null, p_to date default null)
returns table (
  player_id uuid, full_name text, display_name text, jersey_number int,
  player_position public.player_pos, player_status public.player_status,
  matches_played int, goals int, goals_per_match numeric, attendance_pct int,
  mvp_count int, wins int, draws int, losses int
) language sql stable security invoker set search_path = '' as $$
  with fm as (
    select m.id, m.type, m.goals_for, m.goals_against, m.mvp_participant_id,
           (m.played_at at time zone 'Asia/Ho_Chi_Minh')::date as d
      from public.matches m
     where m.team_id = p_team and m.status = 'final'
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
         count(*) filter (where app.type <> 'internal' and app.goals_for < app.goals_against)::int
    from public.players p
    join att on att.player_id = p.id
    left join app on app.player_id = p.id
   where p.team_id = p_team
   group by p.id
  having count(app.participant_id) > 0 or p.status <> 'left';
$$;

-- One player's profile stats (docs/PLAN.md section 8), as jsonb.
create or replace function public.player_profile_stats(p_player uuid, p_from date default null, p_to date default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  v_team uuid;
  v_base jsonb;
  v_streak int;
  v_max_goals int;
  v_fields jsonb;
  v_positions jsonb;
  v_non_internal int;
begin
  select team_id into v_team from public.players where id = p_player;
  if v_team is null then
    return null;
  end if;

  select to_jsonb(lb) into v_base
    from public.team_leaderboard(v_team, p_from, p_to) lb
   where lb.player_id = p_player;

  with apps as (
    select m.id as match_id, m.played_at, m.field_type, mp.goals,
           row_number() over (order by m.played_at, m.id) as rn_all
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where mp.player_id = p_player and m.status = 'final'
       and (m.played_at at time zone 'Asia/Ho_Chi_Minh')::date
           between coalesce(p_from, '-infinity'::date) and coalesce(p_to, 'infinity'::date)
  ),
  scoring as (
    select rn_all - row_number() over (order by rn_all) as grp
      from apps where goals > 0
  )
  select
    coalesce((select max(cnt) from (select count(*) as cnt from scoring group by grp) s), 0),
    coalesce((select max(goals) from apps), 0),
    jsonb_build_object(
      '5',  (select count(*) from apps where field_type = 5),
      '7',  (select count(*) from apps where field_type = 7),
      '11', (select count(*) from apps where field_type = 11)
    ),
    coalesce((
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
  into v_streak, v_max_goals, v_fields, v_positions;

  v_non_internal := coalesce((v_base->>'wins')::int, 0)
                  + coalesce((v_base->>'draws')::int, 0)
                  + coalesce((v_base->>'losses')::int, 0);

  return coalesce(v_base, jsonb_build_object('player_id', p_player))
    || jsonb_build_object(
      'win_rate_pct', case when v_non_internal > 0
                           then round(100.0 * (v_base->>'wins')::int / v_non_internal)::int
                           else 0 end,
      'longest_scoring_streak', v_streak,
      'max_goals_in_match', v_max_goals,
      'field_types', v_fields,
      'positions', v_positions
    );
end;
$$;

-- Team dues: per person total due / paid / outstanding over final matches.
-- Guests are grouped by name (case-insensitive) with is_guest = true.
create or replace function public.team_billing(p_team uuid)
returns table (
  player_id uuid, name text, jersey_number int, is_guest boolean,
  matches_count int, total_due bigint, total_paid bigint, outstanding bigint
) language sql stable security invoker set search_path = '' as $$
  with fr as (
    select mp.*
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where mp.team_id = p_team and m.status = 'final'
  )
  select p.id, coalesce(p.display_name, p.full_name), p.jersey_number, false,
         count(r.id)::int,
         coalesce(sum(r.amount_due), 0)::bigint,
         coalesce(sum(r.amount_due) filter (where r.is_paid), 0)::bigint,
         coalesce(sum(r.amount_due) filter (where not r.is_paid), 0)::bigint
    from fr r
    join public.players p on p.id = r.player_id
   group by p.id
  union all
  select null::uuid, min(r.guest_name), null::int, true,
         count(r.id)::int,
         coalesce(sum(r.amount_due), 0)::bigint,
         coalesce(sum(r.amount_due) filter (where r.is_paid), 0)::bigint,
         coalesce(sum(r.amount_due) filter (where not r.is_paid), 0)::bigint
    from fr r
   where r.player_id is null
   group by lower(trim(r.guest_name));
$$;

-- =====================================================================
-- Function privileges
-- =====================================================================
-- Functions are executable by PUBLIC by default: lock everything down,
-- then grant exactly what each role needs.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Used inside RLS policies, so every API role must be able to run them.
grant execute on function
  public.current_email(), public.is_platform_admin(),
  public.is_team_admin(uuid), public.is_team_owner(uuid), public.my_team_role(uuid)
  to anon, authenticated;

-- Read RPCs.
grant execute on function
  public.team_leaderboard(uuid, date, date),
  public.player_profile_stats(uuid, date, date),
  public.team_billing(uuid)
  to anon, authenticated;

-- Write RPCs.
grant execute on function
  public.save_match_sheet(jsonb),
  public.set_payment(uuid, boolean, text)
  to authenticated;

-- Internal helpers used by write RPCs and storage policies.
grant execute on function private.log_audit(uuid, text, uuid, jsonb) to authenticated;
grant execute on function private.storage_team_id(text) to authenticated;

grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;

-- =====================================================================
-- Storage: bucket "team-assets" ({team_id}/logo|kits|players/...)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('team-assets', 'team-assets', true)
on conflict (id) do nothing;

create policy team_assets_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'team-assets');
create policy team_assets_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'team-assets' and private.storage_team_id(name) is not null and public.is_team_admin(private.storage_team_id(name)));
create policy team_assets_update on storage.objects for update to authenticated
  using (bucket_id = 'team-assets' and private.storage_team_id(name) is not null and public.is_team_admin(private.storage_team_id(name)))
  with check (bucket_id = 'team-assets' and private.storage_team_id(name) is not null and public.is_team_admin(private.storage_team_id(name)));
create policy team_assets_delete on storage.objects for delete to authenticated
  using (bucket_id = 'team-assets' and private.storage_team_id(name) is not null and public.is_team_admin(private.storage_team_id(name)));

-- =====================================================================
-- Seed
-- =====================================================================
insert into public.platform_admins (email) values ('duythin1233@gmail.com');

with t as (
  insert into public.teams (slug, name, short_name)
  values ('eakpam-cumgar', 'FC Ea Kpam', 'Ea Kpam')
  returning id
), a as (
  insert into public.team_admins (team_id, email, role)
  select id, 'duythin1233@gmail.com', 'owner' from t
)
insert into public.seasons (team_id, name, starts_on)
select id, 'Mùa 2026', date '2026-01-01' from t;
