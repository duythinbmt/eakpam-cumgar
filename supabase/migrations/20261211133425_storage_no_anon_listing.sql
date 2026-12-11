-- =====================================================================
-- Security review F1: visitors can no longer list the team-assets bucket.
--
-- Before: the select policy allowed anon, so anyone could call
-- /storage/v1/object/list/team-assets and get every file name.
-- After: only admins of the team can select objects in its own folder
-- (needed to remove/replace files). Visitors, next/image and the share
-- images keep working: the bucket is public and public URLs
-- (/storage/v1/object/public/...) do not go through RLS.
-- =====================================================================

drop policy if exists team_assets_read on storage.objects;

create policy team_assets_read on storage.objects for select to authenticated
  using (
    bucket_id = 'team-assets'
    and private.storage_team_id(name) is not null
    and public.is_team_admin(private.storage_team_id(name))
  );
