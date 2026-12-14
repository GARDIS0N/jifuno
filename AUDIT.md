# Jifuno — Comprehensive Codebase & Supabase Audit (`AUDIT.md`)

**Date:** 2026-12-03  
**Branch:** `antigravity/completion` (branched from `origin/main` at `44c7d44`)  
**Scope:** Full repository (`GARDIS0N/jifuno`), open branches/migrations, and live Supabase schema inspection (`jifuno` prod `gvddvgscydjzpqffwxrn` READ SCHEMA ONLY; `jifuno-staging` `hmbpethyexejjvvizqpo` staging workspace).

---

## 1. What Works Today

- **Build & Legacy Question Bank:** `npm run build` passes cleanly (`check_legal_config` + `audit_and_validate_questions` across `8,746` legacy questions with `0` arithmetic/key mismatches + Vite production bundle).
- **TypeScript Baseline (`origin/main`):** `npm run lint` (`tsc --noEmit`) passes with `0` errors.
- **Core Unit & Security Suites:** `security-auth-hardening`, `mpesa-durable-payments`, `parent-pin-recovery`, `parent-session`, `parent-gate-and-accounts`, `onboarding-flow`, `lesson-engine`, `rewards-engine`, `quests-and-league`, `option-shuffle-and-distribution`, `adaptive-difficulty`, `accessibility-and-perf`, `contrast-tokens`, `grade-theme-system` pass on `origin/main`.
- **Supabase RLS Foundation (Prod `gvddvgscydjzpqffwxrn` — Read-Only Inspection):**
  - All 54 `public` tables have `relrowsecurity = true`.
  - `learner_stats`, `subscriptions`, `mpesa_payments` only grant `SELECT` to `public` (users cannot directly edit XP/coins/hearts/subscription status via PostgREST).
  - `protect_profile_privileged_columns()` trigger protects privileged columns on `profiles`.
  - `admin_roles` restricts mutations to `has_admin_role(ARRAY['super_admin'])`.
  - Internal tables (`server_subscriptions`, `payment_transactions`, `daily_lesson_usage`, `api_rate_limits`, `email_opt_outs`, `parent_link_codes`, `parent_link_failures`, `referral_records`, `telegram_polls`, `telegram_subscribers`, `welcome_emails`) have RLS enabled with 0 public policies (default-deny for `anon`/`authenticated`).
- **Brand & Child-Safety:** Original Kasuku mascot, ad-free design, Kenyan CBC context, privacy-hardened Sentry config, and PII redaction before AI tutor calls.
- **Open Worktrees / PRs Noted (Untouched):**
  - PR #102 merged into `main` (`44c7d44`).
  - PR #101 (`pr1/security-payments-migrations`, `c0d770c`) ready for review (not merged).
  - PR 2 (`pr2/governance-and-learner-delivery`, `7f922e6`) local only.
  - `fix/p0-security-and-core-loop` local worktree with earlier P0 fixes (will be ported cleanly onto `antigravity/completion`).

---

## 2. What Is Broken (Priority Order)

### Priority 1 — Crashes, Login, Signup, Onboarding
1. **Email Verification Bypass (`LoginPage.tsx`, `AuthModal.tsx`):** Calling `supabase.auth.signUp()` proceeds immediately to `cbeApi.register()` and dashboard entry even when `sbData.session === null` (unverified email).
2. **Post-PIN Onboarding Session Missing (`server/apiRouter.ts`, `OnboardingFlow.tsx`):** `POST /api/auth/register` does not issue a `pst.` parent session token or Supabase JWT, causing immediate `401` on authenticated endpoints right after onboarding.
3. **Plaintext 4-Digit Parent PIN in `localStorage` (`OnboardingFlow.tsx`, `onboardingStorage.ts`, `parentGate.ts`):** Defeats parental gate; any child or XSS can read the plaintext PIN.
4. **"Forgot PIN?" Broken (`LoginPage.tsx`):** Clicking "Forgot PIN?" does not properly switch to a working recovery mode and depends on synthetic `@parent.jifuno.ke` addresses.
5. **Serverless Cold-Start `401` (`server/authMiddleware.ts`, `server/parentRecovery.ts`):** `User` lookup only checks in-memory `cbeDb.findUserById()`, failing valid `pst.` tokens on cold Vercel lambdas.

### Priority 2 — Security & Children's Data Protection
1. **Unauthenticated & Cross-Account `POST /api/privacy/delete-data` (`server/apiRouter.ts`):** `if (callerUser)` skips auth when unauthenticated and fails to verify parent-child ownership when authenticated as `PARENT`.
2. **Unauthenticated IDOR & Infinite XP/Coin Replay on `POST /api/game/submit-session` (`server/apiRouter.ts`, `server/gameEngine.ts`):** No ownership check and zero idempotency/replay guard.
3. **Forged Answer Grading & Unprotected Learner/Parent Routes (`server/apiRouter.ts`):** `POST /api/check-answer` trusts client-supplied `questionData`; `POST /api/auth/merge-anonymous`, `GET /api/game/student/:id/stats`, `GET /api/learning/review-queue`, `POST /api/learning/process-review`, `POST /api/attempts/log`, and `GET /api/parent/weekly-summary/:learnerId` lack ownership checks.
4. **Supabase RLS `auth.uid() IS NULL` Insert Holes (Live Prod Schema Audit):**
   - `attempts_insert`, `lesson_progress_insert`, and `review_queue_insert` allow `auth.uid() IS NULL` to insert rows for **any** `learner_id` (and `handle_attempt_stats` updates `learner_stats`!).
   - `reports_insert_learner` allows `auth.uid() IS NULL` to attach arbitrary `learner_id`s.
