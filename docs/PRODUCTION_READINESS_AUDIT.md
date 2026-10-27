# Jifuno — Production Readiness Audit & Defect Inventory

**Repository:** `https://github.com/GARDIS0N/jifuno`  
**Primary Domain:** `jifuno.ke` (Vercel deployments at `https://jifuno.vercel.app`)  
**Android Package ID:** `ke.jifuno.app`  
**Audit Date:** 2026-10-27  
**Target Budget Ceiling:** KSh 5,000 / month (~1,000 monthly active learners initial target)

---

## 1. Baseline Repository & Verification State

| Check | Command | Baseline Status | Post-Fix Status |
| :--- | :--- | :--- | :--- |
| TypeScript & Static Lint | `npm run lint` | PASS (`0` errors) | **PASS (`0` errors)** |
| Curriculum Content Audit | `npm run audit:questions` | PASS (`8,731` questions across Grades 3–6, `0` errors) | **PASS (`8,731` questions, `0` errors)** |
| Automated Test Suite | `npm test` | `64` test files | **PASS (`65` test files, `441` tests passing)** |
| Production Bundle & SSR | `npm run build` | FAIL (`ALL_CURRICULUM_GRADES is not defined` in `api/_vercelApp.cjs`) | **PASS (Client + SSR + `require('./api/_vercelApp.cjs')` verified)** |
| Static Schema Drift Check | `node scripts/health_check.mjs` | WARN (`9` table gaps + `10` RPC gaps in `health_known_gaps.json`, `if` parser bug) | **PASS (`26` relations, `25` RPCs, `0` gaps, `0` warnings)** |
| Legal Configuration Check | `npm run check:legal` | False positive pass on pending fallback strings | **PASS (Dev warning / `--strict-release` fail-closed gate enforced)** |

---

## 2. Prioritized Defect Inventory

### P0 — Critical Blockers (Security, Data Integrity, Broken Build, Schema Drift)

