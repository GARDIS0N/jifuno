# Jifuno — Completion Progress (`PROGRESS.md`)

**Branch:** `antigravity/completion`  
**Last Updated:** 2026-12-03

## Done
- [x] **T0.1** — Inspected full repo, open branches, migrations, and live Supabase production schema (`gvddvgscydjzpqffwxrn`, read-only). Attempted restore of paused staging project `jifuno-staging` (`hmbpethyexejjvvizqpo`) — blocked by Supabase Free 2-project limit (logged in `BLOCKED.md`).
- [x] **T0.2** — Wrote `AUDIT.md`, `PLAN.md`, `PROGRESS.md`, `SUPABASE_CHANGES.md`, `DECISIONS.md`, and `BLOCKED.md`.
- [x] **T1.3 (P1)** — Fixed signup email-verification bypass (`LoginPage.tsx`, `AuthModal.tsx`), issued signed `pst.` session token + `studentProfile` from `POST /api/auth/register` (`server/apiRouter.ts`, `src/services/cbeApi.ts`, `OnboardingFlow.tsx`), removed plaintext 4-digit parent PIN storage from `localStorage` (`onboardingStorage.ts`, `parentGate.ts`), and fixed "Forgot PIN?" mode switch (`LoginPage.tsx`). Verified with `npm run lint` + `onboarding-flow`, `parent-gate-and-accounts`, `parent-session`, `parent-pin-recovery` (all PASS).

- [x] **T1.1 + T1.2 + T1.4 (P2)** — Locked down all 9 critical IDOR/auth routes (`apiRouter.ts`), added session replay deduplication + EAT (`Africa/Nairobi`) streaks (`gameEngine.ts`), prevented direct client heart increases on `/game/student/hearts`, tightened wildcard CORS allowlist (`corsMiddleware.ts`), enforced fail-closed `CRON_SECRET` on `/cron/maintenance`, expanded `envCheck.ts`, and created additive RLS hardening migration + rollback (`20261203000001_harden_anon_insert_rls.sql`). Verified with `npm run lint`, `p2-security-hardening`, `rls-policy-audit`, `security-auth-hardening`, and `adaptive-difficulty` (all PASS).

## In Progress
- [ ] **T2.1 + T2.2 (P3)** — Fix 5 auto-passing question types + fail-closed grading, wire real lesson persistence (`DuolingoLessonModal` -> `/api/game/submit-session`), and fix practice-mode heart deduction.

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
