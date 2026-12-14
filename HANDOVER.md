# Jifuno — Lead Engineer Handover Report (`HANDOVER.md`)

**Date:** 2026-12-03  
**Branch:** `antigravity/completion` (branched from `origin/main` at `44c7d44`)  
**Safety Posture:** Zero pushes to `main`. Zero force pushes. Zero merges or production deploys. Production Supabase (`gvddvgscydjzpqffwxrn`) was **READ SCHEMA ONLY**. Zero secrets exposed or committed. Zero prices/M-Pesa rules altered. Zero unverified curriculum content published.

---

## 1. What Was Built & Fixed

### Priority 1 — Auth, Signup, Onboarding & Parent PIN
- **Closed Email Verification Bypass** (`src/components/auth/LoginPage.tsx`, `src/components/auth/AuthModal.tsx`): When Supabase returns `session === null` after signup, users are shown an email-confirmation message and are blocked from entering the app until confirmed.
- **Issued Post-Register Session Token & Server StudentProfile** (`server/apiRouter.ts`, `src/services/cbeApi.ts`, `src/components/onboarding/OnboardingFlow.tsx`): `POST /api/auth/register` now returns a signed `pst.` session token and the authoritative `studentProfile` for `STUDENT`/`PARENT` signups, which `cbeApi` stores immediately so post-onboarding calls do not hit `401`.
- **Eliminated Plaintext 4-Digit Parent PIN in `localStorage`** (`src/services/onboardingStorage.ts`, `src/utils/parentGate.ts`, `test/onboarding-flow.test.ts`): Stores only `hasParentPin: boolean` and strips legacy `parentPin` from `localStorage`.
- **Fixed "Forgot PIN?" Flow** (`src/components/auth/LoginPage.tsx`): Switches cleanly to `email` reset mode with an empty email field instead of pre-filling an unroutable synthetic `@parent.jifuno.ke` address.

### Priority 2 — Security & Children's Data Protection
- **Locked Down 9 Critical API IDOR / Unauthenticated Routes** (`server/apiRouter.ts`, `server/gameEngine.ts`):
  - Added `requireLearnerOwnerOrParent` enforcing `401` (unauthenticated) and `403` (unrelated student/parent) on `POST /api/privacy/delete-data`, `POST /api/game/submit-session`, `POST /api/auth/merge-anonymous`, `GET /api/game/student/:id/stats`, `GET /api/learning/review-queue`, `POST /api/learning/process-review`, `POST /api/attempts/log`, and `GET /api/parent/weekly-summary/:learnerId`.
  - Added idempotency / replay deduplication (`sessionNonce` + 60s consecutive identical-payload guard) on `POST /api/game/submit-session`.
  - Refactored `POST /api/check-answer` to resolve canonical questions strictly server-side (ignoring forged client `questionData`) and enforce ownership when `learnerId` is supplied.
  - Hardened `POST /api/game/student/hearts` to disallow direct client-initiated heart increases (`403`), ensuring users can never directly grant themselves hearts.
- **Platform Security Controls** (`server/corsMiddleware.ts`, `server/apiRouter.ts`, `server/envCheck.ts`):
  - Removed permissive wildcard CORS regex `/^https:\/\/jifuno.*\.vercel\.app$/` in favor of an explicit allowlist (`jifuno.com`, `www.jifuno.com`, `jifuno.ke`, `jifuno.vercel.app`, `ALLOWED_ORIGINS`, `APP_URL`, and localhost outside production).
  - Made `POST /api/cron/maintenance` fail-closed via `verifyCronJobAuth`.
  - Expanded `checkRequiredServerEnv()` to validate `SUPABASE_SERVICE_ROLE_KEY`, `PARENT_SESSION_SECRET`, and `CRON_SECRET` without ever printing values.
