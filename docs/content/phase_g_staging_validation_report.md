# Jifuno Phase G / G2 / G2.1 — Live Staging Security Remediation & Validation Report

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
| 5 | `governance_function_hardening_00006` | `20261126000006_governance_function_hardening.sql` | **APPLIED** |

---

## 3. Payment Security Hardening & Live RLS Evidence (Phase G2 + G2.1)

### A. Database Controls (`public.payment_transactions`, `20261126000005`)
- **Grants**: `REVOKE ALL` from `anon` (`0` grants); `REVOKE INSERT, UPDATE, DELETE, TRUNCATE` from `authenticated`; `GRANT SELECT` to `authenticated`.
- **RLS Enabled**: `relrowsecurity = true` (Supabase Security Advisor `rls_disabled_in_public` count = **0**).
- **Policies**: `payment_transactions_select_own` (`user_id = auth.uid()`) & `payment_transactions_select_admin` (`has_admin_role(ARRAY['super_admin', 'finance', 'support'])`). Zero mutation policies for `anon` or `authenticated`.

### B. `GET /api/payments/status/:checkoutRequestId` Hardening (Phase G2.1, `server/apiRouter.ts`)
- **Mandatory Server-Verified Authentication**: Requires `req.user` (`401` if unauthenticated); ignores client-supplied `x-user-id` and `?userId=` query parameters.
- **Strict Ownership & Anti-Enumeration**: Allows only `tx.userId === user.id` or `user.role === 'ADMIN'`; returns identical `404 { error: 'Transaction not found' }` for both nonexistent IDs and cross-user attempts.
- **Minimum Data Exposure**: Returns only `status`, `checkoutRequestId`, `amountKes`, `mpesaReceiptNumber`, `failureReason`, and minimal `subscription` (`id`, `planId`, `status`, `expiryDate`, `studentIds`); never exposes `phoneNumber`, `rawCallback`, `userId`, or `merchantRequestId`. Sets `Cache-Control: no-store`.
- **Rate Limiting**: Protected by `paymentStatusRateLimiter` (`30 req/min` per user/IP in `server/rateLimiter.ts`, returning `429` + `Retry-After` on enumeration bursts while preserving legitimate 2–3s STK Push polling).

### C. M-Pesa Callback Hardening (Phase G2.1, `server/apiRouter.ts` & `server/darajaService.ts`)
- **Staging & Production Fail-Closed**: Missing `MPESA_CALLBACK_SECRET` fails closed (`403`) in production, staging (`NODE_ENV=staging` / `MPESA_ENV=staging` / `VERCEL_ENV=preview`), and when `REQUIRE_MPESA_CALLBACK_SECRET=true`.
- **Token Verification & Secret Redaction**: Supports `x-mpesa-callback-token` header or `?token=` query param using `crypto.timingSafeEqual`; scrubs `?token=...` from error logs.
- **MerchantRequestID & Strict Amount Verification**: `DarajaService.parseCallback()` now extracts `merchantRequestId`; callback rejects mismatched `MerchantRequestID` (`403`) and rejects `ResultCode=0` callbacks with missing or mismatched `Amount` (marks `FAILED` without activating subscription).
- **Concurrent & Durable Idempotency**: In-flight `checkoutRequestId` lock (`inFlightMpesaCallbacks`) prevents simultaneous millisecond-race double credits, combined with durable `SUCCESS`/`FAILED` settlement checks.
- **Phone Number Consistency**: Compares normalized numeric callback phone against `tx.phoneNumber` and emits a masked-last-4 `WARN` alert on mismatch without logging raw PII.
- **Note on IP Allowlisting**: No Safaricom source-IP allowlist is implemented; authenticity relies on HTTPS + constant-time callback secret token.

---

## 4. Postgres Function Security Hardening (`20261126000006`)

Applied live to `jifuno-staging` (`hmbpethyexejjvvizqpo`) and verified via `pg_proc` + `supabase.get_advisors(security)`:
- **Phase G Trigger Functions**: Pinned `SET search_path = public, pg_temp` and revoked direct `PUBLIC`/`anon`/`authenticated` `EXECUTE` on `public.enforce_content_review_governance()` and `public.block_immutable_governance_mutation()`.
- **Phase G `SECURITY DEFINER` Admin Helpers**: Tightened `SET search_path = public, pg_temp` on `has_admin_role(text[])`, `is_any_governance_admin()`, `is_content_reviewer_admin()`, and `can_publish_admin_content()` (preserving `EXECUTE` required for RLS evaluation).
- **Advisor Delta**: `function_search_path_mutable` warnings dropped from **`20` → `18`** (both Phase G governance trigger functions cleared; the remaining 18 are pre-existing `2026-11-05` legacy baseline functions intentionally left untouched pending dependency review).

---

## 5. Admin Authorization & Live PostgreSQL 17.11 Security Proofs

