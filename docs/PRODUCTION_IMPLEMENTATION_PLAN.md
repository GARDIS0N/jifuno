# Jifuno — Production Implementation Plan & Execution Matrix

**Repository:** `https://github.com/GARDIS0N/jifuno`  
**Branch:** `feature/learning-affordability-personalisation` (PR #35)  
**Target Scale:** ~1,000 Monthly Active Learners (Grades 3–6 CBC)  
**Budget Ceiling:** KSh 5,000 / month

---

## 1. Phase-by-Phase Engineering Execution Matrix

| Phase | Objective | Key Deliverables & Files Modified | Verification Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Repository Audit & Baseline | [`docs/PRODUCTION_READINESS_AUDIT.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PRODUCTION_READINESS_AUDIT.md) | **COMPLETE** |
| **Phase 2** | Fix Supabase Production Schema Drift | [`scripts/health_check.mjs`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_check.mjs), [`scripts/health_known_gaps.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/health_known_gaps.json), [`scripts/generate_combined_migration.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/generate_combined_migration.ts), [`supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql), [`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql), [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql) | **CODE COMPLETE / LIVE SQL READY FOR OWNER** |
| **Phase 3** | Auth, Authorization & API Security | [`server/apiRouter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts), [`server/cronJobs.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/cronJobs.ts), [`supabase/functions/weekly-summary/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/weekly-summary/index.ts), [`supabase/functions/nightly-maintenance/index.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/nightly-maintenance/index.ts), [`test/audit-production-fixes.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/audit-production-fixes.test.ts), [`test/security-rls-privacy.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/security-rls-privacy.test.ts) | **COMPLETE** |
| **Phase 4** | Legal Configuration & Child Privacy | [`src/content/legal/constants.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/content/legal/constants.ts), [`scripts/check_legal_config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/check_legal_config.ts), [`docs/CHILD_PRIVACY_AND_DATA_MAP.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/CHILD_PRIVACY_AND_DATA_MAP.md) | **CODE COMPLETE / OWNER INPUT REQUIRED FOR ODPC & ADDRESS** |
| **Phase 5** | Android & Google Play Readiness | [`twa-manifest.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/twa-manifest.json), [`public/.well-known/assetlinks.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/public/.well-known/assetlinks.json), [`scripts/verify_assetlinks.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/verify_assetlinks.ts), [`docs/PLAY_STORE_CHECKLIST.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_CHECKLIST.md), [`docs/PLAY_STORE_RELEASE_RUNBOOK.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_RELEASE_RUNBOOK.md) | **CODE COMPLETE / OWNER SHA-256 FINGERPRINT REQUIRED** |
| **Phase 6** | Reliable Scheduled AI Quiz Generation | [`src/services/questionGeneratorService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/questionGeneratorService.ts), [`supabase/migrations/20261024_08_ai_question_generation.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261024_08_ai_question_generation.sql), [`test/ai-question-generation.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/ai-question-generation.test.ts) | **COMPLETE** |
| **Phase 7** | Database Performance & Data Integrity | [`supabase/migrations/20261011_07_reliability_and_indexes.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261011_07_reliability_and_indexes.sql), [`supabase/migrations/20261022000001_mpesa_payment_constraints.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261022000001_mpesa_payment_constraints.sql), [`server/postgresStore.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/postgresStore.ts) | **COMPLETE** |
| **Phase 8** | Backups, Recovery & Operations | [`scripts/backup_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/backup_db.ts), [`scripts/restore_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/restore_db.ts), [`docs/DATABASE_RECOVERY_RUNBOOK.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/DATABASE_RECOVERY_RUNBOOK.md) | **COMPLETE** |
| **Phase 9** | Load & Resilience Testing | [`scripts/loadtest/loadtest.js`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/loadtest.js), [`scripts/loadtest/run_staging_loadtest.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/run_staging_loadtest.ts), [`docs/LOAD_TESTING.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/LOAD_TESTING.md) | **COMPLETE** |
| **Phase 10** | Hosting & KSh 5,000 Budget Control | [`docs/PRODUCTION_BUDGET.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PRODUCTION_BUDGET.md) | **COMPLETE** |
| **Phase 11** | CI, Release Checks & Monitoring | [`.github/workflows/ci.yml`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/.github/workflows/ci.yml), [`.github/workflows/health-monitor.yml`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/.github/workflows/health-monitor.yml), [`vite.config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/vite.config.ts), [`scripts/prepare_vercel_server.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/prepare_vercel_server.ts) | **COMPLETE** |
| **Phase 12** | Full End-to-End Acceptance Verification | `npm test` (`65` suites, `441` tests), `npm run build`, `node scripts/health_check.mjs`, [`docs/PRODUCTION_CHANGELOG.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PRODUCTION_CHANGELOG.md) | **COMPLETE** |

---

## 2. Owner Release Gate Checklist (Before Flipping to Public Production)

1. **Apply Consolidated Database Schema to Live Supabase**:
   - Open Supabase SQL Editor for project `gvddvgscydjzpqffwxrn` and execute [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql).
   - Ensure at least one user profile in `public.profiles` has `role = 'admin'` so `L2 admin account` in `scripts/health_check.mjs --live` passes.
   - Verify with `node scripts/health_check.mjs --live`.
2. **Set Verified Legal Identity Environment Variables**:
   - Configure `VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, and `VITE_ODPC_REGISTRATION_NUMBER` in Vercel Project Settings.
   - Verify with `npx tsx scripts/check_legal_config.ts --strict-release`.
3. **Configure Android App Signing Fingerprint**:
   - Upload signed `app-release-bundle.aab` to Google Play Console Closed Testing.
   - Copy the **App signing key certificate (SHA-256)** from *Google Play Console -> Test and release -> Setup -> App signing* into [`public/.well-known/assetlinks.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/public/.well-known/assetlinks.json).
   - Verify with `npm run verify:assetlinks` and `npm run verify:assetlinks:remote`.
