# Security Policy

Jifuno is a learning app used by children and their parents, so we treat security and privacy as launch requirements.

## Reporting a vulnerability
Please email **gardisonkirui11@gmail.com** with the subject "Jifuno security". Include what you found, how to reproduce it, and any impact you can see.
Do not open a public issue, and please do not access, change or delete other people's data while testing.
We aim to acknowledge reports within 2 working days.

## How access is controlled
- Every API route must be listed in `server/routePolicy.ts` with an access level (`public`, `user`, `teacher`, `admin`, `secret`).
  Unlisted routes are rejected in production, and `test/route-policy.test.ts` fails CI if a new route is not classified.
- Handlers that act on a specific student or record also check ownership (`canAccessStudent` in `server/apiRouter.ts`).
- Database access is protected by Supabase Row Level Security on every public table. `anon` has only the narrow grants in
  `supabase/migrations/20261028000001_harden_anon_table_grants.sql`.
- Secrets live only in Vercel / Supabase server environment variables (see `.env.example`). Never use a `VITE_` prefix for a secret.

## Rules for contributors
1. Adding an endpoint? Add it to `server/routePolicy.ts` and decide who may call it. Run `npm run test:route-policy`.
2. Taking a student/learner/user ID from a request? Verify the caller may access that ID.
3. Never commit `.env*` files, keystores, or service-account JSON. CI scans history for secrets.
4. Do not enable `ALLOW_DEMO_ACCOUNTS` or `ENABLE_JARVIS` in production.

See `docs/SECURITY_CHECKLIST.md` for the account and dashboard settings that cannot be enforced from code.
