# Monitoring and drift checks

`scripts/health_check.mjs` compares the repo with the live system. It has no dependencies.

| Where it runs | What it checks |
|---|---|
| Every pull request / push (`ci.yml`) | **Static:** tables and RPCs used by the code exist in `supabase/migrations`. New gaps fail CI. |
| Every 5 minutes (`health-monitor.yml`) | **Live:** the same, against Supabase; at least one profile has `role = 'admin'`; the site and `/api` respond. |

On failure the monitor opens one GitHub issue labelled `health-alert` (GitHub emails you) and closes it when healthy.

## One-time setup (GitHub repo → Settings → Secrets and variables → Actions)
- Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (the check only sends GET/HEAD requests)
- Variable: `SITE_URL`, e.g. `https://your-app.vercel.app`

## Known gaps
`scripts/health_known_gaps.json` lists tables/RPCs the code uses that no migration creates (they may exist in the
live database, created by hand). Add a migration for each, then delete its entry. Run
`node scripts/health_check.mjs --update-baseline` only to accept a gap deliberately.

## Admin access
`public.is_admin()` returns true for the service role, a JWT role/user_metadata of `admin`, or a row in
`profiles` with `role = 'admin'`. It does **not** read `admin_roles`.
