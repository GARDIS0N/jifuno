# Jifuno — Completion Progress (`PROGRESS.md`)

**Branch:** `antigravity/completion`  
**Last Updated:** 2026-12-03

## Done
- [x] **T0.1** — Inspected full repo, open branches, migrations, and live Supabase production schema (`gvddvgscydjzpqffwxrn`, read-only). Attempted restore of paused staging project `jifuno-staging` (`hmbpethyexejjvvizqpo`) — blocked by Supabase Free 2-project limit (logged in `BLOCKED.md`).
- [x] **T0.2** — Wrote `AUDIT.md`, `PLAN.md`, `PROGRESS.md`, `SUPABASE_CHANGES.md`, `DECISIONS.md`, and `BLOCKED.md`.
- [x] **T1.3 (P1)** — Fixed signup email-verification bypass (`LoginPage.tsx`, `AuthModal.tsx`), issued signed `pst.` session token + `studentProfile` from `POST /api/auth/register` (`server/apiRouter.ts`, `src/services/cbeApi.ts`, `OnboardingFlow.tsx`), removed plaintext 4-digit parent PIN storage from `localStorage` (`onboardingStorage.ts`, `parentGate.ts`), and fixed "Forgot PIN?" mode switch (`LoginPage.tsx`). Verified with `npm run lint` + `onboarding-flow`, `parent-gate-and-accounts`, `parent-session`, `parent-pin-recovery` (all PASS).

## In Progress
- [ ] **T1.1 + T1.2 + T1.4 (P2)** — Lock down critical API IDORs, replay guard, client-settable hearts, CORS, `CRON_SECRET`, `envCheck`, `monitoringMiddleware`, and additive Supabase RLS hardening migration + rollback.

## Next
- [ ] **T1.2** — Harden CORS, `CRON_SECRET`, `envCheck.ts`, and `monitoringMiddleware`.
- [ ] **T1.3** — Fix signup email verification bypass, post-PIN session token, plaintext PIN removal, and "Forgot PIN?".
- [ ] **T1.4** — Supabase staging RLS hardening migration + rollback + automated RLS tests.
- [ ] **T2.1** — Fix 5 auto-passing question types & fail-closed validation.
- [ ] **T2.2** — Wire real lesson persistence, practice-mode heart protection, and EAT streaks.
- [ ] **T3.1** — Grades 1–9 configurable support & honest missing-content states.
- [ ] **T3.2** — Parent & Admin dashboard loading/empty/error states.
- [ ] **T3.3** — Live browser verification at 360px width.
- [ ] **T3.4** — Open milestone PR and write `HANDOVER.md`.