- **Additive Supabase RLS Hardening Migration + Rollback**:
  - Created `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` and matching rollback `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` closing `auth.uid() IS NULL` arbitrary-`learner_id` insert holes on `attempts`, `lesson_progress`, `review_queue`, **`skill_mastery`**, and `reports`, while accepting both legitimate learner ID formats (`<auth.uid>` and `student-<auth.uid>`).
  - Made `requireLearnerOwnerOrParent` in `server/apiRouter.ts` **cold-start safe** (async): matches both `<uid>` and `student-<uid>` for real children, and falls back to querying Postgres `profiles.parent_user_id` via `supabaseServer` when in-memory `cbeDb` has no parent-child link after a server restart.
  - Updated `POST /api/reports` and `POST /api/learning/process-review` in `server/apiRouter.ts` to use `supabaseServer` (service role).
- **Fixed Empty Question Screen on `"The Rift Valley Math Arena Challenge"`** (`src/services/cbeApi.ts`): `getMissionDetails` now requires `curQuest.questions.length > 0` before returning a curriculum quest, so `mission-05-math-boss` (which had `questions: []` in `comprehensiveCurriculumData.json`) cleanly resolves its 4 boss questions (`q-mult-01`, `q-curr-01`, `q-frac-01`, `q-boss-01`) from `fallbackMissions`/`fallbackQuestions`.

### Traced Writers for `attempts`, `lesson_progress`, `review_queue`, `skill_mastery`, `reports`

| Table | Writer Location | Runtime | Key / Client Used | `learner_id` Format |
|---|---|---|---|---|
| `attempts` | `src/services/cbeApi.ts:844` (`logAttempt`) | Browser | `supabase` (anon + user JWT) | `student-<auth.uid>` or `<auth.uid>` (logged-in); `guest-*` (unauth falls back to API/offline) |
| `attempts` | `server/apiRouter.ts:603, 672, 739` | Server | `supabaseServer` (`SUPABASE_SERVICE_ROLE_KEY`) | `student-<auth.uid>` or `student-<timestamp>` |
| `attempts` | `supabase/functions/check-answer/index.ts:84` | Edge Function | `SUPABASE_SERVICE_ROLE_KEY` (fallback `SUPABASE_ANON_KEY`) | `student-<auth.uid>` or `<auth.uid>` |
| `review_queue` | Postgres trigger `handle_attempt_review_queue` & RPC `process_review_result` | Postgres / Server (`supabaseServer`) | Caller role (`authenticated` or `service_role`) | Same `learner_id` as `attempts` (`student-<auth.uid>` or `<auth.uid>`) |
| `lesson_progress` | Direct client / server writes | Browser / Server | User JWT or `service_role` | `student-<auth.uid>` or `<auth.uid>` |
| `skill_mastery` | Direct client / server writes | Browser / Server | User JWT or `service_role` | `student-<auth.uid>` or `<auth.uid>` |
| `reports` | `src/services/cbeApi.ts:884` (`reportProblem`) | Browser | `supabase` (anon + user JWT) | `student-<auth.uid>`, `<auth.uid>`, `'anonymous-learner'`, `'anon-*'`, `'guest-*'` |
| `reports` | `server/apiRouter.ts:805` (`POST /api/reports`) | Server | `supabaseServer` (`SUPABASE_SERVICE_ROLE_KEY`) | `learnerId \|\| 'anonymous-learner'` |

### Priority 3 — Core Learning Loop (Grading, Persistence, Hearts, EAT Streaks)
- **Fixed 5 Auto-Passing Question Types + Fail-Closed Grading** (`src/utils/answerValidation.ts`, `src/data/curriculum/contentAdapter.ts`): Implemented real grading and answer-key checks for `READING_COMPREHENSION`, `WORD_BUILDER`, `SHORT_ANSWER`, `PROBLEM_SOLVING` (preserving `numericAnswer`), and `APPLICATION_REASONING`, and changed the unknown-type default from `return true;` to fail-closed `return false;`.
- **Wired Real Lesson Persistence** (`src/components/session/DuolingoLessonModal.tsx`, `src/services/cbeApi.ts`, `src/App.tsx`): `DuolingoLessonModal` now submits answered questions + `sessionNonce` to `POST /api/game/submit-session` on completion, and `App.tsx` applies the authoritative server `StudentProfile` instead of overwriting XP/coins with stale stats.
- **Practice-Mode Heart Protection & EAT Streaks** (`src/components/session/DuolingoLessonModal.tsx`, `server/gameEngine.ts`): Practice mode no longer deducts hearts, free instant 5-heart refill now enters no-heart-loss Practice Mode instead of refilling hearts for free, and server streaks now roll over in `Africa/Nairobi` (EAT) via `getNairobiDateString()`.