All 13 live transactional proofs executed on `jifuno-staging` (`hmbpethyexejjvvizqpo`) inside `BEGIN ... ROLLBACK` (0 persistent rows):
- `payment_transactions`: `anon` blocked (`42501`), `authenticated` own-row only (`1/2`) and mutations blocked (`42501`), `finance`/`support`/`super_admin` `SELECT` allowed (`1/1`), `finance` `UPDATE` blocked (`42501`), `content_admin` & `read_only_admin` `SELECT` denied (`0` rows).
- `admin_roles`: `content_admin` & `read_only_admin` accepted, `'hacker_admin'` rejected (`23514`), `content_admin` role escalation (`INSERT`/`UPDATE`) blocked (`42501` / `UPDATED_0`).
- `content_review_items`, `content_review_audit_logs`, `content_generation_cost_ledger`, `content_generation_jobs`: `read_only_admin` write blocked (`42501`), `content_admin` direct `INSERT` blocked (`42501` — restricted to `super_admin`/`service_role`), audit & cost ledger `DELETE` blocked (`42501`), duplicate active job blocked (`23505`).

---

## 6. Node REST Round-Trip Results (`https://hmbpethyexejjvvizqpo.supabase.co`)

- **Live Node HTTPS REST Anon Connectivity & RLS Denial**: **5/5 PASS** (anon reads/writes on `payment_transactions` & `content_review_items` denied `42501` / `0` rows; `content_generation_jobs` `0` rows).
- **Full Service-Role REST Round-Trip (`npm run test:staging-roundtrip`)**: **BLOCKED (Exit Code 2)** — `STAGING_SUPABASE_SERVICE_ROLE_KEY` is not present locally or exposed via MCP.

---

## 7. Complete Regression, Security, TypeScript, Build & Curriculum CI Results

| Command | Status | Evidence |
|---|---|---|
| `npm run test:payment-security` | **PASS** | **11/11 PASS** (unauth 401, cross-user & invalid ID identical 404, owner minimal fields 200, admin 200, 429 rate limit, staging fail-closed 403, invalid token 403, MerchantRequestID mismatch 403, missing amount FAILED, valid settle + idempotent replay) |
| `npm run test:task1` | **PASS** | **7/7 PASS** |
| `npm run test:mpesa-durable` | **PASS** | **4/4 PASS** |
| `npm run test:phase-g-staging` | **PASS** | **5/5 PASS** |
| `npm run test:phase-f-audit` | **PASS** | **5/5 PASS** |
| `npm run test:learner-delivery` | **PASS** | **5/5 PASS** |
| `npm run test:orchestrator` | **PASS** | **13/13 PASS** |
| `npm run test:content-review` | **PASS** | **11/11 PASS** |
| `npm run test:curriculum-inventory` | **PASS** | **5/5 PASS** |
| `npx tsx test/curriculum-python-runner.test.ts` | **PASS** | **7/7 Python unittest OK** (fixed `DEFAULT_SNAPSHOT` API mismatch in `scripts/curriculum/validate_grades_3_6.py`) |
| `npm run lint` (`tsc --noEmit`) | **PASS** | **0 errors** |
| `npm run build` | **PASS** | Legal audit + 8,746-question integrity audit + Vite production build (`dist/`) |
| `npm run test:staging-roundtrip` | **BLOCKED** | Exit Code 2 — missing local `STAGING_SUPABASE_SERVICE_ROLE_KEY` |

---

## 8. CI Remediation & External CI Assessment (PR #95)

- **`audit-and-test` (FIXED)**: Restored `scripts/curriculum/validate_grades_3_6.py` to its intended tested API (`DEFAULT_SNAPSHOT`, `validate_snapshot`, `--snapshot`, `--report`) matching `docs/curriculum/snapshots/grades-3-6-live-snapshot.json` and `tests/curriculum/test_validate_grades_3_6.py`. Verified locally: **7/7 Python curriculum tests PASS**.
- **`Workers Builds: jifuno` (EXTERNAL INFRASTRUCTURE)**: Repository has **no** `wrangler.toml` or `wrangler.jsonc`; Jifuno is a Node/Express + Vite app deployed on Vercel (`Vercel – jifuno` = **SUCCESS**). `Workers Builds: jifuno` is an external Cloudflare Workers dashboard integration linked to the GitHub repo and is not caused by Phase G2 code.

---

## 9. Rollback Procedures & Production Deployment Recommendation

- **Rollbacks**: Paired rollback scripts exist for every migration `20261126000001` through `20261126000006` under `supabase/migrations/rollbacks/` (for disposable staging snapshots only).
- **Production Readiness**: **HOLD PRODUCTION DEPLOYMENT** until the sole remaining blocker is cleared:
  1. Populate gitignored `.env.staging.local` with `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_SUPABASE_SERVICE_ROLE_KEY` for `hmbpethyexejjvvizqpo`, and run `npm run test:staging-roundtrip`.
  2. Verify PR #95 `audit-and-test` CI turns green after this push, then approve merge of PR #95.
  3. Confirm whether to pause `jifuno-staging` and reactivate `daypilot` (`vqpdyrihgnfkfgpotaes`) after staging validation completes.
