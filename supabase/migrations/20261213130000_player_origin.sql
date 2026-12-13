-- =====================================================================
-- Player origin ("Xuất xứ" on the player card): where the player is from.
-- Null = the card shows the team's home, "Ea Kpam · Cư M'gar".
-- players is already readable by anon (players_select), so no new grant.
-- =====================================================================

alter table public.players
  add column origin text check (origin is null or char_length(origin) between 1 and 60);