| ID | Area | File(s) | Finding | Root Cause | Resolution Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P0-01** | Edge Function Auth & Key Fallback | [`supabase/functions/weekly-summary/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/weekly-summary/index.ts), [`supabase/functions/nightly-maintenance/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/nightly-maintenance/index.ts) | Privileged scheduled functions fell back from `SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_ANON_KEY`, used wildcard `Access-Control-Allow-Origin: *`, and lacked constant-time `CRON_SECRET` enforcement. | Early prototype convenience fallback left in Deno Edge Functions. | **FIXED & VERIFIED** (`test/audit-production-fixes.test.ts`) |
| **P0-02** | Honest Email Dispatch Reporting | [`supabase/functions/weekly-summary/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/weekly-summary/index.ts) | Reported `emailDispatched: true` even when `RESEND_API_KEY` was unconfigured and no email was sent. | Hardcoded boolean in response payload. | **FIXED & VERIFIED** (`emailDispatched: false`, `emailDispatchState: 'not_attempted'` unless Resend HTTP 2xx) |
| **P0-03** | Nightly Maintenance Retention & Error Counting | [`supabase/functions/nightly-maintenance/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/nightly-maintenance/index.ts) | Counted initially selected profiles rather than confirmed updated rows, did not filter already-anonymized rows (`display_name != 'Anonymized Learner'`), and returned HTTP 200 on partial failures. | Loop lacked per-row error inspection and idempotency filter. | **FIXED & VERIFIED** (Checks retention policy >= 24m, counts only confirmed updates, returns HTTP 500 on partial failure) |
| **P0-04** | Express Cron Route Authentication | [`server/apiRouter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts), [`server/cronJobs.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/cronJobs.ts) | Scheduled job endpoints needed unified constant-time `CRON_SECRET` verification across all 5 cron routes (`/api/cron/maintenance`, `/api/jobs/nightly-maintenance`, `/api/jobs/weekly-summary`, `/api/jobs/ai-question-generation`, `/api/jobs/telegram-daily-quiz`). | Inconsistent per-route secret checks. | **FIXED & VERIFIED** (`verifyCronJobAuth` with `crypto.timingSafeEqual`) |
| **P0-05** | Vercel Serverless SSR Bundle Crash | [`vite.config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/vite.config.ts), [`scripts/prepare_vercel_server.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/prepare_vercel_server.ts) | `api/_vercelApp.cjs` threw `ReferenceError: ALL_CURRICULUM_GRADES is not defined` at startup because Vite SSR build inherited client `manualChunks`/`codeSplitting` settings. | Client chunk-splitting rules applied during `--ssr` build, splitting `src/data/` into external chunks that were stripped. | **FIXED & VERIFIED** (`codeSplitting: false` on SSR build + runtime `require` smoke check in build script) |
| **P0-06** | Supabase Schema Drift & `if` Relation Bug | [`scripts/health_check.mjs`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_check.mjs), [`scripts/health_known_gaps.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_known_gaps.json), [`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql), [`src/services/adminService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/adminService.ts), [`src/services/parentService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/parentService.ts) | Health check reported `if` as a missing relation, `adminService.ts` / `parentService.ts` queried `admin_audit_logs`, `parent_rewards`, `parent_child_links`, and `problem_reports` whereas live Supabase uses `admin_audit_log`, `family_rewards`, `parent_link_codes`/`profiles`, and `view_open_problem_reports`/`reports`, and `combined_all_migrations.sql` omitted migrations after `20261012`. | `health_check.mjs` view regex lacked `(?:if\s+not\s+exists\s+)?`; service layer guessed table names instead of matching live Supabase schema; `generate_combined_migration.ts` had a static 12-file list. | **FIXED & VERIFIED** (`24` relations, `25` RPCs, `0` static gaps; service layer & migrations aligned with live DB) |
| **P0-07** | RLS Policy Type Mismatch in Migration `20261023000001` | [`supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql) | Referenced `ANY(student_ids)` on `public.subscriptions` before ensuring `student_ids TEXT[]` existed, and compared `user_id = auth.uid()::text` without casting `user_id::text`. | Schema evolution between `20261022000001` and `20261023000001`. | **FIXED & VERIFIED** (`ADD COLUMN IF NOT EXISTS student_ids TEXT[]` and `user_id::text = auth.uid()::text`) |

---

### P1 — High-Priority Compliance, Child Privacy & Release Gates

| ID | Area | File(s) | Finding | Root Cause | Resolution Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P1-01** | Legal Identity Release Gate | [`src/content/legal/constants.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/content/legal/constants.ts), [`scripts/check_legal_config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/check_legal_config.ts) | `check_legal_config.ts` reported "✅ verified" even when fallback strings (`Registration in progress`, `ODPC/CR/PENDING`) were active because it only checked for `TODO`/`PLACEHOLDER`. | Missing check for `PENDING` and `IN PROGRESS` fallback strings in `isLegalIdentityComplete()`. | **FIXED & VERIFIED** (`--strict-release` / `PRODUCTION_RELEASE=true` fails closed until verified owner values are set) |
| **P1-02** | Play Store Checklist vs TWA Billing Posture | [`docs/PLAY_STORE_CHECKLIST.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_CHECKLIST.md), [`twa-manifest.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/twa-manifest.json) | `twa-manifest.json` set `playBilling.enabled: false` and TWA UI hid all M-Pesa prompts, but `PLAY_STORE_CHECKLIST.md` still stated "Digital purchases (managed via Google Play Billing)". | Documentation not updated when Option A (companion/free Android v1.0 app) was selected. | **FIXED & VERIFIED** (`PLAY_STORE_CHECKLIST.md` aligned to Option A) |
| **P1-03** | Android Digital Asset Links Fingerprint | [`public/.well-known/assetlinks.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/public/.well-known/assetlinks.json), [`scripts/verify_assetlinks.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/verify_assetlinks.ts) | Contains `TODO_SET_PLAY_STORE_SHA256_FINGERPRINT_FROM_PLAY_CONSOLE_APP_SIGNING`. | Requires real Play Console App Signing SHA-256 certificate after owner uploads initial AAB. | **BLOCKED — OWNER ACTION REQUIRED** (Fail-closed validator `npm run verify:assetlinks` implemented) |
| **P1-04** | Child Data Deletion Completeness | [`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql) | `delete_learner_data` purged core learning tables (`attempts`, `review_queue`, `lesson_progress`, `skill_mastery`, `reports`, `profiles`) but needed to also purge `daily_lesson_usage`, `weekly_learner_summaries`, `parent_controls`, `family_rewards`, `learner_stats`, `learner_badges`, `analytics_events`, `onboarding_state`, and `parent_link_codes`. | Additional parent/learner tables added across migrations and live DB. | **FIXED & VERIFIED** |