### Priorities 4–7 — Grades 1–9 Honesty, Dashboards & 360px Mobile UI
- **Eliminated Silent Grade 4 Fallback** (`src/data/curriculum/index.ts`, `src/components/path/LearningPathView.tsx`, `src/components/practice/PracticeHubView.tsx`): Added `getExactCurriculumGrade()` and `getPublishedQuestsForGrade()`. Grades 1, 2, 7, 8, and 9 now render a high-contrast, honest "Curriculum In Review" status listing published grades (Grades 3–6) vs. pending KICD review grades (Grades 1, 2, 7, 8, 9), and `PracticeHubView` no longer hardcodes Grade 4 quest IDs.
- **Parent Portal & 360px Mobile Header Fix** (`src/components/parent/ParentDashboard.tsx`, `src/components/navigation/TopGameHUD.tsx`, `src/components/path/LearningPathView.tsx`): Updated Parent Portal badge to `CBC GRADES 1-9`, fixed `360px` top-right header clipping by moving XP/Coins chips to `sm:` and adding `min-w-0` / `overflow-x-hidden`, and improved contrast on Grade 1 empty-state text.

---

## 2. What Was Tested and How

| Verification | Command / Method | Result |
|---|---|---|
| TypeScript Type Check | `npm run lint` (`tsc --noEmit`) | **PASS** (`0` errors) |
| Production Build + Legal + Question Audit | `npm run build` (`8,746` questions, `0` mismatches + Vite build) | **PASS** |
| P2 Real HTTP Security Suite | `npx tsx test/p2-security-hardening.test.ts` | **PASS** (CORS, `/privacy/delete-data`, hearts, `/cron/maintenance`, replay guard, `/check-answer`, 6-route ownership matrix) |
| RLS Migration & Policy Audit | `npx tsx test/rls-policy-audit.test.ts` | **PASS** (`14/14`) |
| P3 Core Loop Grading & EAT Streaks | `npx tsx test/p3-core-loop-grading.test.ts` | **PASS** (`15/15`) |
| P6 Grades 1–9 Honest Coverage | `npx tsx test/p6-grades-1-9-honest-coverage.test.ts` | **PASS** (`24/24`) |
| Existing Core Suites (13 suites) | `security-auth-hardening`, `phase1-security-and-resilience`, `mpesa-durable-payments`, `parent-pin-recovery`, `parent-session`, `parent-gate-and-accounts`, `onboarding-flow`, `lesson-engine`, `rewards-engine`, `quests-and-league`, `option-shuffle-and-distribution`, `adaptive-difficulty`, `accessibility-and-perf`, `contrast-tokens`, `grade-theme-system` | **PASS** |
| Live 360px Mobile Browser QA | Browser subagent on `http://127.0.0.1:5173` at `360x800` | Verified Landing/Onboarding, Login/Forgot PIN, Guest Path, `DuolingoLessonModal` (`Help Amina Plant Seedlings`), and Grade 1 honest pending-review state; caught and fixed `TopGameHUD` 360px clipping and Grade 1 text contrast. |

---

## 3. What Was NOT Tested (and Why)

