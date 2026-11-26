# Jifuno Phase G / G2 — Live Staging Security Remediation & Validation Report

> **Final Verdict**: **`STAGING VALIDATED WITH BLOCKERS`**  
> **Staging Project Identity (Safe Reference Only)**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`).  
> **Production Isolation Proof**: Production project `jifuno` (`gvddvgscydjzpqffwxrn`) was **never** accessed, migrated, or modified.  
> **Daypilot Status**: `daypilot` (`vqpdyrihgnfkfgpotaes`) confirmed `INACTIVE` (paused, untouched).

---

## 1. Project Identity & Environment Verification

- **Branch / PR**: `feat/phase-g2-staging-remediation` → `main` ([PR #95](https://github.com/GARDIS0N/jifuno/pull/95), `OPEN`, `MERGEABLE`).
- **`.gitignore` Verification**: `git check-ignore -v .env.staging.local` matched `.gitignore:7:.env*`. Zero credentials committed to Git.
- **Credential Discovery (No Secrets Printed)**:
  - `STAGING_SUPABASE_URL` (`https://hmbpethyexejjvvizqpo.supabase.co`): Verified via Supabase MCP `get_project_url`.
  - `STAGING_SUPABASE_ANON_KEY`: Verified via Supabase MCP `get_publishable_keys` (`hmbpethyexejjvvizqpo`).
  - `STAGING_SUPABASE_SERVICE_ROLE_KEY`: **MISSING** locally (`.env.staging.local` absent; not set in shell environment; Supabase MCP intentionally does not expose `service_role` keys).

---

## 2. Migrations Applied to `jifuno-staging` (`hmbpethyexejjvvizqpo`)

Verified via `supabase.list_migrations`:

| Order | Applied Version / Name | Local Migration File | Status |
|---:|---|---|---|
| 0 | `20261126161227_baseline_admin_roles_prereq` | Baseline prereq (`public.admin_roles`, `has_admin_role(text[])`) | **APPLIED** |
| 1 | `20261126161525_admin_content_review_system_00001` | `20261126000001` + `20261126000004` | **APPLIED** |
| 2 | `20261126161626_curriculum_inventory_and_acquisition_queue_00002` | `20261126000002` | **APPLIED** |
| 3 | `20261126161654_generation_orchestrator_00003` | `20261126000003` | **APPLIED** |
| 4 | `20261126163313_payment_transactions_rls_00005a` + `20261126163332_admin_roles_role_check_00005b` | `20261126000005_payment_transactions_rls_and_admin_roles.sql` | **APPLIED** |

---

## 3. Payment Security Audit & Live RLS Evidence (`public.payment_transactions`)

### Database Controls Applied (`20261126000005`)
- **Grants**: `REVOKE ALL` from `anon` (`0` grants); `REVOKE INSERT, UPDATE, DELETE, TRUNCATE` from `authenticated`; `GRANT SELECT` to `authenticated`.
- **RLS Enabled**: `relrowsecurity = true` (Supabase Security Advisor `rls_disabled_in_public` count = **0**).
- **Policies**:
  - `payment_transactions_select_own` (`SELECT TO authenticated`): `user_id IS NOT NULL AND user_id = (SELECT auth.uid())`
  - `payment_transactions_select_admin` (`SELECT TO authenticated`): `public.has_admin_role(ARRAY['super_admin', 'finance', 'support'])`
  - Zero `INSERT`/`UPDATE`/`DELETE` policies for `anon` or `authenticated`. Server-side M-Pesa callbacks write exclusively via `service_role`.

### Application Callback Audit (`server/apiRouter.ts:2388-2542`)
- **Verified Strong Controls**:
  - Production fails closed (`403`) if `MPESA_CALLBACK_SECRET` is unset (`line 2397`).
  - Constant-time token verification using `crypto.timingSafeEqual` (`line 2406`).
  - Unmatched callbacks are rejected without crediting and raise an `ERROR` system alert (`line 2418`).
  - Durable idempotency ignores duplicate callbacks for already-settled (`SUCCESS` / `FAILED`) transactions (`line 2431`).
  - Amount verification rejects discrepancies, marks `FAILED`, and blocks subscription activation (`line 2437`).
  - Durable subscription activation runs before settling payment `SUCCESS`, with no demo-learner fallback (`lines 2458-2480`).
