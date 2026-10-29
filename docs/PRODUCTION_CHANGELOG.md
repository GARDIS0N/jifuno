# Jifuno — Production Readiness Engineering Changelog

**Branch:** `feature/learning-affordability-personalisation` (PR #35)  
**Date:** 2026-10-27

---

## Summary of Verified Engineering Changes

### 1. Security, Cron Authentication & Edge Functions
- **[`supabase/functions/weekly-summary/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/weekly-summary/index.ts)**:
  - Removed privileged fallback from `SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_ANON_KEY`; fails closed with HTTP `500` when credentials or `CRON_SECRET` are missing.
  - Replaced wildcard CORS (`*`) with strict origin allowlist (`ALLOWED_ORIGINS`, `https://jifuno.ke`, `https://www.jifuno.ke`, `https://jifuno.vercel.app`).
  - Added constant-time `CRON_SECRET` authentication (`Bearer` or `x-cron-secret`).
  - Fixed `emailDispatched` so it is `true` only when `RESEND_API_KEY` is configured and Resend confirms HTTP 2xx delivery; otherwise returns `emailDispatched: false` and `emailDispatchState: 'not_attempted'`.
  - Returns HTTP `500` with `success: false` if either `run_weekly_summaries` or `generate_weekly_system_health_report` RPC fails.
- **[`supabase/functions/nightly-maintenance/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/nightly-maintenance/index.ts)**:
  - Applied identical fail-closed service-role check, origin-restricted CORS, and constant-time `CRON_SECRET` authentication.
  - Added retention policy verification (`INACTIVE_RETENTION_MONTHS >= 24`, max 730+ days cutoff).
  - Queries only non-anonymized learner accounts (`display_name != 'Anonymized Learner'`), checks each `.update()` result individually, counts only confirmed updates (`anonymizedProfilesCount`), preserves `parent_user_id`, and returns HTTP `500` on any partial failure.
- **[`server/apiRouter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts) & [`server/cronJobs.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/cronJobs.ts)**:
  - Enforced constant-time `verifyCronJobAuth` across all 5 scheduled job routes (`/api/cron/maintenance`, `/api/jobs/nightly-maintenance`, `/api/jobs/weekly-summary`, `/api/jobs/ai-question-generation`, `/api/jobs/telegram-daily-quiz`).
  - Added `sessionId` idempotency to `POST /api/game/submit-session` to prevent duplicate XP/coin awards or double-counting daily free lessons on network retries.
  - Added `/api/learning/check-answer` route alias and `userAnswer`/`timeSpentMs` parameter compatibility on `POST /api/check-answer`.

### 2. Supabase Schema Drift & Ordered Idempotent Migrations
- **[`scripts/health_check.mjs`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_check.mjs)**:
  - Fixed view extraction regex (`(?:if\s+not\s+exists\s+)?`) and excluded SQL keywords so `CREATE MATERIALIZED VIEW IF NOT EXISTS` no longer produces a bogus `if` relation entry.
  - Filtered root OpenAPI path `""` and internal `_supabase_migrations` from `liveRelations` in `--live` mode.
- **[`src/services/adminService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/adminService.ts) & [`src/services/parentService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/parentService.ts)**:
  - Aligned service queries with the actual live Supabase relation names (`admin_audit_log`, `family_rewards`, `profiles.parent_user_id`, `view_open_problem_reports`, and `reports`), eliminating the 4 mismatched relation names (`admin_audit_logs`, `parent_rewards`, `parent_child_links`, `problem_reports`).
- **[`supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql)**:
  - Ensured `subscriptions.student_ids TEXT[]` exists prior to policy creation and cast `payment_transactions.user_id::text` safely.
- **[`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql)**:
  - Defined all live Supabase tables (`admin_roles`, `admin_audit_log`, `game_settings`, `mpesa_payments`, `notification_campaigns`, `system_health`, `analytics_events`, `parent_profiles`, `parent_link_codes`, `parent_link_failures`, `parent_controls`, `family_rewards`, `learner_stats`, `badges`, `learner_badges`, `onboarding_state`, `learning_areas`, `curriculum_strands`, `curriculum_sub_strands`, `lessons`) and all 10 admin/parent RPCs (`admin_get_overview`, `admin_search_users`, `admin_set_question_status`, `get_system_health`, `parent_get_children_overview`, `parent_get_child_subject_progress`, `create_parent_link_code`, `redeem_parent_link_code`, `start_trial`, `get_my_today_minutes`) with RLS enabled.
- **[`scripts/generate_combined_migration.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/generate_combined_migration.ts) & [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql)**:
  - Updated generator to include all 19 ordered migrations (`154,272` bytes) and cleared [`scripts/health_known_gaps.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_known_gaps.json) (`0` static gaps).

### 3. Build, Legal Gate, Android TWA & CI
- **[`vite.config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/vite.config.ts) & [`scripts/prepare_vercel_server.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/prepare_vercel_server.ts)**:
  - Disabled client chunk splitting during SSR builds (`isSsrBuild ? { rolldownOptions: { output: { codeSplitting: false } } }`) and added a runtime `require('./api/_vercelApp.cjs')` smoke check to `npm run build`.
- **[`src/content/legal/constants.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/content/legal/constants.ts) & [`scripts/check_legal_config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/check_legal_config.ts)**:
  - Hardened `isLegalIdentityComplete()` to reject `PENDING` and `IN PROGRESS` fallback values, and added `--strict-release` / `PRODUCTION_RELEASE=true` fail-closed enforcement.
- **[`scripts/verify_assetlinks.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/verify_assetlinks.ts) & [`docs/PLAY_STORE_CHECKLIST.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_CHECKLIST.md)**:
  - Added automated local/remote Digital Asset Links validator (`npm run verify:assetlinks`) and aligned Play Store documentation to Option A (`playBilling.enabled: false`).
- **[`.github/workflows/ci.yml`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/.github/workflows/ci.yml)**:
  - Added `node scripts/health_check.mjs` and `npm run check:legal` to the CI pipeline.

### 4. Blocking Security Corrections & Full-Stack Observability
- **Administrator Authorization Lockdown**:
  - Deprecated caller-editable `user_metadata.role = 'admin'` in `public.is_admin()`.
  - Re-anchored authorization exclusively to server-controlled sources (`admin_roles` table, trusted `app_metadata`, or service role).
  - Explicitly set `search_path = public, pg_temp` across all 22 `SECURITY DEFINER` functions in migrations `20261027000001` and `20261027000002`.
- **Cryptographic Anonymous Session Verification**:
  - Implemented client-side high-entropy cryptographic token generation (`crypto.getRandomValues`) with SHA-256 server-side hashing in `public.register_anonymous_session()`.
  - Updated `public.merge_anonymous_progress()` to require unhashed session proof verification, enforcing atomic one-time claims, expiry validation, and cross-account merge rejection.
  - Added comprehensive negative regression test suites (`test/blocking-security-corrections.test.ts`, `test/guest-session-security-flow.test.ts`).
- **Server Credential Fallback Lockdown**:
  - Removed insecure `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` fallback from `server/postgresStore.ts` and `supabase/functions/weekly-summary/index.ts`.
  - Privileged server operations fail closed with clear diagnostic logging if `SUPABASE_SERVICE_ROLE_KEY` is not present.
- **Client Product Analytics (PostHog)**:
  - Instrumented `posthog-js` with automated child PII scrubbing and graceful dormancy when unconfigured.
- **Full-Stack Error Monitoring & Structured Logging (Sentry)**:
  - Instrumented `@sentry/react` (client) with full text and input masking (`maskAllText: true`, `maskAllInputs: true`) and recursive PII redaction for COPPA/KDPA compliance.
  - Instrumented `@sentry/node` (server) with Express error-handling middleware and sensitive header stripping (`authorization`, `cookie`, `x-cron-secret`).
  - Added structured loggers `sentryLogger` and `serverLogger` (`info`, `warn`, `error`, `breadcrumb`).
  - Added diagnostic test endpoint `GET /api/debug/sentry-test` for end-to-end verification.

