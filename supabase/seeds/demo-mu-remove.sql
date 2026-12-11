-- =====================================================================
-- Remove the Man United-style demo data (supabase/seeds/demo-mu.sql).
-- Only rows whose id starts with c0ffee00- are deleted; real players,
-- matches and dues are untouched. Run in Supabase Dashboard → SQL Editor,
-- then Admin dashboard → "Làm mới trang công khai".
-- =====================================================================
begin;
-- Deleting the matches also deletes their participants (on delete cascade).
delete from public.matches where id::text like 'c0ffee00-%';
-- Demo players (only possible once their demo matches are gone).
delete from public.players where id::text like 'c0ffee00-%';
commit;