1. **Real RLS & Trigger Database Tests on `jifuno-staging` (`hmbpethyexejjvvizqpo`) — NOT RUN / NOT PASSED:** `jifuno-staging` is `INACTIVE` (paused), and `restore_project` failed with `ForbiddenException` because the owner's Supabase Free tier 2-active-project limit is currently used by `jifuno` (production) and `foleni`. Neither the multi-role RLS `SELECT`/`INSERT`/`UPDATE` tests (`anonymous`, `child`, `another child`, `parent`, `admin`) nor the `handle_attempt_review_queue` trigger test (signed-in child answering the same question wrong twice) could be executed against a live database. Logged in `BLOCKED.md` #6.
2. **Live M-Pesa Daraja, Resend Email, Gemini AI, and Telegram Webhooks:** Blocked by pending live credentials (`BLOCKED.md` #1–#3); never invented or tested against live external services.

---

## 4. Supabase Changes & Exact Ordered Production Rollout Steps

### New Migration Added in This Branch
- **Forward:** `supabase/migrations/20261203000001_harden_anon_insert_rls.sql`
- **Rollback:** `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql`
- **Scope:** Tightens `INSERT` RLS policies `attempts_insert`, `lesson_progress_insert`, `review_queue_insert`, `skill_mastery_insert` (`TO authenticated` only, accepting `<auth.uid>` and `student-<auth.uid>`) and `reports_insert_learner` (`anon` restricted to `anonymous-learner`, `anon-*`, `guest-*`). Zero `DROP TABLE`, `TRUNCATE`, or `DELETE`.

### Exact Ordered Steps to Apply to Production (`gvddvgscydjzpqffwxrn`)
1. **Verify `SUPABASE_SERVICE_ROLE_KEY` FIRST (Mandatory Prerequisite Before Any RLS Migration):**
   - Confirm `SUPABASE_SERVICE_ROLE_KEY` is configured in Vercel Production AND in Supabase Edge Function secrets (`check-answer`) **before** applying `20261203000001_harden_anon_insert_rls.sql`. Once `auth.uid() IS NULL` is removed from `attempts_insert` / `review_queue_insert` / `lesson_progress_insert` / `skill_mastery_insert`, server-side writes MUST run with `SUPABASE_SERVICE_ROLE_KEY` (not the anon key).
   - Also confirm `PARENT_SESSION_SECRET` (`>= 32` chars), `CRON_SECRET`, `MPESA_CALLBACK_SECRET`, and `ALLOW_MPESA_SIMULATION=false` in Vercel Production.
2. **Unpause & Run Real Multi-Role RLS Insert Tests on Staging (`hmbpethyexejjvvizqpo`):**
   - Free one active Supabase slot (or upgrade plan) and restore `jifuno-staging`.
   - Apply `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` to `jifuno-staging`.
   - Run real `INSERT`s on `attempts`, `lesson_progress`, `review_queue`, `skill_mastery`, and `reports` as `anonymous`, `child` (with both `<uid>` and `student-<uid>`), `another child`, `parent`, and `admin`, verifying only legitimate writes succeed.
3. **Back Up Production (`gvddvgscydjzpqffwxrn`):**
   - Trigger a manual Supabase backup / point-in-time snapshot before any production DDL.
4. **Apply Prerequisite PR #101 Migrations (if not yet applied):**
   - Follow `PR101_FINAL_DEPLOYMENT_SEQUENCING_AND_MIGRATION_SAFETY_AUDIT.md` (`20261108000001`, `20261126000001`–`20261126000006`).
5. **Apply `20261203000001_harden_anon_insert_rls.sql` to Production (`gvddvgscydjzpqffwxrn`):**
   - Run inside an approved maintenance window; verify `pg_policies` shows `TO authenticated` + `student-` on `attempts_insert`, `lesson_progress_insert`, `review_queue_insert`, and `skill_mastery_insert`.
6. **Merge & Deploy After Review:**
   - Merge PR #101 and PR #103 (`antigravity/completion`) after review; verify `/api/health`, login/signup, lesson completion persistence, cold-start parent/child access, and `"The Rift Valley Math Arena Challenge"`.
7. **Rollback Plan (if needed):**
   - Run `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` in a transaction to restore the exact prior production policies without data loss.
