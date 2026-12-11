-- =====================================================================
-- DEMO DATA FOR LOCAL TESTING ONLY — DO NOT RUN ON PRODUCTION.
-- Not referenced by config.jsonc, so `db push` / `db reset` never load it.
-- Run by hand against a local database:  psql "$LOCAL_DB_URL" -f supabase/seeds/demo-12-matches.sql
--
-- 6 players, 12 final matches in 2026 (the 7th of each month, 19:00).
-- The same data is the hand-computed fixture in src/lib/__tests__/stats.test.ts.
-- =====================================================================
begin;

do $$
declare
  t uuid := (select id from public.teams where slug = 'eakpam-cumgar');
  s uuid := (select id from public.seasons where team_id = (select id from public.teams where slug = 'eakpam-cumgar') order by starts_on desc limit 1);
begin
  if t is null then raise exception 'team eakpam-cumgar not found'; end if;

  insert into public.players (id, team_id, full_name, display_name, jersey_number, birth_year, position, preferred_foot, status, joined_on, left_on) values
    ('d0000000-0000-4000-8000-000000000001', t, 'Nguyễn Văn Ưng', 'Ưng', 10, 2000, 'MF', 'right', 'active', '2025-01-01', null),
    ('d0000000-0000-4000-8000-000000000002', t, 'Y Bhin Êban', 'Bhin', 1, 1994, 'GK', 'left', 'active', '2025-01-01', null),
    ('d0000000-0000-4000-8000-000000000003', t, 'H''Hen Niê', 'Hen', 9, 2002, 'FW', 'right', 'active', '2026-06-01', null),
    ('d0000000-0000-4000-8000-000000000004', t, 'Trần Đắk', 'Đắk', 7, 1998, 'DF', 'both', 'left', '2025-01-01', '2026-08-31'),
    ('d0000000-0000-4000-8000-000000000005', t, 'Lê Buôn', 'Buôn', 5, 1996, 'DF', 'right', 'active', '2025-01-01', null),
    ('d0000000-0000-4000-8000-000000000006', t, 'Phạm Tâm', 'Tâm', 11, 2001, 'MF', 'left', 'active', '2025-01-01', null);

  insert into public.matches (id, team_id, season_id, played_at, type, opponent_name, side_a_name, side_b_name, field_type, goals_for, goals_against, total_cost, rounding_step, status) values
    ('e0000000-0000-4000-8000-000000000001', t, s, '2026-01-07 19:00+07', 'friendly',   'FC Buôn Đôn', null, null, 7, 3, 1, 500000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000002', t, s, '2026-02-07 19:00+07', 'friendly',   'Cà phê Trung Nguyên', null, null, 7, 2, 2, 400000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000003', t, s, '2026-03-07 19:00+07', 'tournament', 'Giải Cà phê Cup', null, null, 11, 0, 1, 1000000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000004', t, s, '2026-04-07 19:00+07', 'internal',   null, 'Áo cam', 'Áo xanh', 5, 4, 3, 300000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000005', t, s, '2026-05-07 19:00+07', 'friendly',   'FC Ea Tul', null, null, 7, 5, 0, 300000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000006', t, s, '2026-06-07 19:00+07', 'friendly',   'FC Buôn Đôn', null, null, 7, 1, 1, 500000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000007', t, s, '2026-07-07 19:00+07', 'friendly',   'FC Krông Pắc', null, null, 7, 2, 0, 400000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000008', t, s, '2026-08-07 19:00+07', 'friendly',   'FC Ea Tul', null, null, 5, 0, 2, 250000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000009', t, s, '2026-09-07 19:00+07', 'friendly',   'Cà phê Trung Nguyên', null, null, 7, 3, 2, 400000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000010', t, s, '2026-10-07 19:00+07', 'internal',   null, 'Áo cam', 'Áo xanh', 7, 2, 2, 400000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000011', t, s, '2026-11-07 19:00+07', 'friendly',   'FC Krông Pắc', null, null, 7, 1, 0, 300000, 1000, 'final'),
    ('e0000000-0000-4000-8000-000000000012', t, s, '2026-12-07 19:00+07', 'tournament', 'Giải Cà phê Cup', null, null, 11, 2, 3, 1000000, 1000, 'final');

  -- (match, player, goals, side, amount, paid)
  insert into public.match_participants (match_id, team_id, player_id, goals, side, amount_due, is_paid, paid_at)
  select ('e0000000-0000-4000-8000-0000000000' || lpad(m::text, 2, '0'))::uuid, t,
         ('d0000000-0000-4000-8000-00000000000' || p)::uuid, g, sd, amt, paid, case when paid then now() end
    from (values
      (1,1,2,null,100000,true),(1,2,0,null,100000,true),(1,4,1,null,100000,true),(1,5,0,null,100000,true),(1,6,0,null,100000,true),
      (2,1,1,null,100000,true),(2,2,0,null,100000,true),(2,4,1,null,100000,true),(2,5,0,null,100000,false),
      (3,1,0,null,200000,true),(3,2,0,null,200000,true),(3,4,0,null,200000,false),(3,5,0,null,200000,true),(3,6,0,null,200000,true),
      (4,1,3,'A',60000,true),(4,2,0,'A',60000,true),(4,4,2,'B',60000,true),(4,5,1,'B',60000,true),(4,6,1,'A',60000,false),
      (5,1,4,null,100000,true),(5,2,0,null,100000,true),(5,5,1,null,100000,true),
      (6,2,0,null,100000,true),(6,3,1,null,100000,true),(6,4,0,null,100000,false),(6,5,0,null,100000,true),(6,6,0,null,100000,true),
      (7,1,1,null,100000,true),(7,2,0,null,100000,true),(7,3,1,null,100000,true),(7,6,0,null,100000,false),
      (8,1,0,null,50000,true),(8,2,0,null,50000,true),(8,3,0,null,50000,true),(8,4,0,null,50000,false),(8,5,0,null,50000,true),
      (9,1,1,null,100000,false),(9,2,0,null,100000,true),(9,3,2,null,100000,true),(9,5,0,null,100000,true),
      (10,1,1,'A',100000,true),(10,3,1,'B',100000,true),(10,5,0,'A',100000,false),(10,6,0,'B',100000,true),
      (11,2,0,null,100000,true),(11,3,1,null,100000,false),(11,6,0,null,100000,true),
      (12,1,2,null,200000,false),(12,2,0,null,200000,true),(12,3,0,null,200000,false),(12,5,0,null,200000,true),(12,6,0,null,200000,false)
    ) as v(m, p, g, sd, amt, paid);

  -- MVPs: Ưng in M1, M4, M5; Hen in M9.
  update public.matches m set mvp_participant_id = mp.id
    from public.match_participants mp
   where mp.match_id = m.id
     and ((m.id = 'e0000000-0000-4000-8000-000000000001' and mp.player_id = 'd0000000-0000-4000-8000-000000000001')
       or (m.id = 'e0000000-0000-4000-8000-000000000004' and mp.player_id = 'd0000000-0000-4000-8000-000000000001')
       or (m.id = 'e0000000-0000-4000-8000-000000000005' and mp.player_id = 'd0000000-0000-4000-8000-000000000001')
       or (m.id = 'e0000000-0000-4000-8000-000000000009' and mp.player_id = 'd0000000-0000-4000-8000-000000000003'));
end $$;

commit;
