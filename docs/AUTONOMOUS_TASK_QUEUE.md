# Jifuno Autonomous Task Queue

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit`

## Completed (Milestone 8 — Zero >500 kB Chunks / Per-Grade Curriculum Split)
- **T-012 (P7):** Split `src/data/curriculum/comprehensiveCurriculumData.ts` into 4 per-grade modules (`src/data/curriculum/comprehensive/grade3.ts`–`grade6.ts`), registered them in `viteStripAnswerKeysPlugin.ts` and `vite.config.ts`: `curriculum-data-*.js` dropped from **1,090.63 kB → 21.56 kB (`7.36 kB` gzip)**, every chunk in the entire production build is now `< 400 kB` (largest chunk `386.23 kB` / `66.77 kB` gzip), Vite's `> 500 kB` warning is completely eliminated, and `scan_dist_for_answer_keys.mjs --strict` reports `0` hits across `96` files.

## Completed (Milestone 6 — Modal Accessibility & Offline Report Durability)
- **T-017 (P6):** Added `role="dialog"`, `aria-modal="true"`, accessible close labels, and `Escape`-key keyboard dismissal to `AuthModal.tsx`, `AITutorModal.tsx`, `ReportProblemModal.tsx`, and `FreemiumUpgradeModal.tsx`.
- **T-018 (P2):** Fixed silent problem-report loss in `ReportProblemModal.tsx` by queueing failed submissions into `offlineSyncService.queueReport(...)` for automatic sync on reconnect.

## Completed (Milestone 5 — Component-Wide Hook & Timer Leak Sweep)
- **T-016 (P2):** Audited all TSX components in `src/components/` for Rules-of-Hooks violations and uncleaned `setInterval` timers; fixed M-Pesa polling interval leak on close/unmount + empty phone validation in `src/components/modals/FreemiumUpgradeModal.tsx`.

## Completed (Milestone 4 — Lesson Modal Reliability & Dev CSP Hygiene)
- **T-014 (P1):** Fixed React Rules-of-Hooks violation in `src/components/session/DuolingoLessonModal.tsx` (6 hooks previously called after conditional `if (!isOpen || !missionId) return null;`), added retryable `loadError` UI for failed lesson fetches, and cleared `serverExplanation` between questions.
- **T-015 (P2):** Scoped `ws://localhost:*` CSP allowance in `server/securityHeaders.ts` strictly to non-production dev environments so production CSP remains unchanged while eliminating local HMR console errors.

## Completed (Milestone 3 — Browser QA Verification & Legal Route Polish)
- **T-013 (P6):** Fixed `src/App.tsx` so `/privacy`, `/terms`, and `/delete-account` preserve their clean URLs without rewriting to `/login?returnTo=...` when unauthenticated; re-verified in real browser at `768x1024` (all 7 Parent Portal tabs wrap cleanly, max right edge `583px <= 768px`) and `1440x900` (`/privacy` URL preserved, `#0F172A` on `#F8F9FC` contrast, 0 uncaught JS errors).

## Completed (Milestone 2 — Performance, Reliability & E2E Functionality)
- **T-010 (P1):** Hardened `server/darajaService.ts` (`resolveMpesaCallbackConfig`) fail-closed across staging, production, and local dev; verified with 10 adversarial scenarios.
- **T-011 (P1):** Migrated `test/onboardingStorage.test.ts` (34/34) and `test/onboardingE2E.test.ts` (34/34) to the 9-step onboarding flow (84/84 repo test files green).
- **T-012a (P6):** Route-level & modal-level `React.lazy` splitting in `App.tsx` & `StudentDashboard.tsx` + per-grade chunks in `vite.config.ts`: `App-*.js` cut 72.3% (510.46 kB → 141.35 kB, gzip 125.40 → 37.26 kB), 0 answer-key hits across 96 dist files.
- **T-012b (P6):** Multi-viewport browser QA across `360px`, `390px`, `768px`, `1440px`: verified `TopGameHUD` 360px fix (`right=346px <= 360px`), fixed `ParentDashboard.tsx` 768px tab clipping (`flex-wrap`), and fixed `LegalPage.tsx` H1/date contrast bug.
- **T-012c (P1):** Added `test/phase25-milestone2-journeys.test.ts` (6/6 PASS) covering lazy-loading, Grades 1–9 parity, authoritative grading, parent RPCs, admin RBAC, and M-Pesa lifecycle.

## Completed (Wave 1, Wave 2 & Wave 3 — Autonomous Product Completion)
- **T-009 (P6):** Completed local browser E2E verification at 360px & 1440px (5/5 checks PASS, 0 uncaught JS errors) and fixed `TopGameHUD.tsx` 360px mobile header clipping.
- **T-001 (P0):** Audited all 84 test files across the repository (78 pass baseline → fixed all 4 CI-blocking failures).
- **T-002 (P0):** Fixed `src/services/offlineSync.ts` Bearer token auth on sync & updated `test/comprehensive-upgrade.test.ts`.
- **T-003 (P0):** Fixed `server/corsMiddleware.ts` default allowlist (`jifuno.com`, `www.jifuno.com`, `staging.jifuno.com`).
- **T-004 (P1):** Fixed non-admin password recovery routing (`App.tsx`, `LoginPage.tsx`, `PasswordResetFlow.tsx`) + short-password UX.
- **T-005 (P1):** Fixed `server/darajaService.ts` default callback URL (`APP_URL` / `https://jifuno.com`).
- **T-006 (P1):** Fixed `ParentDashboard.tsx` (Grades 1–9 badge + dynamic subjects) & `StudentDashboard.tsx` (grade-aware practice fallback).
- **T-007 (P2):** Fixed `ParentBillingSection.tsx` polling interval unmount cleanup + loading/retry UI, `OnboardingFlow.tsx` placement score double-count bug, and `MeProfileView.tsx` delete error visibility.
- **T-008 (P1):** Fixed `ContentReviewSection.tsx` (`getActiveGrades()`), `test/telegram-bot.test.ts` (canonical prod cron env), and `test/parent-dashboard-rpcs.test.ts` (audited SHA256 baseline).

## Completed (Prior Phases 14–23)
- Admin Content Review Workspace, RBAC, immutable audit log, publication gates (Phase 14)
- Learner answer-key protection, `learner_get_published_questions`, `learner_submit_answer`, Edge Function v3 on staging (Phases 15–19)
- Build-time answer-key stripping (`viteStripAnswerKeysPlugin.ts`) & strict dist scanner (`0` hits, `0` source maps) (Phases 18–19)
- Environment isolation guard (`scripts/verify_env_isolation.mjs`) & server-only fail-closed cron policy with 15-case adversarial matrix (Phases 20–23)

## Blocked (Requires External Dashboard / Human Approval)
- **B-001:** Create separate `jifuno-staging` Vercel project + staging env vars + `staging.jifuno.com` DNS `CNAME` + Staging Supabase Auth redirects (`https://staging.jifuno.com/**`).
- **B-002:** Human educational review of the 4,400 staging questions (Grades 1, 2, 7, 8, 9) and acquisition of official KICD PDFs.
- **B-003:** Verify live production Vercel env vars (`APP_URL`, `SUPABASE_URL`) prior to merging PR #109.
- **B-004:** Explicit human approval before merging PR #109 or deploying to production.
