# Jifuno Autonomous Task Queue

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit`

## Next Wave (Autonomous Backlog)
- **T-010 (P2):** Audit & modernize legacy non-CI tests (`test/onboardingE2E.test.ts`, `test/onboardingStorage.test.ts`) to align with the 9-step onboarding flow.
- **T-011 (P7):** Investigate Vite bundle splitting for `App-*.js` (510 kB) and `curriculum-data-*.js` (1.3 MB) to improve load time on low-end Kenyan Android devices.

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
