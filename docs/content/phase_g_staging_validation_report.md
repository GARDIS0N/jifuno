# Jifuno Phase G / G2 — Live Staging Security Remediation & Validation Report

> **Final Verdict**: **`STAGING VALIDATED WITH BLOCKERS`**  
> **Staging Project Identity (Safe Reference Only)**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`).  
> **Production Isolation Proof**: Production project `jifuno` (`gvddvgscydjzpqffwxrn`) was **never** accessed, migrated, or modified.

---

## 1. Migrations Applied to `jifuno-staging` (`hmbpethyexejjvvizqpo`)

| Order | Migration | Status | Summary |
|---:|---|---|---|
| 0 | `baseline_admin_roles_prereq` | **APPLIED** | Created `public.admin_roles` + `public.has_admin_role(text[])` |
| 1 | `20261126000001` + `000004` (`admin_content_review_system_00001`) | **APPLIED** | `content_review_{items,versions,audit_logs}`, `can_publish_content`, RLS, immutability triggers, hardened `enforce_content_review_governance()` |
| 2 | `20261126000002` (`curriculum_inventory_and_acquisition_queue_00002`) | **APPLIED** | `curriculum_inventory_records` (`chk_kicd_verified_requires_official_source`) & `curriculum_acquisition_queue` + RLS |
| 3 | `20261126000003` (`generation_orchestrator_00003`) | **APPLIED** | `content_generation_{jobs,checkpoints,cost_ledger,events}`, `UNIQUE (idempotency_key)`, `uq_active_generation_job_scope`, immutability triggers + RLS |
| 4 | **`20261126000005`** (`payment_transactions_rls_00005a` + `admin_roles_role_check_00005b`) | **APPLIED** | Least-privilege RLS & grants on `public.payment_transactions`; widened `public.admin_roles` `admin_roles_role_check` |

---

## 2. Phase G2 Security Changes & Live PostgreSQL 17.11 Proof

### Task 1 — `public.payment_transactions` Least-Privilege RLS & Grants
- **Grants**: `REVOKE ALL` from `anon` (`0` grants); `REVOKE INSERT, UPDATE, DELETE, TRUNCATE` from `authenticated`; `GRANT SELECT` to `authenticated`. M-Pesa callbacks write exclusively via server-side `service_role`.
- **RLS Enabled**: `rowsecurity = true`.
- **Policies**:
  - `payment_transactions_select_own` (`SELECT TO authenticated`): `user_id IS NOT NULL AND user_id = (SELECT auth.uid())`
  - `payment_transactions_select_admin` (`SELECT TO authenticated`): `public.has_admin_role(ARRAY['super_admin', 'finance', 'support'])`
  - Zero `INSERT`/`UPDATE`/`DELETE` policies for `anon` or `authenticated`.

### Task 2 — `public.admin_roles` `role` CHECK Constraint
- Widened `admin_roles_role_check` via version-controlled migration `20261126000005` to:
  `CHECK (role = ANY (ARRAY['super_admin', 'content_admin', 'read_only_admin', 'content_editor', 'support', 'finance', 'analyst']))`

### Live Transactional DB Security Verification (`hmbpethyexejjvvizqpo`, cleanly rolled back)
| # | Live PostgreSQL 17.11 Test | Result |
|---:|---|---|
| 1 | `admin_roles` accepts `content_admin` & `read_only_admin` | **PASS** |
| 2 | `admin_roles` rejects invalid role `'hacker_admin'` | **PASS (`23514`)** |
| 3 | `SET LOCAL ROLE anon` → `SELECT` on `payment_transactions` | **BLOCKED — `PASS (42501)`** |
| 4 | `SET LOCAL ROLE authenticated` (`user_a`) → `SELECT` on `payment_transactions` | **PASS (`1/2` rows — own row only)** |
| 5 | `SET LOCAL ROLE authenticated` → `INSERT` on `payment_transactions` | **BLOCKED — `PASS (42501)`** |
| 6 | `SET LOCAL ROLE authenticated` → `UPDATE` on `payment_transactions` | **BLOCKED — `PASS (42501)`** |
| 7 | `SET LOCAL ROLE authenticated` → `DELETE` on `payment_transactions` | **BLOCKED — `PASS (42501)`** |
| 8–16 | Phase G governance triggers, unique indexes & immutability (`content_review_*`, `content_generation_*`, `curriculum_inventory_records`) | **9/9 PASS** (`10/10` RLS tables, `5/5` triggers, `3/3` unique indexes, `0` forbidden mutation policies) |

---

## 3. Task 3 — Node REST Round-Trip Status (`test/staging-postgres-roundtrip.test.ts`)
- Implemented live integration test `npm run test:staging-roundtrip` exercising `PostgresContentReviewRepository` and `PostgresGenerationOrchestratorRepository` (reads, writes, RLS anon isolation, duplicate active job `409`, atomic worker lock claim, idempotent checkpoint upsert, synthetic cleanup, and hard abort if URL matches production `gvddvgscydjzpqffwxrn`).
- **Execution Result**: **BLOCKED (Exit Code 2)** — `.env.staging.local` is not yet populated with `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_SUPABASE_SERVICE_ROLE_KEY`. Not marked as passed without actual execution evidence.

---

## 4. Task 4 — 12-Point Regression Suite Results

| Command | Exit Code | Result | Coverage |
|---|---:|---|---|
| `npm run test:task1` | `0` | **7/7 PASS** | M-Pesa callback token `timingSafeEqual`, fail-closed prod, amount verification, durable idempotency |
| `npm run test:mpesa-durable` | `0` | **4/4 PASS** | Durable cross-instance payment hydration & subscription activation |
| `npm run test:phase-g-staging` | `0` | **5/5 PASS** | Fail-closed Postgres `503`, SQLSTATE mapping, strict published filters, 14-step E2E workflow |
| `npm run test:phase-f-audit` | `0` | **5/5 PASS** | Client bypass blocked, legacy tagging, forged reviewer blocked, `no-store` cache + epoch |
| `npm run test:learner-delivery` | `0` | **5/5 PASS** | Unpublished leakage blocked, answer keys stripped, unpublish & rollback |
| `npm run test:orchestrator` | `0` | **13/13 PASS** | Jobs, RBAC, pause/resume, retries, crash recovery, idempotency, concurrency lock, budget cap, cost ledger |
| `npm run test:content-review` | `0` | **11/11 PASS** | Submit, review, approve, reject, publish separation, bulk confirmation, rollback, audit immutability |
| `npm run test:curriculum-inventory` | `0` | **5/5 PASS** | All 9 grades, KICD verification restrictions, Grade 9 gaps |
| `npm run lint` (`tsc --noEmit`) | `0` | **0 errors** | Full TypeScript type-check |

---

## 5. Rollback Instructions
- Rollback scripts exist for every migration in `supabase/migrations/rollbacks/` (`20261126000001` through `20261126000005`).
- For `20261126000005`, apply `supabase/migrations/rollbacks/20261126000005_payment_transactions_rls_and_admin_roles_rollback.sql` **only on a disposable staging snapshot** (never disable RLS on `payment_transactions` in production).

---

## 6. Remaining Blocker Before `STAGING VALIDATED`
1. **Create gitignored `.env.staging.local`** in the repo root with `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_SUPABASE_SERVICE_ROLE_KEY` for `hmbpethyexejjvvizqpo`, then run:
   ```powershell
   npm run test:staging-roundtrip
   ```
2. **Review & Merge PR** (`feat/phase-g2-staging-remediation` → `main`) once Task 3 passes.
3. **Reminder**: `daypilot` (`vqpdyrihgnfkfgpotaes`) remains paused temporarily while `jifuno-staging` is active.