- **Outstanding Payment Security Concerns (Defense-in-Depth)**:
  1. `GET /api/payments/status/:checkoutRequestId` (`server/apiRouter.ts:2520`) lacks caller authentication/ownership verification; anyone holding a `checkoutRequestId` can poll status, receipt number, and subscription state.
  2. Non-production environments skip callback token verification if `MPESA_CALLBACK_SECRET` is unset (`line 2403`); ensure `MPESA_CALLBACK_SECRET` is explicitly set in staging.
  3. No Safaricom source-IP allowlist (relies on `?token=` secret over HTTPS; ensure proxy/CDN logs strip query tokens).
  4. Callback does not cross-check `parsed.phoneNumber` against `tx.phoneNumber` (acceptable for third-party payers, documented for awareness).

---

## 4. Admin Authorization & Live PostgreSQL 17.11 Security Proofs

All live transactional proofs executed on `jifuno-staging` (`hmbpethyexejjvvizqpo`) inside `BEGIN ... ROLLBACK` (0 persistent rows created):

| # | Live PostgreSQL 17.11 Test | Observed Result | Verdict |
|---:|---|---|---|
| 1 | `admin_roles` accepts `content_admin` & `read_only_admin` | Inserted cleanly | **PASS** |
| 2 | `admin_roles` rejects invalid role `'hacker_admin'` | `SQLSTATE 23514` | **PASS** |
| 3 | `anon` `SELECT` on `payment_transactions` | `SQLSTATE 42501` | **PASS** |
| 4 | `authenticated` (`user_a`) `SELECT` on `payment_transactions` | `1/2` rows (own row only) | **PASS** |
| 5 | `authenticated` `INSERT` / `UPDATE` / `DELETE` on `payment_transactions` | `SQLSTATE 42501` (all 3) | **PASS** |
| 6 | `finance`, `support`, `super_admin` `SELECT` on `payment_transactions` | `1/1` row each | **PASS** |
| 7 | `content_admin` & `read_only_admin` `SELECT` on `payment_transactions` | `0` rows each | **PASS** |
| 8 | `finance` `UPDATE` on `payment_transactions` (status tamper) | `SQLSTATE 42501` | **PASS** |
| 9 | `read_only_admin` `INSERT` into `content_review_items` | `SQLSTATE 42501` | **PASS** |
| 10 | `content_admin` direct `INSERT` into `content_review_items` | `SQLSTATE 42501` (intentional: `INSERT` restricted to `super_admin`/`service_role`; `content_admin` updates via `is_content_reviewer_admin()`) | **PASS** |
| 11 | `content_admin` role escalation (`INSERT` / `UPDATE` `admin_roles` → `super_admin`) | `42501` / `UPDATED_0` (only `super_admin` can mutate `admin_roles`) | **PASS** |
| 12 | Immutability triggers on `content_review_audit_logs` & `content_generation_cost_ledger` | `SQLSTATE 42501` on `DELETE` | **PASS** |
| 13 | Duplicate active generation job on same `scope_dedup_key` | `SQLSTATE 23505` (`uq_active_generation_job_scope`) | **PASS** |

---

## 5. Node REST Round-Trip Results (`https://hmbpethyexejjvvizqpo.supabase.co`)

### A. Live Node HTTPS REST Anon Connectivity & RLS Denial (**5/5 PASS**)
Executed from Node against `https://hmbpethyexejjvvizqpo.supabase.co` using the staging publishable anon key (no secret logged):
1. `PASS 1`: Anon HTTPS REST `SELECT` on `payment_transactions` denied (`code=42501`).
2. `PASS 2`: Anon HTTPS REST `SELECT` on `content_review_items` returned `0` rows under RLS.
3. `PASS 3`: Anon HTTPS REST `SELECT` on `content_generation_jobs` returned `0` rows under RLS.
4. `PASS 4`: Anon HTTPS REST `INSERT` on `payment_transactions` denied (`code=42501`).
5. `PASS 5`: Anon HTTPS REST `INSERT` on `content_review_items` denied (`code=42501`).

