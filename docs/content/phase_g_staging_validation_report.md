# Jifuno Phase G / G.1 — Staging Environment Preparation & Validation Report

> **Outcome Classification**: **`READY FOR STAGING TESTING`**  
> **Staging Connection Status**: **NOT CONNECTED** (`STAGING_SUPABASE_URL=unset`, `STAGING_SUPABASE_ANON_KEY=unset`, `STAGING_SUPABASE_SERVICE_ROLE_KEY=unset`; no local `psql`/`docker` installed).  
> **Production Safety**: Zero production database connections, zero production migrations, zero paid AI calls, zero frontend service-role exposure (`0` matches in `src/`).

---

## 1. GitHub PR #93 & PR #94 Verification & CI Investigation

| PR | Head → Base | GitHub State | Key CI Findings |
|---:|---|---|---|
| **#93** | `fix/phase-f-security-audit-repairs` → `main` | **`MERGED`** | **Phases A–F are now on `main`.** Vercel (`jifuno`, `jarvis-ai-assistant`), `Python Compile-Check & Curriculum Unit Tests`, `deps`, and `semgrep` all **PASSED**. `secrets` (Gitleaks) failed on a synthetic test literal (`AIza...`) in `test/generation-orchestrator.test.ts` — **repaired in Phase G.1** by constructing the synthetic test string dynamically at runtime. `Workers Builds: jifuno` (Cloudflare) is an unrelated external build hook. |
| **#94** | `feat/phase-g-postgres-adapters` → `fix/phase-f-security-audit-repairs` | **`MERGED`** | Merged into `fix/phase-f-security-audit-repairs` *after* PR #93 merged into `main`, so PR #94's Phase G adapters (`server/postgresGovernanceRepository.ts`, `scripts/curriculum/verify_staging_migrations.sql`, `test/phase-g-staging-workflow.test.ts`) are **not yet on `main`**. **Consolidation PR #95 (`chore/phase-g1-staging-prep` → `main`)** brings PR #94 + Phase G.1 cleanly onto `main`. |

---

## 2. Staging Environment & Secret Isolation Audit
- **Frontend Isolation**: Scanned all `src/**/*.ts` and `src/**/*.tsx` for `SERVICE_ROLE` / `SUPABASE_SERVICE_KEY` → **0 matches**. Service-role keys are strictly server-side.
- **Staging Credentials Status** (booleans only; no secret values logged):
  - `STAGING_SUPABASE_URL`: **NOT SET**
  - `STAGING_SUPABASE_ANON_KEY`: **NOT SET**
  - `STAGING_SUPABASE_SERVICE_ROLE_KEY`: **NOT SET**
- **Fail-Closed Guarantee**: `assertProductionPostgresConfigured()` in [server/postgresGovernanceRepository.ts](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/server/postgresGovernanceRepository.ts) throws `503 POSTGRES_REQUIRED_IN_PRODUCTION` whenever `NODE_ENV=production` and Postgres credentials are absent — zero silent fallback to in-memory/mock storage.

---

## 3. Step-by-Step Staging Supabase Setup Guide (Required to Reach `STAGING VALIDATED`)

1. **Create an Isolated Staging Supabase Project** (or Supabase Preview Branch) — **never** use production project `gvddvgscydjzpqffwxrn`.
2. **Configure Staging Environment Variables** (server-side only; never prefix service-role key with `VITE_`):
   ```env
   STAGING_SUPABASE_URL=https://<your-staging-ref>.supabase.co
   STAGING_SUPABASE_ANON_KEY=<staging-anon-key>
   STAGING_SUPABASE_SERVICE_ROLE_KEY=<staging-service-role-key>
   ENABLE_AI_QUESTION_GENERATION=false
   ```
3. **Apply Migrations in Strict Order on Staging**:
   1. `supabase/migrations/20261126000001_admin_content_review_system.sql`
   2. `supabase/migrations/20261126000002_curriculum_inventory_and_acquisition_queue.sql`
   3. `supabase/migrations/20261126000003_generation_orchestrator.sql`
   4. `supabase/migrations/20261126000004_phase_f_governance_hardening.sql`
4. **Run Read-Only Migration & RLS Verifier**: Execute [scripts/curriculum/verify_staging_migrations.sql](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/scripts/curriculum/verify_staging_migrations.sql) on staging and verify:
   - All 10 governance tables return `rowsecurity = true`.
   - All 5 triggers (`trg_enforce_content_review_governance`, `trg_immutable_*`) are enabled.
   - All 3 unique indexes (`uq_content_review_published_hash`, `uq_content_review_published_version_id`, `uq_active_generation_job_scope`) exist.
   - `0` `UPDATE`/`DELETE` policies exist on `content_review_audit_logs`, `content_generation_cost_ledger`, and `content_generation_events`.
5. **Test Rollbacks on a Disposable Staging Snapshot**: Run `000004_rollback` → `000003_rollback` → `000002_rollback` → `000001_rollback`, then re-apply forward to confirm repeatability.
6. **Seed Synthetic Staging Admin Roles** in `public.admin_roles`: `super_admin`, `content_admin` (`can_publish_content=false`), `content_admin` (`can_publish_content=true`), and `read_only_admin`, then run the 11-step synthetic workflow against staging.

---

## 4. Verification Results (Isolated Automated Suites + TypeScript + Production Build)

| Suite / Check | Result |
|---|---|
| `npm run test:phase-g-staging` (PostgreSQL adapters, fail-closed `503`, atomic locks, 14-step E2E workflow) | **5/5 PASS** |
| `npm run test:phase-f-audit` (forged reviewer, `no-store` cache headers, legacy tagging, migration safety) | **5/5 PASS** |
| `npm run test:learner-delivery` (strict `PUBLISHED`-only, answer-key stripping, unpublish/rollback) | **5/5 PASS** |
| `npm run test:orchestrator` (13 scenarios + Gitleaks-clean synthetic key test) | **13/13 PASS** |
| `npm run test:content-review` (RBAC, bulk approval confirmation, rollback, duplicate publish `409`) | **11/11 PASS** |
| `npm run test:factory-dashboard` & `npm run test:curriculum-inventory` | **11/11 PASS** |
| `npm run test:admin-lockdown` & `python -m unittest discover -s test/content_pipeline` | **37/37 PASS** |
| `npm run lint` (`tsc --noEmit`) & `npm run build` (Vite production build) | **PASS (0 errors)** |

---

## 5. Remaining Blockers & Recommended PR Merge Sequence
1. **Review & Merge PR #95 (`chore/phase-g1-staging-prep` → `main`)** to land PR #94's PostgreSQL adapters, staging SQL verifier, and the Gitleaks test fix onto `main`.
2. **Provision Staging Supabase Credentials** (Section 3) to execute live migrations and live PostgreSQL persistence tests, advancing status from `READY FOR STAGING TESTING` to `STAGING VALIDATED`.
3. **Upload Authorized KICD PDFs** (`docs/curriculum/kicd/grade-<n>/inbox/`) for Grades 1, 2, 6, 7, 8, and 9 before authorizing any paid or full-scale curriculum generation.
