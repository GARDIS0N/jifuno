# Jifuno — Completion Progress (`PROGRESS.md`)

**Branch:** `antigravity/completion`  
**Last Updated:** 2026-12-03

## Done
- [x] **T0.1** — Inspected full repo, open branches, migrations, and live Supabase production schema (`gvddvgscydjzpqffwxrn`, read-only). Attempted restore of paused staging project `jifuno-staging` (`hmbpethyexejjvvizqpo`) — blocked by Supabase Free 2-project limit (logged in `BLOCKED.md`).
- [x] **T0.2** — Wrote `AUDIT.md`, `PLAN.md`, `PROGRESS.md`, `SUPABASE_CHANGES.md`, `DECISIONS.md`, and `BLOCKED.md`.
- [x] **T1.3 (P1)** — Fixed signup email-verification bypass (`LoginPage.tsx`, `AuthModal.tsx`), issued signed `pst.` session token + `studentProfile` from `POST /api/auth/register` (`server/apiRouter.ts`, `src/services/cbeApi.ts`, `OnboardingFlow.tsx`), removed plaintext 4-digit parent PIN storage from `localStorage` (`onboardingStorage.ts`, `parentGate.ts`), and fixed "Forgot PIN?" mode switch (`LoginPage.tsx`). Verified with `npm run lint` + `onboarding-flow`, `parent-gate-and-accounts`, `parent-session`, `parent-pin-recovery` (all PASS).

- [x] **T1.1 + T1.2 + T1.4 (P2)** — Locked down all 9 critical IDOR/auth routes (`apiRouter.ts`), added session replay deduplication + EAT (`Africa/Nairobi`) streaks (`gameEngine.ts`), prevented direct client heart increases on `/game/student/hearts`, tightened wildcard CORS allowlist (`corsMiddleware.ts`), enforced fail-closed `CRON_SECRET` on `/cron/maintenance`, expanded `envCheck.ts`, and created additive RLS hardening migration + rollback (`20261203000001_harden_anon_insert_rls.sql`). Verified with `npm run lint`, `p2-security-hardening`, `rls-policy-audit`, `security-auth-hardening`, and `adaptive-difficulty` (all PASS).

- [x] **T2.1 + T2.2 (P3)** — Fixed all 5 auto-passing question types + fail-closed default (`answerValidation.ts`, `contentAdapter.ts`), wired `DuolingoLessonModal` completion to `POST /api/game/submit-session` with `sessionNonce` (`App.tsx`, `cbeApi.ts`), protected `isPracticeMode` from losing hearts, and replaced free instant 5-heart refill with no-heart-loss Practice Mode. Verified with `npm run lint`, `p3-core-loop-grading`, `lesson-engine`, `rewards-engine`, and `option-shuffle-and-distribution`.

- [x] **T3.1 + T3.2 (P4–P7)** — Removed silent Grade 4 curriculum fallback (`getExactCurriculumGrade` + `getPublishedQuestsForGrade` in `src/data/curriculum/index.ts`), added honest pending-KICD-review empty state in `LearningPathView.tsx`, removed hardcoded Grade 4 quest IDs in `PracticeHubView.tsx`, updated Parent Portal badge to `CBC GRADES 1-9`, and added `test/p6-grades-1-9-honest-coverage.test.ts`. Verified with `npm run lint`, `p6-grades-1-9-honest-coverage`, `grade-theme-system`, `accessibility-and-perf`, `contrast-tokens`, and `npm run build`.

- [x] **T3.3** — Verified live rendered screens in browser at `360x800` (Landing/Onboarding, Login/Forgot PIN, Guest Path, `DuolingoLessonModal`, Grade 1 honest pending-review state). Fixed `TopGameHUD` 360px header clipping and Grade 1 empty-state text contrast.
- [x] **T3.4** — Ran final full verification (lint, build, 17 automated suites), wrote `HANDOVER.md`, pushed `antigravity/completion`, and opened milestone PR against `main`.

## In Progress
- *(None — Definition of Done reached; awaiting owner review of PR and `HANDOVER.md`.)*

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