### B. Full Service-Role REST Round-Trip (`npm run test:staging-roundtrip`) — **BLOCKED**
- **File**: `test/staging-postgres-roundtrip.test.ts` (exercises `PostgresContentReviewRepository` & `PostgresGenerationOrchestratorRepository` reads, writes, duplicate `409`, atomic worker lock, idempotent checkpoint, and synthetic cleanup).
- **Status**: **BLOCKED (Exit Code 2)** — `STAGING_SUPABASE_SERVICE_ROLE_KEY` is not present locally or exposed via MCP. Never marked passed without execution evidence.

---

## 6. Complete Regression, TypeScript & Build Results

| Command | Exit Code | Result |
|---|---:|---|
| `npm run test:task1` | `0` | **7/7 PASS** |
| `npm run test:mpesa-durable` | `0` | **4/4 PASS** |
| `npm run test:phase-g-staging` | `0` | **5/5 PASS** |
| `npm run test:phase-f-audit` | `0` | **5/5 PASS** |
| `npm run test:learner-delivery` | `0` | **5/5 PASS** |
| `npm run test:orchestrator` | `0` | **13/13 PASS** |
| `npm run test:content-review` | `0` | **11/11 PASS** |
| `npm run test:curriculum-inventory` | `0` | **5/5 PASS** |
| `npm run lint` (`tsc --noEmit`) | `0` | **0 errors** |
| `npm run build` (Legal audit + 8,746 question audit + Vite production build) | `0` | **PASS (`dist/` built in 1m 47s)** |

---

## 7. Database Security Advisors (`supabase.get_advisors(security)`)

- **`rls_disabled_in_public`**: **0** (resolved by `20261126000005`).
- **Pre-existing Baseline Notices (from `2026-11-05` staging baseline, not introduced in Phase G2)**:
  - `4` `security_definer_view` (`view_daily_active_learners`, `view_open_problem_reports`, `view_question_failure_rates`, `view_lesson_completion_rates`).
  - `20` `function_search_path_mutable` (including `enforce_content_review_governance` and `block_immutable_governance_mutation` — recommend pinning `SET search_path = public, pg_temp` in a follow-up hardening migration).
  - `1` `materialized_view_in_api` (`mv_question_failure_rates`).
  - `16` `SECURITY DEFINER` RPC functions executable by `anon`/`authenticated` (review and revoke `EXECUTE` from `anon` where not required).

---

## 8. GitHub PR #95 CI Status

- **Passing**: `secrets` (Gitleaks), `deps`, `semgrep`, `Python Compile-Check & Curriculum Unit Tests`, `Vercel – jifuno`, `Vercel – jarvis-ai-assistant`.
- **Pre-existing / External Failures (not introduced by Phase G2)**:
  - `audit-and-test`: Failed on pre-existing `tests/curriculum/test_validate_grades_3_6.py` importing `DEFAULT_SNAPSHOT` instead of `DEFAULT_INPUT` from `scripts/curriculum/validate_grades_3_6.py`.
  - `Workers Builds: jifuno`: External Cloudflare Workers build failure.

---

## 9. Rollback Procedures

- All Phase G / G2 migrations have paired rollback scripts in `supabase/migrations/rollbacks/` (`20261126000001` through `20261126000005`).
- `supabase/migrations/rollbacks/20261126000005_payment_transactions_rls_and_admin_roles_rollback.sql` is for **disposable staging snapshots only** — never disable RLS on `payment_transactions` in production.

---

## 10. Remaining Risks & Production Deployment Recommendation

- **Recommendation**: **HOLD PRODUCTION DEPLOYMENT** until the single remaining staging blocker is cleared:
  1. Populate gitignored `.env.staging.local` with `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_SUPABASE_SERVICE_ROLE_KEY` for `hmbpethyexejjvvizqpo`, and run `npm run test:staging-roundtrip`.
  2. Before production launch, also address the defense-in-depth findings: add caller ownership auth to `GET /api/payments/status/:checkoutRequestId`, pin `search_path` on `enforce_content_review_governance` / `block_immutable_governance_mutation`, and fix the pre-existing `DEFAULT_SNAPSHOT` import in `tests/curriculum/test_validate_grades_3_6.py` so `audit-and-test` turns green on `main`.
  3. After staging validation is complete, explicitly authorize whether to pause `jifuno-staging` and reactivate `daypilot` (`vqpdyrihgnfkfgpotaes`).
