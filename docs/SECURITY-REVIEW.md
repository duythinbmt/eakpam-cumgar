# Security review — Phase 8

Date: 2026-12-11. Scope: database (RLS, grants, RPCs, triggers), Supabase Storage,
Server Actions, route handlers, auth flow, HTTP headers. Sources: the four
migrations in `supabase/migrations/`, `src/actions/**`, `src/app/**/route.ts(x)`,
`src/lib/auth.ts`, `src/proxy.ts`, plus read-only requests against the live
project with the public (anon) key.

**Result: no blocking issue.** The only finding (F1, low: anonymous storage
listing) is fixed by migration `20261211133425_storage_no_anon_listing.sql`.

## 1. Row Level Security: every table

| Table | RLS | anon read | authenticated write |
|---|---|---|---|
| teams | on | yes (`bank_*` is deprecated, see bank_accounts) | insert/delete: platform admin; update: team admin |
| bank_accounts | on | yes (receiving accounts, public on purpose) | team admin of the row's `team_id` |
| platform_admins | on | **no** (grant revoked) | none (SQL only) |
| team_admins | on | **no** (grant revoked) | owners of that team (`is_team_owner`) |
| seasons, players, kits, announcements | on | yes | team admin of the row's `team_id` |
| matches | on | final matches only | team admin |
| match_participants | on | when the match is visible | team admin |
| lineups | on | templates/drafts and lineups of final matches | team admin |
| lineup_slots | on | follows its lineup (lineups RLS) | team admin of the lineup's team |
| audit_log | on | **no** (grant revoked) | none (insert only via `private.log_audit` / triggers) |

All 12 tables in `public` have `enable row level security` (init migration,
section 5.2). Cross-team writes are also blocked by triggers
(`check_participant_team`, `check_lineup_team`, `check_lineup_slot_team`,
`check_match_refs`), and the last owner of a team cannot be removed
(`protect_last_owner`).

**Functions.** Execution is revoked from `public/anon/authenticated` on every
function, then granted one by one:
- `is_platform_admin`, `is_team_admin`, `is_team_owner`, `my_team_role`,
  `current_email`: callable by anon because RLS policies use them. They only
  answer about the caller (an anonymous caller gets `false`/`null`).
- Read RPCs (`team_leaderboard`, `player_profile_stats`, `team_billing`) are
  `SECURITY INVOKER`, so RLS applies inside them.
- Write RPCs (`save_match_sheet`, `set_payment`) are `SECURITY INVOKER`,
  granted to `authenticated` only, and check `is_team_admin` first.
- `SECURITY DEFINER` functions all pin `search_path = ''`.

## 2. Admin emails never reach anonymous visitors

- `team_admins`, `platform_admins` and `audit_log` (`actor_email`) have no
  grant for `anon`. **Verified live** with the publishable key: all three return
  `401 / 42501 permission denied`.
- GraphQL (`/graphql/v1`) is disabled on the project (`pg_graphql` not enabled).
- In the app, these tables are read only by `src/lib/admin-data.ts`
  (settings page, behind `requireTeamAdmin`) and written by
  `src/actions/admin/admins.ts` (owners only). No public page, share image or
  metadata reads them.
- Draft matches: a live anon request for `status=neq.final` returns `[]`.

## 3. Server Actions: every admin action checks the admin first

Every exported function in `src/actions/admin/*.ts` starts with
`adminContext(teamSlug)` (= `requireTeamAdmin`), before any validation or
database call. The admins actions go through `ownerContext` (owner role
required). The team id always comes from the verified context, never from
client input. Updates and deletes by id also filter `.eq("team_id", auth.team.id)`.

| File | Actions | Guard |
|---|---|---|
| admins.ts | addAdmin, changeAdminRole, removeAdmin | owner |
| announcements.ts | saveAnnouncement, setAnnouncementPinned, deleteAnnouncement | admin |
| cache.ts | refreshPublicPages | admin |
| kits.ts | saveKit, setKitPhoto, deleteKit | admin |
| lineups.ts | saveLineup, duplicateLineup, attachLineup, detachLineup, deleteLineup | admin |
| matches.ts | saveMatchSheet | admin (+ RPC check) |
| payments.ts | markPayments | admin (+ RPC check) |
| players.ts | savePlayer, markPlayerLeft, deletePlayer, setPlayerAvatar, importPlayers | admin |
| seasons.ts | saveSeason, deleteSeason | admin |
| team.ts | updateTeamSettings, setTeamLogo | admin |

Inputs are re-validated with zod on the server. Storage paths passed to
`setTeamLogo` / `setPlayerAvatar` / `setKitPhoto` must start with
`{team_id}/logo|players|kits/` and may not contain `..`.

`src/actions/auth.ts` (signOut) and `src/actions/locale.ts` (cookie) need no
admin rights.

## 4. Storage: policies scoped by the team folder

Bucket `team-assets` (public URLs), paths `{team_id}/logo|kits|players/...`.
- insert / update / delete: `authenticated` **and**
  `is_team_admin(private.storage_team_id(name))`, where the first folder must
  be a UUID (otherwise denied). An admin of team A cannot write into team B's folder.
- Only `image/webp|png|jpeg`, max 5 MB per file (bucket settings).
- select: admins of that team only (needed to remove or replace files).
  Visitors load images through public URLs, which do not go through RLS.
- **F1 (low): anonymous listing. Fixed.** The select policy used to allow
  `anon`, so `POST /storage/v1/object/list/team-assets` returned every file
  name. Migration `20261211133425_storage_no_anon_listing.sql` limits select to
  the team's admins.
  - Verified after the push: the anon listing returns `[]`, and the public logo
    URL still returns 200.
  - The public site and the share images still render.
  - To check by hand after the next admin upload: replacing a logo should
    still delete the old file.

## 5. Routes, auth and headers

- `/admin/**` is checked twice: `src/proxy.ts` (must be signed in) and
  `app/admin/[team]/layout.tsx` (`requireTeamAdmin`). Admin pages are `noindex`,
  and `robots.txt` disallows `/admin` and `/api`.
- `/auth/callback` sends the user on through `safeNextPath`, so it cannot
  redirect to another site (no open redirect).
- `/api/cron/keepalive`: `Authorization: Bearer CRON_SECRET`, compared in
  constant time. It returns 401 when the secret is unset or wrong (tested:
  missing header, wrong secret and right secret return 401, 401 and 200). It runs
  one `select id from teams limit 1` with the anon client.
- Share images (`/**/og`) use the anon client and RLS (final matches only,
  public tables), so they show only what the public pages already show.
- The app has no service-role key: every query runs as anon or the signed-in user.
- There is no `dangerouslySetInnerHTML`. React escapes everything users type.
- New response headers on every route: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera, microphone, geolocation and payment off).

## 6. Notes

- **Not tested live: write attempts as anon.** Requests that would modify
  production data were deliberately not sent, because a failing policy would
  have changed real data. Write protection is confirmed by reading the policies
  and grants above. To test safely, use a Supabase branch or a local
  `supabase start`.
- The seed in the init migration contains the platform admin's email. The repo
  is private. If it is ever made public, move that seed out of the migration.
- Bank account details (`bank_accounts`) are public on purpose, for VietQR.
  `matches.bank_account_id` has a composite FK `(bank_account_id, team_id)`, so a
  match can only point at an account of its own team.