---

### P2 — Operational, CI & Observability Enhancements

| ID | Area | File(s) | Finding | Root Cause | Resolution Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P2-01** | CI Schema Drift & Legal Checks | [`.github/workflows/ci.yml`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/.github/workflows/ci.yml) | PR CI ran question audit, lint, test, and build, but did not run `node scripts/health_check.mjs` or `npm run check:legal`. | Checks were in standalone scripts but not wired into `ci.yml`. | **FIXED & VERIFIED** |
| **P2-02** | Lazy Env Resolution in `postgresStore.ts` | [`server/postgresStore.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/postgresStore.ts) | Evaluated `process.env.SUPABASE_URL` at ESM module import time before `dotenv.config()` ran in `server.ts`. | Top-level constant initialization order in ESM. | **FIXED & VERIFIED** |
| **P2-03** | Automated Staging Load & Backup Runner | [`scripts/loadtest/run_staging_loadtest.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/run_staging_loadtest.ts) | Repository had a k6 script (`scripts/loadtest/loadtest.js`) requiring external k6 binary, but lacked a zero-dependency Node benchmark runner for CI/local verification of 25/50/100 concurrent learners. | k6 not installed in standard Node environment. | **FIXED & VERIFIED** |

---

## 3. Live Environment Verification Summary (`https://gvddvgscydjzpqffwxrn.supabase.co` & Vercel `jifuno`)

1. **Confirmed Present in Live Supabase (`gvddvgscydjzpqffwxrn`)**:
   - **Tables & Views**: `profiles` (with `1` verified admin profile), `questions` (`8,726` live rows), `attempts`, `reports`, `view_open_problem_reports`, `view_question_failure_rates`, `mv_question_failure_rates`, `view_lesson_completion_rates`, `view_daily_active_learners`, `lesson_progress`, `skill_mastery`, `review_queue`, `weekly_learner_summaries`, `maintenance_logs`, `subscriptions`, `telegram_subscribers`, `ai_generation_runs`, `ai_question_candidates`, `admin_roles`, `admin_audit_log`, `game_settings`, `mpesa_payments`, `notification_campaigns`, `system_health`, `analytics_events`, `parent_profiles`, `parent_link_codes`, `parent_link_failures`, `parent_controls`, `family_rewards`, `learner_stats`, `badges`, `learner_badges`, `onboarding_state`, `learning_areas`, `curriculum_strands`, `curriculum_sub_strands`, `lessons`.
   - **RPC Functions**: All `18` callable RPC functions referenced by the frontend/server are confirmed present in live Supabase (`L1 RPC functions: 18 called by code, all present`).
   - **Live Site & API Health (`L3`)**: `https://jifuno.vercel.app/` serves the app shell in `157 ms`, and `/api/auth/me` responds `HTTP 401` in `49 ms`.
