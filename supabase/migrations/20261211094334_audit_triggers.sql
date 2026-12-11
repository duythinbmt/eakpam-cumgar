-- =====================================================================
-- Automatic audit log for admin edits (Phase 2)
--
-- Every INSERT / UPDATE / DELETE on the admin-managed tables writes one
-- audit_log row, so no Server Action can forget to log. Matches and payments
-- are already audited inside save_match_sheet / set_payment (with richer
-- diffs), so they are not covered here.
-- =====================================================================

create or replace function private.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old  jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new  jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row  jsonb := coalesce(v_new, v_old);
  v_team uuid;
  v_diff jsonb;
begin
  v_team := case when tg_table_name = 'teams'
                 then (v_row->>'id')::uuid
                 else (v_row->>'team_id')::uuid end;

  -- The team itself is being deleted (cascade): nothing to attach the entry to.
  if v_team is null or not exists (select 1 from public.teams where id = v_team) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    select jsonb_object_agg(n.key, jsonb_build_object('from', v_old->n.key, 'to', n.value))
      into v_diff
      from jsonb_each(v_new) n
     where n.key not in ('updated_at')
       and (v_old->n.key) is distinct from n.value;
    if v_diff is null then
      return null;  -- nothing really changed
    end if;
  elsif tg_op = 'INSERT' then
    v_diff := jsonb_build_object('new', v_new);
  else
    v_diff := jsonb_build_object('old', v_old);
  end if;

  -- team_admins has no id column; keep the email in the diff instead.
  if tg_table_name = 'team_admins' then
    v_diff := v_diff || jsonb_build_object('email', v_row->>'email');
  end if;

  insert into public.audit_log (team_id, actor_email, action, entity_id, diff)
  values (
    v_team,
    nullif(public.current_email(), ''),
    tg_table_name || '.' || lower(tg_op),
    case when tg_table_name = 'team_admins' then null else (v_row->>'id')::uuid end,
    v_diff
  );
  return null;
end;
$$;

revoke execute on function private.audit_row() from public, anon, authenticated;

create trigger audit_teams         after insert or update or delete on public.teams
  for each row execute function private.audit_row();
create trigger audit_team_admins   after insert or update or delete on public.team_admins
  for each row execute function private.audit_row();
create trigger audit_seasons       after insert or update or delete on public.seasons
  for each row execute function private.audit_row();
create trigger audit_players       after insert or update or delete on public.players
  for each row execute function private.audit_row();
create trigger audit_kits          after insert or update or delete on public.kits
  for each row execute function private.audit_row();
create trigger audit_announcements after insert or update or delete on public.announcements
  for each row execute function private.audit_row();

-- =====================================================================
-- Storage hardening: team-assets only accepts images, max 5 MB per file
-- (the app compresses to WebP in the browser before uploading).
-- =====================================================================
update storage.buckets
   set allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg'],
       file_size_limit = 5242880
 where id = 'team-assets';
