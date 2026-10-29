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
`public.is_admin()` verifies administrator authorization exclusively via server-controlled sources:
- Service role invocation (`auth.role() = 'service_role'`)
- Trusted app metadata (`auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`)
- Server-managed `admin_roles` table (`EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = auth.uid())`)

It strictly rejects caller-editable `user_metadata` to prevent privilege escalation.

## Observability & Error Monitoring (Sentry)
Full-stack error monitoring and structured logging is instrumented across Frontend and Backend with COPPA/KDPA child privacy compliance:
- **Frontend SDK**: `@sentry/react` with text and input masking (`maskAllText: true`, `maskAllInputs: true`) and recursive PII scrubbing.
- **Backend SDK**: `@sentry/node` with request header sanitization (stripping `authorization`, `cookie`, `x-cron-secret`).
- **Loggers**: `sentryLogger` (client) and `serverLogger` (server) provide structured logging (`info`, `warn`, `error`, `breadcrumb`).
- **Health Check / Test Route**: `GET /api/debug/sentry-test` (add `?triggerError=true` to test error reporting).
- **Environment Variables**: `VITE_SENTRY_DSN` (client), `SENTRY_DSN` (server), `SENTRY_ORG` (`jifuno`).
- **Safe Dormancy**: When DSNs are not set, Sentry remains dormant with zero runtime impact.

## Product Analytics (PostHog)
Client-side product analytics is instrumented via `posthog-js` with strict child privacy:
- Redacts learner personal details before event capture.
- Environment variables: `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST`.
- Remains dormant in tests and when unconfigured.