5. **Wildcard CORS Regex with `credentials: true` (`server/corsMiddleware.ts`):** `/^https:\/\/jifuno.*\.vercel\.app$/` allows any third-party `jifuno-*.vercel.app` deployment to issue credentialed requests.
6. **Unauthenticated Cron Endpoint (`server/apiRouter.ts`):** `POST /api/cron/maintenance` executes without auth if `CRON_SECRET` is unset.
7. **Non-Atomic Postgres Rate Limiter (`server/postgresStore.ts`):** `SELECT` + `UPSERT` race condition under concurrent requests.

### Priority 3 — Core Loop: Lessons, Quizzes, Progress, XP, Coins, Hearts
1. **5 of 15 Question Types Auto-Pass (`src/utils/answerValidation.ts`):** `READING_COMPREHENSION`, `WORD_BUILDER`, `SHORT_ANSWER`, `PROBLEM_SOLVING`, and `APPLICATION_REASONING` fall through to `return true;` (fail-open).
2. **Lesson Completion Never Persisted (`DuolingoLessonModal.tsx`, `App.tsx`):** `DuolingoLessonModal` never calls `POST /api/game/submit-session`; `App.tsx` overwrites XP/coins with stale `getStudentStats()`.
3. **Practice Mode Deducts Hearts & Instant 5-Heart Refill (`DuolingoLessonModal.tsx`):** `isPracticeMode` still deducts hearts; `handleQuickRefill` refills all 5 hearts without practice.
4. **Client-Settable Hearts (`server/apiRouter.ts`):** `POST /api/game/student/hearts` lets clients arbitrarily set their own heart count (violates "Users must never be able to edit their own XP, coins, hearts, role or subscription status directly").
5. **Streaks in UTC Instead of `Africa/Nairobi` (`server/gameEngine.ts`):** Uses `new Date().toISOString().split('T')[0]` instead of East Africa Time (`Africa/Nairobi`).

### Priority 4 — Parent & Admin Dashboards
1. **Parent Dashboard Hardcoded `"Amina"` Fallback & Unpersisted Toggles (`ParentDashboard.tsx`):** Falls back to mock `"Amina"` data when a parent has no children or API fails, instead of showing a clean empty/error state.
2. **Admin Dashboard Permission Enforcement:** Must verify strict `ADMIN` role enforcement and clean empty/loading/error states.

### Priority 5 — Performance on Low-End Android & Slow Networks
1. **Chunking & Bundle Weight:** `curriculum-data` chunk is ~1.39 MB (`248 kB` gzip); verify lazy-loading, skeleton loading states, and zero blocking startup work.

### Priority 6 — Grades 1–9 Support (Configurable, Never Hardcoded)
1. **Silent Grade 4 Fallback (`src/data/curriculum/index.ts`, `PracticeHubView.tsx`):** Grades 1, 2, 7, 8, and 9 silently fall back to Grade 4 quests instead of listing missing content honestly.
2. **Theme Fallback (`src/utils/themeManager.ts`):** Grades 1, 2, 7, 8, and 9 fall back to Grade 3 theme instead of using configurable grade-band themes (Lower Primary G1–3, Upper Primary G4–6, Junior Secondary G7–9).

### Priority 7 — UI Polish & 360px Mobile Readiness
1. **360px Viewport Overflow & Touch Targets:** Every screen (Landing, Login/Signup, Onboarding, Learner Path, Lesson Modal, Parent Dashboard, Admin Dashboard) must be verified at `360px` width with zero horizontal overflow, readable contrast, and explicit loading, empty, and error states.

---

## 3. What Is Missing

- **Automated Supabase RLS Test Suite** testing anonymous, child, parent, and admin access on `jifuno-staging`.
- **Numbered Additive RLS Hardening Migration + Rollback** closing the `auth.uid() IS NULL` insert holes on `attempts`, `lesson_progress`, `review_queue`, and `reports` (applied to staging only; exact production apply steps documented in `HANDOVER.md`).
- **Live Credentials (Blocked — Owner Required):** Safaricom Daraja M-Pesa keys, Resend API key, optional Gemini API key, Telegram bot token (documented in `BLOCKED.md`, never invented).
- **KICD Commercial-Reuse Verification & Readability Rewrites** for governed Waves 1–10 staging lessons (out of scope to publish; remain `PENDING_ADMIN_REVIEW`).