2. **Pending Owner SQL Execution in Live Supabase**:
   - Four tables added in migrations `20261022000001_mpesa_payment_constraints.sql` and `20261022000002_postgres_persistence_tables.sql` (`api_rate_limits`, `daily_lesson_usage`, `payment_transactions`, `referral_records`) have not yet been executed in the live Supabase SQL Editor. Run `supabase/migrations/combined_all_migrations.sql` (or those two idempotent migration files) in `https://supabase.com/dashboard/project/gvddvgscydjzpqffwxrn/sql/new` so `health_check.mjs --live` passes `L1` with `0` missing tables.
3. **Vercel Environment Variable Inventory (`prj_ZFLuBv0jFClzUxnYEYwPJTAOmckd`)**:
   - **Configured**: `CRON_SECRET`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_TOKEN`, `ENABLE_AI_QUESTION_GENERATION`, `SUPABASE_ANON_KEY`, `SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `ALLOWED_ORIGIN`, `ALLOWED_ORIGINS`, `APP_URL`, `GEMINI_API_KEY`.
   - **Action Needed Before Production Cutover**: Add `SUPABASE_SERVICE_ROLE_KEY` (for server-side privileged cron/persistence routes) and the 4 verified legal identity variables (`VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, `VITE_ODPC_REGISTRATION_NUMBER`).

---

## 4. Development vs. Production Release Build Gates

| Mode | Command | Legal Gate Behaviour | Digital Asset Links Gate |
| :--- | :--- | :--- | :--- |
| **Development / Preview Build** | `npm run build` or `npm run build:dev` | Runs `scripts/check_legal_config.ts` in warning mode if `PRODUCTION_RELEASE` is not `'true'`. Fails on explicit `TODO`/`PLACEHOLDER`, warns on `[PENDING ...]` fallback values. | Local schema checked via `verifyLocalAssetLinks()` in test suite. |
| **Strict Production Release Build** | `npm run build:release` or `PRODUCTION_RELEASE=true npm run build` | Invokes `scripts/check_legal_config.ts --strict-release` (`npm run check:legal:strict`). **Fails closed (`exit 1`)** if any of `VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, or `VITE_ODPC_REGISTRATION_NUMBER` is missing or contains `[PENDING` / `IN PROGRESS`. | Run `npm run verify:assetlinks` and `npm run verify:assetlinks:remote`. **Fails closed (`exit 1`)** whenever `productionReady` is `false` (including when the Play App Signing SHA-256 fingerprint is still a placeholder). |

---

## 5. Staging Migration & Backup/Restore Procedure (Before Production Application)

> **IMPORTANT:** Do **not** apply `20261027000001_audit_security_and_merge_hardening.sql` or `20261027000002_complete_schema_and_rpc_alignment.sql` directly to production until verified in a staging Supabase project with a tested backup and restore snapshot.

1. **Pre-Migration Encrypted Snapshot**:
   ```bash
   npm run db:backup
   ```
   Verify the generated snapshot manifest and SHA-256 checksums under `backups/<timestamp>/manifest.json`.
2. **Apply Migrations to Staging Project First**:
   - Execute `supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql` and `supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql` against the staging database.
   - Verify that:
     - `public.is_admin()` returns `false` for an authenticated user whose `user_metadata.role` is `'admin'` when they lack a `public.profiles.role = 'admin'` or `public.admin_roles` entry.
     - Ordinary users receive SQLSTATE `42501` if they attempt `UPDATE public.profiles SET role = 'admin'` or `INSERT INTO public.admin_roles`.
     - `public.merge_anonymous_progress` rejects self-merges (`22023`), registered learner source IDs (`42501`), and missing/mismatched source ownership proofs (`42501`).
3. **Verify Restore Drill on Staging**:
   ```bash
   npx tsx scripts/restore_db.ts --dry-run backups/<timestamp>
   ```
4. **Controlled Production Application**:
   - Only after staging verification and owner sign-off, apply the two migrations during a low-traffic window (02:00–04:00 EAT) and run `node scripts/health_check.mjs --live`.

