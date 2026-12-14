# Jifuno Known Defects & Risks

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit`

## Active Defects (Resolved in Wave 1 & Wave 2)

| ID | Severity | Component | Description | Status |
|---|---|---|---|---|
| D-001 | **P0** | `src/services/offlineSync.ts` | `sendPayload()` sent `POST /api/check-answer` without `Authorization: Bearer` header. | **FIXED** (attaches Supabase session token) |
| D-002 | **P0** | `server/corsMiddleware.ts` | `DEFAULT_ALLOWED_ORIGINS` omitted `https://jifuno.com`, `https://www.jifuno.com`, `https://staging.jifuno.com`. | **FIXED** |
| D-003 | **P1** | `src/App.tsx`, `LoginPage.tsx`, `PasswordResetFlow.tsx` | Non-admin password recovery links were unconditionally routed to `ADMIN_LOGIN`. | **FIXED** (routes non-admins to `LOGIN` + `PasswordResetFlow`) |
| D-004 | **P1** | `server/darajaService.ts` | Default `callbackUrl` used stale `https://jifuno.ke/api/payments/mpesa/callback`. | **FIXED** (`APP_URL` / `https://jifuno.com`) |
| D-005 | **P1** | `src/components/parent/ParentDashboard.tsx` | Hardcoded `CBC GRADES 3-6` badge and Grade 4 `SUBJECT_CATALOG`. | **FIXED** (`CBC GRADES 1-9` + `getSubjectsForGrade`) |
| D-006 | **P1** | `src/components/student/StudentDashboard.tsx` | Hardcoded `quest-g4-math-place-value` practice fallback. | **FIXED** (grade-aware via `getCurriculumGrade`) |
| D-007 | **P2** | `src/components/parent/ParentBillingSection.tsx` | Uncleaned `pollPaymentStatus` interval on unmount; missing loading/retry state. | **FIXED** (`pollIntervalRef` + `isMountedRef` + retry banner) |
| D-008 | **P1** | `test/comprehensive-upgrade.test.ts`, `test/telegram-bot.test.ts`, `test/parent-dashboard-rpcs.test.ts`, `ContentReviewSection.tsx` | Suite regressions after Phase 17/22 hardening & Grade 1–9 filter update. | **FIXED** |
| D-009 | **P1** | `src/components/onboarding/OnboardingFlow.tsx` | Double-counting final placement question score (`placementScore + 1` after already incrementing). | **FIXED** |
| D-010 | **P2** | `src/components/student/MeProfileView.tsx` | `handleDeleteData` silently swallowed errors without alerting the user. | **FIXED** (`deleteError` alert) |

## External Dependencies & Unresolved Risks

| ID | Risk | Impact | Mitigation / Required Action |
|---|---|---|---|
| R-001 | Separate `jifuno-staging` Vercel project not yet provisioned | Staging frontend cannot be deployed (`NO-GO`) | Create `jifuno-staging` Vercel project, set staging env vars, attach `staging.jifuno.com` CNAME, configure Staging Supabase Auth redirects. |
| R-002 | Live production Vercel env vars not inspectable from workspace | Production crons could fail closed (`403 CRON_CONFIG_MISSING`) after merge if `APP_URL`/`SUPABASE_URL` are unset | Verify server-side `APP_URL`, `SUPABASE_URL`, `CRON_SECRET`, `APP_ENV=production` in production Vercel before merging PR #109. |
| R-003 | 4,400 staging questions (Grades 1, 2, 7, 8, 9) unreviewed & lack official KICD PDFs | Cannot publish Grades 1, 2, 7, 8, 9 questions yet | Complete human review in Admin Content Review Workspace and attach KICD PDFs when available. |
| R-004 | Previously downloaded v1 static assets on existing devices | Cannot be recalled remotely | Cache-busting service worker + IndexedDB v2 upgrade purges old caches on next app update. |
