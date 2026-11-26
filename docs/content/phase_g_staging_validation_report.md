# Jifuno Phase G — Live Staging Validation Report

> **Final Verdict**: **`STAGING VALIDATED WITH BLOCKERS`**  
> **Staging Project Identity (Safe Reference Only)**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`).  
> **Production Isolation Proof**: Production project `jifuno` (`gvddvgscydjzpqffwxrn`) was **never** connected to, migrated, or modified (`hmbpethyexejjvvizqpo !== gvddvgscydjzpqffwxrn`).

---

## 1. Live Staging Migration Results (`hmbpethyexejjvvizqpo`)

Pre-flight inspection detected that `jifuno-staging` (created `2026-11-05`) lacked baseline `public.admin_roles` and `public.has_admin_role(text[])`. All migrations were applied sequentially to **`jifuno-staging`** with zero errors:

| Order | Applied Migration Name | Result | Notes |
|---:|---|---|---|
| 0 | `baseline_admin_roles_prereq` | **PASS** | Created `public.admin_roles` (RLS enabled) + `public.has_admin_role(text[])` |
| 1 | `admin_content_review_system_00001` *(includes `00004` trigger hardening)* | **PASS** | Created `content_review_{items,versions,audit_logs}`, `can_publish_content`, RLS, immutability triggers, and hardened `enforce_content_review_governance()` |
| 2 | `curriculum_inventory_and_acquisition_queue_00002` | **PASS** | Created `curriculum_inventory_records` (with `chk_kicd_verified_requires_official_source`) & `curriculum_acquisition_queue` + RLS |
| 3 | `generation_orchestrator_00003` | **PASS** | Created `content_generation_{jobs,checkpoints,cost_ledger,events}`, `UNIQUE (idempotency_key)`, `uq_active_generation_job_scope`, immutability triggers + RLS |

### Live Schema & RLS Verification (`verify_staging_migrations.sql` on `hmbpethyexejjvvizqpo`)
- **`rls_enabled_tables_count`**: **`10 / 10`** (all governance tables have RLS enabled)
- **`active_governance_triggers_count`**: **`5 / 5`** (`trg_enforce_content_review_governance`, `trg_immutable_content_review_versions`, `trg_immutable_content_review_audit_logs`, `trg_immutable_gen_cost_ledger`, `trg_immutable_gen_events`)
- **`unique_safety_indexes_count`**: **`3 / 3`** (`uq_content_review_published_hash`, `uq_content_review_published_version_id`, `uq_active_generation_job_scope`)
- **`forbidden_mutation_policies_count`**: **`0`** (`0` `UPDATE`/`DELETE` policies on immutable audit/cost/event tables)

---

## 2. Live PostgreSQL 17.11 Governance, Constraint & Immutability Proof

Executed inside an atomic transactional block on `jifuno-staging` (`hmbpethyexejjvvizqpo`) and cleanly rolled back (leaving `0` synthetic rows):

| # | Live PostgreSQL 17.11 Assertion | Observed SQLSTATE / Result |
|---:|---|---|
| 1 | Direct `INSERT` as `PUBLISHED` into `content_review_items` | **BLOCKED — `PASS (23514)`** |
| 2 | Direct `UPDATE` from `DRAFT` → `PUBLISHED` without approval | **BLOCKED — `PASS`** |
| 3 | Marking unofficial OER URL as `KICD_VERIFIED` in `curriculum_inventory_records` | **BLOCKED — `PASS (23514)`** |
| 4 | Inserting unauthorized paid job (`dry_run=false, paid_authorized=false`) | **BLOCKED — `PASS (23514)`** |
| 5 | Inserting duplicate active job for same `scope_dedup_key` | **BLOCKED — `PASS (23505)`** |
| 6 | Inserting duplicate checkpoint for same `idempotency_key` | **BLOCKED — `PASS (23505)`** |
| 7 | Inserting `cost_basis='ACTUAL'` with `actual_cost_usd=NULL` | **BLOCKED — `PASS (23514)`** |
| 8 | Attempting `UPDATE` on `content_generation_cost_ledger` | **BLOCKED — `PASS (42501)`** |
| 9 | Attempting `DELETE` on `content_review_audit_logs` | **BLOCKED — `PASS (42501)`** |

---

## 3. Automated Test Suites, Gitleaks Fix & Build Verification

| Command | Exit Code | Result |
|---|---:|---|
| `npm run test:phase-g-staging` | `0` | **5/5 PASS** (fail-closed `503`, SQLSTATE mapping, strict published SQL filters, atomic lock, 14-step E2E workflow) |
| `npm run test:phase-f-audit` | `0` | **5/5 PASS** (client bypass blocked, legacy tagging, forged reviewer blocked, `no-store` cache + epoch, non-destructive migrations) |
| `npm run test:learner-delivery` | `0` | **5/5 PASS** (zero unpublished leakage, answer keys stripped, unpublish & rollback immediacy) |
| `npm run test:orchestrator` | `0` | **13/13 PASS** (includes Gitleaks-clean dynamic synthetic key fixture) |
| `npm run test:content-review` | `0` | **11/11 PASS** |
| `npm run test:factory-dashboard` | `0` | **6/6 PASS** |
| `npm run test:curriculum-inventory` | `0` | **5/5 PASS** |
| `npm run test:admin-lockdown` | `0` | **21/21 PASS** |
| `python -m unittest discover -s test/content_pipeline` | `0` | **16/16 PASS** |
| `npm run lint` (`tsc --noEmit`) | `0` | **0 errors** |
| `npm run build` | `0` | **PASS** |

---

## 4. Remaining Blockers (Why Verdict Is `STAGING VALIDATED WITH BLOCKERS`)

1. **Staging Env Vars Not Exported Locally for Node REST Client Run**: `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_SUPABASE_SERVICE_ROLE_KEY` are still unset in the local shell/dotenv, so the Node `PostgresContentReviewRepository` / `PostgresGenerationOrchestratorRepository` client-side HTTP round-trips against `hmbpethyexejjvvizqpo` could not be executed from Node yet (all DDL, RLS, triggers, constraints, and immutability were proven live via Supabase MCP).
2. **Pre-Existing Critical Supabase Advisory on `jifuno-staging`**: `public.payment_transactions` (from the `2026-11-05` baseline) has **Row Level Security disabled** (`rls_enabled: false`). Per safety rules, remediation was **not** auto-applied — review and decide whether to enable RLS + policies on `public.payment_transactions`:
   ```sql
   ALTER TABLE "public"."payment_transactions" ENABLE ROW LEVEL SECURITY;
   ```
3. **`admin_roles.role` CHECK Widening on `jifuno-staging`**: Because Supabase MCP auto-cancelled `DROP CONSTRAINT` during `apply_migration`, widen `public.admin_roles` CHECK in the Supabase SQL Editor on `hmbpethyexejjvvizqpo` to accept `content_admin` and `read_only_admin` alongside `super_admin`/`content_editor`/`support`.
4. **PR Merge & KICD PDFs**: Open and merge `chore/phase-g1-staging-prep` → `main` (`https://github.com/GARDIS0N/jifuno/pull/new/chore/phase-g1-staging-prep`), and upload authorized KICD PDFs into `docs/curriculum/kicd/grade-<n>/inbox/` before any full-scale generation.
5. **Reminder**: `daypilot` (`vqpdyrihgnfkfgpotaes`) was paused temporarily per Option 1 to free the free-tier slot for `jifuno-staging`.
