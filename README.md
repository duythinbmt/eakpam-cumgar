# FC Ea Kpam: club site

Website for a grassroots football club in Ea Kpam, Cư M'gar, Đắk Lắk.
Public pages: Club Hub, squad, matches, dues with VietQR, stats, tactics, kits.
Admin area: one-page match sheet, payments, players, line-ups, kits, notices.

Next.js 16 (App Router, Cache Components) · Supabase (Postgres + RLS, Auth with
Google, Storage) · next-intl (vi/en) · Tailwind CSS v4 · deployed on Vercel.

The full step-by-step guide, in Vietnamese, is `docs/HUONG-DAN-TRIEN-KHAI.md`.
The build plan is `docs/PLAN.md`, and the security review is `docs/SECURITY-REVIEW.md`.

## Setup

Needs Node.js 22 and a Supabase project with Google sign-in enabled.

```bash
npm install
cp .env.example .env.local      # fill in the values (see below)
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push            # applies supabase/migrations (review them first)
npm run dev                     # http://localhost:3000
```

Other scripts: `npm run build`, `npm run lint`, `npm test` (Vitest),
`npm run db:types` (regenerates `src/lib/supabase/database.types.ts`).

Optional demo data: `supabase/seeds/demo-mu.sql` and `demo-12-matches.sql`. To
remove it again, run `demo-mu-remove.sql`. Run these in the Supabase SQL editor.

## Environment variables

| Name | Where | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | local, Vercel | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | local, Vercel | Supabase → API Keys → publishable key (`sb_publishable_…`) |
| `NEXT_PUBLIC_SITE_URL` | local, Vercel | `http://localhost:3000` locally; the production URL on Vercel (used in share-image links and `og:image`) |
| `NEXT_PUBLIC_DEFAULT_TEAM_SLUG` | local, Vercel | `eakpam-cumgar` (where `/` and the installed app open) |
| `CRON_SECRET` | Vercel (local only to test the cron) | random string, letters and digits, 16+ characters, e.g. `openssl rand -hex 24` |
| `SUPABASE_DB_URL` | GitHub → Actions secret | Supabase → Connect → **Session pooler** connection string, with the DB password |

The app never uses the Supabase service-role key.

## Production (Vercel)

- Set the environment variables above for Production and Preview.
- **Cron:** `vercel.json` calls `/api/cron/keepalive` at 03:00 UTC every third
  day. This stops the free Supabase project from pausing. Vercel sends
  `Authorization: Bearer $CRON_SECRET` by itself once `CRON_SECRET` is set.
  Hobby plans allow daily schedules at most, with ±59 min precision. Check:
  Vercel → Settings → Cron Jobs → Run → the log shows `{"ok":true}`.
  Vercel calls Cron Jobs a legacy feature that will move to "Schedules"; the
  `crons` config still works.
- **Analytics:** Vercel → project → Analytics → Enable (Web Analytics).
  `<Analytics />` is only rendered on Vercel.
- Supabase → Authentication → URL Configuration: Site URL = the production URL.
  Add `https://<domain>/**` to Redirect URLs.

## Add an admin

- **In the app (owners):** `/admin/<team>/settings` → Admins → add the person's
  Google email as `admin` or `owner`. They sign in at `/admin/login` with that
  Google account.
- **With SQL** (first owner, or if nobody can sign in). Run in the Supabase SQL editor:

  ```sql
  insert into public.team_admins (team_id, email, role)
  select id, lower('someone@gmail.com'), 'owner' from public.teams where slug = 'eakpam-cumgar';
  ```

  Emails must be lower-case. A platform admin, who can manage every team, is a
  row in `public.platform_admins (email)`, added only with SQL.

## Backups

`.github/workflows/backup.yml` runs every Sunday at 20:00 UTC (Monday 03:00 in
Vietnam), and on demand from Actions → *Supabase backup* → Run workflow. It
dumps `roles.sql`, `schema.sql` and `data.sql` with the Supabase CLI and keeps
them as a workflow artifact for 30 days. Download one copy a month and store it
somewhere else.

Storage files (logos, photos) are **not** in the dump. Download the
`team-assets` bucket from the Supabase dashboard now and then.

## Restore a backup

1. Download the artifact (Actions → run → Artifacts) and unzip it:
   `roles.sql`, `schema.sql`, `data.sql`.
2. Create a new, empty Supabase project, or use a local one (`npx supabase start`).
   Restoring on top of existing data fails on duplicates.
3. Get its **Session pooler** connection string, then run (needs `psql`):

   ```bash
   psql \
     --single-transaction \
     --variable ON_ERROR_STOP=1 \
     --file roles.sql \
     --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql \
     --dbname "$NEW_DB_URL"
   ```

   `session_replication_role = replica` turns off triggers while data is
   loaded, so the audit log and team checks do not fire again. The whole
   restore is one transaction: if anything fails, nothing is written.
4. In the new project: enable Google sign-in again (Authentication →
   Providers), set the URL configuration, and re-upload the `team-assets` files
   if you kept them.
5. Point `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at
   the new project (Vercel and `.env.local`), then redeploy.

Practise this once on a local or throwaway project, so you know it works
before you need it.
