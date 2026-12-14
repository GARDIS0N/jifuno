# Jifuno Product Completion Register

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit`  

Status legend: `WORKING` | `PARTIAL` | `BROKEN` | `UNVERIFIED` | `BLOCKED`

| ID | Workstream | Requirement | Status | Evidence / Notes | Priority |
|---|---|---|---|---|---|
| W1.1 | Learner | Grades 1–9 grade selection, themes & onboarding | WORKING | `gradesConfig.ts`, `OnboardingFlow.tsx`, `themeManager.ts`, grade theme tests pass | P2 |
| W1.2 | Learner | Learning path navigation (strands/sub-strands/quests) | WORKING (G3–6) / BLOCKED (G1–2, 7–9 content) | Grades 3–6 full content; `StudentDashboard.tsx` practice fallback now grade-aware (`getCurriculumGrade`); Grades 1, 2, 7, 8, 9 have staging scope + 4,400 REVIEW questions awaiting human review | P1 |
| W1.3 | Learner | Server-authoritative grading & answer-key protection | WORKING | Phase 15–19: `learner_submit_answer`, `learner_get_published_questions`, Edge Function v3, strict dist scan (`0` hits, `0` source maps), DB 60/min rate limit & 4KB payload guard | P0 |
| W1.4 | Learner | Offline queue synchronization with auth | WORKING | `offlineSync.ts` attaches Supabase Bearer token on browser sync, drops legacy client-scored entries; `comprehensive-upgrade.test.ts` & `phase24-product-completion-fixes.test.ts` pass | P0 |
| W1.5 | Learner | Guest mode & safe practice | WORKING | Guests read safe published questions without authoritative scoring or answer-key leaks | P1 |
| W2.1 | Parent | Parent registration, login (Email & Phone+PIN), logout | WORKING | Phone+PIN & email login working; `LoginPage.tsx` now gives clear `<6` char password validation in production | P1 |
| W2.2 | Parent | Password recovery (email link & OTP) | WORKING | Fixed `App.tsx` + `LoginPage.tsx` + `PasswordResetFlow.tsx`: non-admin parents/learners route cleanly to `LOGIN` (`PasswordResetFlow` on `NEW_PASSWORD` step); admins stay on `ADMIN_LOGIN` | P1 |
| W2.3 | Parent | Multi-child management, grade assignment & controls | WORKING | Fixed `ParentDashboard.tsx`: `CBC GRADES 1-9` badge + dynamic `getSubjectsForGrade()` subject toggles across Grades 1–9 | P1 |
| W2.4 | Parent | Subscription visibility, free trial & M-Pesa billing UI | WORKING | Fixed `ParentBillingSection.tsx`: unmount cleanup for `pollPaymentStatus` interval + loading indicator and retryable error banner | P2 |
| W3.1 | Curriculum | Grades 3–6 content integrity & answer-key security | WORKING | 8,746 questions pass `audit:questions` (0 mismatches); stripped from browser bundle at build time | P0 |
| W3.2 | Curriculum | Grades 1, 2, 7, 8, 9 curriculum & 4,400 questions | BLOCKED | 4,400 questions in staging (`REVIEW` / `UNVERIFIED` / `0` published); awaiting human review & KICD PDFs | P3 |
| W4.1 | Admin | Separate admin auth, RBAC, 11-section dashboard | WORKING | Server-enforced `is_admin()` / `admin_roles`, immutable audit log, concurrency & publication gates | P0 |
| W4.2 | Admin | Content Review Workspace & Learner Preview | WORKING | Reuses real `QuestionRenderer` + grading logic, 5-area QA checklist, bulk ops, audit events | P4 |
| W5.1 | Payments | Safaricom Daraja STK Push, callback verification & idempotency | WORKING (Sandbox) | Fails closed in prod, timingSafeEqual callback secret, durable idempotency; `darajaService.ts` default callback URL now uses `APP_URL` / `https://jifuno.com/api/payments/mpesa/callback` | P1 |
| W6.1 | Security | Express CORS allowlist | WORKING | `server/corsMiddleware.ts` `DEFAULT_ALLOWED_ORIGINS` now includes `https://jifuno.com`, `https://www.jifuno.com`, and `https://staging.jifuno.com` | P0 |
| W6.2 | Security | Cron fail-closed server-only policy | WORKING | Phase 22–23: 24/24 tests pass (15-case adversarial matrix + all 4 live routes) | P0 |
| W7.1 | Infra | Isolated staging hosting (`jifuno-staging` / `staging.jifuno.com`) | BLOCKED | Pending manual Vercel project creation, DNS `CNAME`, and Staging Supabase Auth redirect URLs | P8 |
| W7.2 | Infra | Production cron env compatibility | UNVERIFIED | Live production Vercel env vars (`APP_URL`, `SUPABASE_URL`) cannot be inspected from workspace | P8 |
