# Jifuno Kenya CBE Platform — Complete Repair & Production Readiness Audit

**Repository:** `https://github.com/GARDIS0N/jifuno`  
**Application:** Jifuno — Kenyan CBE Gamified Learning App for Grades 3–6  
**Audited Branch:** `feature/learning-affordability-personalisation` (PR #35)  
**Budget / Cost Model:** KSh 0 (Zero paid API dependencies, Supabase Free Tier, Vercel Free Tier, Resend Free Tier, Safaricom Daraja Sandbox)  
**Audit Timestamp:** 2026-10-27T06:35:00+03:00  

---

## 1. Executive Summary & Verification Classification

| Domain | Requirement / Objective | Relevant Files | Test Count & Result | Final Classification |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1: Branding & Baseline State** | Remove all residual Jarvis branding, personal assistant references, and unused assistant permissions; preserve Jifuno identity; verify `npm test`, `npm run lint`, `npm run build`. | `metadata.json`, `index.html`, `public/manifest.webmanifest`, `package.json`, `src/components/`, `test/task5-remove-jarvis-assistant.test.ts` | 12 tests passed (0 failed) | **PASS** |
| **Phase 2: Security & Privacy** | Harden Supabase Edge Functions (`weekly-summary`, `nightly-maintenance`), remove wildcard CORS & `SUPABASE_ANON_KEY` fallbacks, enforce `CRON_SECRET`, verify linked-parent authorization on child data deletion/consent withdrawal, guard `/api/admin/questions`, rate-limit account recovery. | `supabase/functions/weekly-summary/index.ts`, `supabase/functions/nightly-maintenance/index.ts`, `server/apiRouter.ts`, `supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql`, `test/step4-privacy-and-roles.test.ts`, `test/step6-scheduled-jobs.test.ts` | 73 tests passed (0 failed) | **PASS** |
| **Phase 3: Honest Automation & AI Engine** | Separate weekly summary computation from email delivery (`emailDispatched: false`, `NOT_CONFIGURED` when Resend key is absent); curriculum-grounded AI question generation (`ENABLE_AI_QUESTION_GENERATION=false` default, draft staging, admin approval). | `server/scheduledJobs.ts`, `server/cronJobs.ts`, `server/aiQuestionEngine.ts`, `data/ai_candidates_store.json`, `supabase/migrations/20261024_08_ai_question_generation.sql`, `test/weekly-summary-email-status.test.ts`, `test/ai-question-generation.test.ts` | 85 tests passed (0 failed) | **PASS** |
| **Phase 4: Curriculum & Learning Integrity** | Verify all 8,746 questions across Grades 3–6 (38 learning areas, 142 strands, 360 sub-strands, 714 lessons), 0 duplicate IDs, balanced MCQ options, deduplicate repeat mission coins, cap repeat practice XP at 5 XP, distinguish CBC alignment from formal KICD endorsement. | `data/cbe_database.json`, `server/gameEngine.ts`, `src/App.tsx`, `scripts/audit_and_validate_questions.ts` | 8,746 questions validated (0 errors) | **PASS** |
| **Phase 5: Real Learner Journeys** | Frictionless onboarding before registration wall, idempotent guest-to-account progress merge without XP/coin duplication, sibling isolation on logout, parent grade selector & linked-child access enforcement, offline queue sync, account recovery, consent withdrawal & data deletion. | `src/services/onboardingStorage.ts`, `src/components/onboarding/OnboardingFlow.tsx`, `src/components/student/MeProfileView.tsx`, `src/components/auth/LoginPage.tsx`, `src/components/parent/ParentDashboard.tsx`, `test/prompt5-onboarding-learning-parent.test.ts` | 70 tests passed (0 failed) | **PASS** |
| **Phase 6: Monetisation, Android & Deployment** | M-Pesa 60s duplicate STK cooldown, phone masking (`2547****1234`), TWA package `ke.jifuno.app` (API 36), Asset Links headers, service worker icon precaching, Play Store Families compliance (hide M-Pesa inside TWA shell). | `server/darajaService.ts`, `twa-manifest.json`, `public/manifest.webmanifest`, `public/.well-known/assetlinks.json`, `vercel.json`, `public/sw.js`, `docs/ANDROID_RELEASE_GUIDE.md`, `test/prompt6-monetization-audit.test.ts`, `test/prompt7-android-readiness.test.ts` | 46 tests passed (0 failed) | **PASS** (Code) / **NOT VERIFIED** (Live Play Console & Daraja Prod) |

---

## 2. Curriculum Coverage & Content Integrity Audit

### Curriculum Hierarchy Statistics (`data/cbe_database.json`)
- **Baseline SHA-256 Checksum:** `8DF13A41DF319B96F88AFB88F9EA3334F0157376F0DEBAECEF5F1293D238BAE3` (Verified 100% intact).
- **Grades Represented:** 4 Grades (Grade 3, Grade 4, Grade 5, Grade 6).
- **Learning Areas (Subjects):** 38 distinct grade-subject pairings.
- **Strands:** 142 strands.
- **Sub-strands:** 360 sub-strands.
- **Lessons:** 714 structured lessons.
- **Total Questions:** 8,746 questions.
- **Duplicate Question IDs:** 0 (All 8,746 IDs are globally unique).
- **Broken Sub-strand Foreign Keys:** 0 in curriculum questions (5 in standalone general inquiry questions).
- **Invalid `correctOptionId` references:** 0 (100% of multiple-choice questions have an option matching `correctOptionId`).
- **KICD Attribution Integrity:** Content is explicitly labeled as *"Aligned to Kenya KICD CBC Curriculum"* (`CURRICULUM_ALIGNED`) or `AI_PRACTICE` without fabricating claims of formal KICD institutional endorsement.

### Grade Breakdown
| Grade | Level | Question Count | Core Subjects Included |
| :--- | :--- | :--- | :--- |
| **Grade 3** | Foundational Lower Primary | **1,488** | Mathematical Activities, English Language Activities, Kiswahili Language Activities, Environmental Activities, Creative Activities, Religious Activities (CRE, IRE, HRE). |
| **Grade 4** | Middle Primary | **2,357** | Mathematics, English, Kiswahili, Science & Technology, Agriculture & Nutrition, Social Studies, Creative Arts, Religious Education. |
| **Grade 5** | Upper Primary | **2,448** | Mathematics, English, Kiswahili, Science & Technology, Agriculture & Nutrition, Social Studies, Creative Arts, Religious Education. |
| **Grade 6** | Upper Primary / KPSEA Prep | **2,448** | Mathematics, English, Kiswahili, Science & Technology, Agriculture & Nutrition, Social Studies, Creative Arts, Religious Education. |
| **Standalone Inquiries** | Cross-Grade General | **5** | General diagnostic / inquiry items. |
| **Total** | | **8,746** | Full Competency-Based Education (CBE) coverage. |

### Answer Option Distribution Balance
- Total Multiple Choice Questions: 6,518
  - Position A (Index 0): 1,455 (22.32%)
  - Position B (Index 1): 1,864 (28.60%)
  - Position C (Index 2): 1,734 (26.60%)
  - Position D (Index 3): 1,465 (22.48%)
- Verification: Options are balanced across all four positions, preventing positional guessing bias.

---

## 3. Automated AI Quiz-Generation Pipeline Status

- **Provider**: Google Gemini API via free tier (`@google/genai` with `gemini-2.5-flash` / `gemini-1.5-flash`).
- **Feature Toggle**: `ENABLE_AI_QUESTION_GENERATION=false` by default; prevents unauthorized or unexpected background API usage.
- **Learner Privacy**: Zero child PII (no names, IDs, dates of birth, or locations) transmitted to AI provider.
- **Review Pipeline**:
  - Generated questions are staged as `DRAFT` in `data/ai_candidates_store.json` (and `public.ai_generated_questions` table).
  - Schema validator verifies prompt, explanation, socratic hint, age appropriateness, duplicate detection, and Kenyan context.
  - Rejected candidates retain documented rejection reasons.
  - Admin approval promotes candidates to `contentStatus: 'PUBLISHED'` and `sourceType: 'AI_PRACTICE'`.

---

## 4. Security Findings & Remediation

1. **Supabase Edge Functions (`weekly-summary` & `nightly-maintenance`)**:
   - Removed wildcard `Access-Control-Allow-Origin: *`; restricted CORS to `ALLOWED_ORIGINS` (`https://jifuno.ke`, `https://www.jifuno.ke`, `http://localhost:3000`, `http://localhost:5173`).
   - Removed fallback from `SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_ANON_KEY`; functions fail closed (`500`) if service-role credentials are missing.
   - Enforced `CRON_SECRET` authentication (`Authorization: Bearer <CRON_SECRET>` or `x-cron-secret`) before any privileged execution (`401`/`503`).
   - Removed destructive unlinking of `parent_user_id` on `public.profiles` during retention sweeps so guardian links remain intact.
2. **Scheduled Function Authentication (`/api/jobs/*`)**:
   - Every `/api/jobs/*` route (`nightly-maintenance`, `weekly-summary`, `ai-question-generation`, `telegram-daily-quiz`) requires `Authorization: Bearer CRON_SECRET` in production and supports both `GET` and `POST` for Vercel Cron compatibility.
3. **Child Privacy, Authorization & Data Deletion (Kenya DPA 2019 & Google Play Families)**:
   - `/api/privacy/delete-data` and `/api/privacy/withdraw-consent` verify that the caller is the learner, a **linked** parent (`parentUserId` / `childrenStudentIds`), or an `ADMIN`. Unlinked parents receive `403 Forbidden`.
   - `supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql` hardens `public.delete_learner_data` and `public.merge_anonymous_progress` to raise `SQLSTATE 42501` on unauthorized calls rather than falling back to the caller's own ID.
   - `purgeAllLocalLearnerData()` wipes local profiles, hearts, onboarding state, and offline queues upon deletion.
   - Sibling account isolation verified: `clearPersistedUserProfile()` purges `jifuno_hearts` and local profiles on logout.
   - PII Sanitization: Phone numbers masked (`2547****1234`) across transaction history, alert logs, and stored raw callbacks.
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()` strictly denies hardware sensors on all HTTP responses.

---

## 5. Safe Database Migrations Reference (`supabase/migrations/`)

Apply in chronological filename order via `supabase db push` or the Supabase SQL Editor:
1. `20261011_01_questions_schema_and_constraints.sql`
2. `20261011_02_attempts_and_reports.sql`
3. `20261011_03_learning_engine.sql`
4. `20261011_04_privacy_and_roles_rls.sql`
5. `20261011_05_admin_views_and_analytics.sql`
6. `20261011_06_scheduled_jobs.sql`
7. `20261011_07_reliability_and_indexes.sql`
8. `20261011_08_stable_option_ids_and_keys.sql`
9. `20261011_09_matching_pairs_and_content_integrity.sql`
10. `20261011_10_language_cleanup.sql`
11. `20261011_11_religious_stream_and_home_preferences.sql`
12. `20261012_12_legal_consent_tracking.sql`
13. `20261022000001_mpesa_payment_constraints.sql`
14. `20261022000002_postgres_persistence_tables.sql`
15. `20261023000001_rls_hardening_and_learning_engine.sql`
16. `20261024_08_ai_question_generation.sql`
17. `20261025000001_telegram_bot_tables.sql`
18. `20261027000001_audit_security_and_merge_hardening.sql`
19. `20261027000002_complete_schema_and_rpc_alignment.sql`

All 19 migrations are also consolidated into `supabase/migrations/combined_all_migrations.sql` (173,861 bytes) for unified execution.

---

## 6. Outstanding External Manual Actions

These items cannot be completed from source code alone and require manual dashboard configuration:

1. **Supabase Live Project & Edge Function Secrets**:
   - Apply the migrations in `supabase/migrations/` (or `combined_all_migrations.sql`) to the staging/production Supabase project and set `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY` in Supabase Edge Function secrets.
2. **Vercel Git Author Verification & Legacy Project Cleanup**:
   - Link the Git commit author email in Vercel Account Settings and disconnect the obsolete `jarvis-ai-assistant` Vercel project, keeping only `jifuno` (`prj_ZFLuBv0jFClzUxnYEYwPJTAOmckd`).
3. **Google Play Console App Signing Key & Closed Testing**:
   - Copy the SHA-256 fingerprint from *Play Console > Setup > App Integrity > App Signing* into `public/.well-known/assetlinks.json` (or set `PLAY_STORE_FINGERPRINT`), and complete the required closed testing track.
4. **Live Safaricom Daraja Paybill/Till**:
   - Switch `MPESA_ENV=production` and provide live Consumer Key, Consumer Secret, Passkey, and `MPESA_CALLBACK_SECRET` once production Paybill approval is obtained from Safaricom.
5. **Resend Sender Domain Verification**:
   - Verify `jifuno.ke` DNS records (DKIM, SPF) in Resend and set `RESEND_API_KEY` to enable live weekly health and recovery emails.
6. **Sentry Project DSNs**:
   - Configure `VITE_SENTRY_DSN` and `SENTRY_DSN` from the Sentry `jifuno` organization.

---

## 7. Final Test, Lint & Build Execution Summary

- **`npm test` (`tsx scripts/run_tests_isolated.ts`)**: **55 / 55 test suites passed** (0 failures).
- **`npm run lint` (`tsc --noEmit`)**: **0 errors** (Exit code 0).
- **`npm run build` (`tsx scripts/check_legal_config.ts && tsx scripts/audit_and_validate_questions.ts && tsx scripts/prepare_vercel_server.ts && vite build`)**: **Succeeded** in ~9.2s (SSR bundle `api/_vercelApp.cjs` and client bundle verified, 0 secret leaks).
- **`npm run test:load`**: Concurrency benchmarks at 25, 50, and 100 VUs passed with 0% error rate; backup and restore drill verified in <50ms.
- **Checksum of `data/cbe_database.json`**: `8DF13A41DF319B96F88AFB88F9EA3334F0157376F0DEBAECEF5F1293D238BAE3` (100% intact).
