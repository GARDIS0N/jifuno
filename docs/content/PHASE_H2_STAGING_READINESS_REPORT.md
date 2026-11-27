# Jifuno Phase H.2 — Staging Operational Readiness Report

> **Staging Project (Target Only)**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`)  
> **Production Project (`gvddvgscydjzpqffwxrn`)**: **COMPLETELY OUT OF SCOPE — UNTOUCHED**  
> **Branch**: `feat/phase-h1-grade-7-maths-pilot`  
> **Status**: **STAGING SCHEMA & INGESTION PIPELINE READY · AWAITING LOCAL `.env.staging.local` & AUTHORIZED ADMIN PROVISIONING**

---

## 1. Staging Configuration & Credential Audit (Zero Secrets Displayed)

| Item | Verified Status |
|---|---|
| **Staging Supabase URL** | `https://hmbpethyexejjvvizqpo.supabase.co` (verified via Supabase MCP `get_project_url`; `!= gvddvgscydjzpqffwxrn`) |
| **Staging Anon / Publishable Key** | Available via Supabase MCP (`get_publishable_keys` for `hmbpethyexejjvvizqpo`); not yet placed in `.env.staging.local` |
| **Staging Service-Role Key** | **MISSING LOCALLY** (`.env.staging.local` does not exist; `STAGING_SUPABASE_SERVICE_ROLE_KEY` env var is unset; MCP intentionally does not expose `service_role` keys) |
| **`.gitignore` Protection** | **VERIFIED** — `git check-ignore -v .env.staging.local` matched `.gitignore:7:.env*` |
| **Pre-Existing 7 Pricing Files** | **PRESERVED UNTOUCHED** in local working tree |

### Secure Local Setup Instructions (No Production Credentials)
Create `C:\Users\Aranza\.gemini\antigravity\scratch\jifuno\.env.staging.local` (gitignored) using values copied **only** from the **`jifuno-staging`** (`hmbpethyexejjvvizqpo`) Supabase Dashboard (*Project Settings → API*):
```env
STAGING_SUPABASE_URL=https://hmbpethyexejjvvizqpo.supabase.co
STAGING_SUPABASE_ANON_KEY=<jifuno-staging-anon-key>
STAGING_SUPABASE_SERVICE_ROLE_KEY=<jifuno-staging-service-role-key>
```
Never paste secret values into chat, source files, logs, or commits.

---

## 2. Live Staging Database Schema, RLS & Trigger Audit (`hmbpethyexejjvvizqpo`, Read-Only)

All 6 governance/security migrations (`000001`–`000006`) are already applied on `jifuno-staging`. **No additional staging migrations are required.**

| Table (`public.*`) | RLS Enabled | Policy Count | Active Triggers | Readiness |
|---|:---:|---:|---:|---|
| `admin_roles` | `true` | 4 | 0 | **READY** (`PRIMARY KEY (user_id)`, FK → `auth.users(id)`, `admin_roles_role_check` supports all 7 roles, `can_publish_content` column present) |
| `content_review_items` | `true` | 3 | 1 | **READY** (`enforce_content_review_governance()` pinned to `public, pg_temp`) |
| `content_review_versions` | `true` | 2 | 1 | **READY** (`block_immutable_governance_mutation()` pinned to `public, pg_temp`) |
| `content_review_audit_logs` | `true` | 2 | 1 | **READY** (immutable append-only audit trail; `DELETE`/`UPDATE` raises `42501`) |
| `curriculum_inventory_records` | `true` | 2 | 0 | **READY** (`chk_kicd_verified_requires_official_source`) |
| `curriculum_acquisition_queue` | `true` | 2 | 0 | **READY** |
| `content_generation_jobs` | `true` | 2 | 0 | **READY** (`uq_active_generation_job_scope`) |
| `content_generation_checkpoints` | `true` | 2 | 0 | **READY** (`UNIQUE (idempotency_key)`) |
| `content_generation_cost_ledger` | `true` | 2 | 1 | **READY** (immutable trigger) |
| `content_generation_events` | `true` | 2 | 1 | **READY** (immutable trigger) |
| `payment_transactions` | `true` | 2 | 0 | **READY** (`anon` 0 grants; `authenticated` own-row / finance-support-super_admin `SELECT` only) |

### Role Escalation & Ordinary Registration Protection
- `public.admin_roles` RLS policies (`admin_roles_insert`, `admin_roles_update`, `admin_roles_delete`) require `has_admin_role(ARRAY['super_admin'])`.
- Ordinary user registration (`auth.users` signup) **cannot** insert or update rows in `public.admin_roles`, cannot grant itself `content_admin` or `super_admin`, and cannot set `can_publish_content = true` (live-verified `SQLSTATE 42501` in Phase G2).

---

## 3. Secure Staging Administrator Provisioning Procedure (Not Executed Yet)

> **STOPPED BEFORE ACCOUNT CREATION**: Per Phase H.2 rules, zero accounts have been created and zero email addresses or passwords have been invented.

Once you authorize provisioning and create two separate users in **`jifuno-staging`** (`hmbpethyexejjvvizqpo`) via *Supabase Dashboard → Authentication → Users* (using your own staging email addresses and strong passwords), grant their exact least-privilege roles via a single server-side SQL execution on `hmbpethyexejjvvizqpo`:

```sql
-- Run ONLY on jifuno-staging (hmbpethyexejjvvizqpo) after creating both Auth users in Dashboard.
-- Replace <REVIEWER_AUTH_USER_UUID> and <PUBLISHER_AUTH_USER_UUID> with their actual auth.users.id UUIDs.

-- 1. Content Reviewer: may review & approve drafts, CANNOT publish (can_publish_content = false)
INSERT INTO public.admin_roles (user_id, role, can_publish_content)
VALUES ('<REVIEWER_AUTH_USER_UUID>'::uuid, 'content_admin', false)
ON CONFLICT (user_id) DO UPDATE
  SET role = EXCLUDED.role, can_publish_content = EXCLUDED.can_publish_content;

-- 2. Super Admin Publisher: authorized to publish approved lessons (can_publish_content = true)
INSERT INTO public.admin_roles (user_id, role, can_publish_content)
VALUES ('<PUBLISHER_AUTH_USER_UUID>'::uuid, 'super_admin', true)
ON CONFLICT (user_id) DO UPDATE
  SET role = EXCLUDED.role, can_publish_content = EXCLUDED.can_publish_content;
```

---

## 4. Repeatable Staging Ingestion & Rollback Plan (18 Audited Grade 7 Math Lessons)

### Repeatable Idempotent Script
- **Script**: `scripts/curriculum/stage_grade7_math_drafts.ts`
- **Inputs**: `docs/content/pilots/grade-7-math-all-substrands-drafts.json` (18 lessons, 54 questions) + `docs/content/grade7-math-quality-audit.json` (verifies `PASS_WITH_CORRECTIONS` before staging).
- **Guarantees**:
  - Aborts with exit code `3` if target URL contains `gvddvgscydjzpqffwxrn` or does not match `hmbpethyexejjvvizqpo`.
  - Preserves all 18 lesson IDs (`pilot-g7-math-1-1-lesson-01` .. `pilot-g7-math-5-1-lesson-01`), all 54 question IDs, KICD mappings, and `BROWSER_READER` provenance (`sha256: null`, `commercialReuseStatus: "UNCONFIRMED"`).
  - Upserts idempotently via `PostgresContentReviewRepository.upsertItem()` (`onConflict: 'id'`, zero duplicates on rerun).
  - Keeps every lesson strictly `PENDING_ADMIN_REVIEW` (`reviewer_id = null`, `published_version = null`).
  - Post-ingest check via `PostgresLearnerPublishedRepository.listPublishedItems('LESSON', 'grade-7')` asserts **`0`** staged pending items are visible to learners.
- **Commands**:
  - Dry-run (verified locally): `npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --dry-run`
  - Live staging execution (once `.env.staging.local` is configured): `npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --execute`

### Staging Content Rollback Plan (Before Publication)
If staged pending drafts need to be removed from `jifuno-staging` prior to publication (never affecting immutable audit logs):
```sql
-- Staging-only rollback for unpublished Grade 7 Math pilot drafts
DELETE FROM public.content_review_items
WHERE id LIKE 'pilot-g7-math-%' AND status IN ('DRAFT', 'PENDING_ADMIN_REVIEW');
```
*(Once published, use the governed `UNPUBLISH` / `ROLLBACK` admin API so full audit history is preserved.)*

---

## 5. Automated Verification (Local vs Live Staging — Strictly Separated)

### A. Local Automated Verification (**ALL PASS**)
- `npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --dry-run`: **PASS** (18/18 lessons validated, all `PENDING_ADMIN_REVIEW`, 0 duplicates)
- `npx tsx test/phase-h1-4-quality-audit.test.ts`: **3/3 PASS**
- `npx tsx test/phase-h1-3-grade7-math-complete.test.ts`: **4/4 PASS**
- `npm run test:content-review`: **11/11 PASS**
- `npm run test:learner-delivery`: **5/5 PASS**
- `npm run test:phase-g-staging`: **5/5 PASS**
- `npm run lint` (`tsc --noEmit`): **0 errors**

### B. Live Staging Verification (`jifuno-staging`: `hmbpethyexejjvvizqpo`)
- Read-only schema, RLS, constraint & trigger verification: **PASS** (`11/11` tables RLS enabled, `5/5` triggers active, `admin_roles_role_check` & escalation RLS verified).
- `npm run test:staging-roundtrip`: **BLOCKED** (missing local `.env.staging.local` / `STAGING_SUPABASE_SERVICE_ROLE_KEY`).
- Live staging ingestion (`--execute`) & UI review: **BLOCKED** (awaiting `.env.staging.local` and authorized admin provisioning).

---

## 6. Exact List of Unresolved Blockers

1. **Missing Local `.env.staging.local` (`STAGING_SUPABASE_SERVICE_ROLE_KEY`)** — blocks `npm run test:staging-roundtrip` and live staging ingestion (`--execute`).
2. **Zero Provisioned Admin Accounts in `jifuno-staging` (`public.admin_roles` = `0` rows)** — requires your authorization and staging Auth user UUIDs for `content_admin` (reviewer) and `super_admin` (publisher).
3. **Commercial Reuse Permission** — remains `UNCONFIRMED` (mitigated by scope-only metadata + 100% original Jifuno lessons).

---

## 7. Recommended Formal Administrator Review Procedure

1. Populate gitignored `.env.staging.local` for `hmbpethyexejjvvizqpo` and run `npm run test:staging-roundtrip` (confirm **6/6 PASS**).
2. Provision the two staging accounts (`content_admin` with `can_publish_content=false`; `super_admin` with `can_publish_content=true`).
3. Run `npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --execute` (confirm `18/18` staged as `PENDING_ADMIN_REVIEW`, `0` visible to learners).
4. Sign in as **`content_admin`** in staging Admin Dashboard → inspect each lesson & its 3 questions → verify `content_admin` can `APPROVE` (status → `APPROVED`, still `0` visible to learners) and confirm publish button/API returns `403`.
5. Sign in as **`super_admin`** → publish approved lessons one-by-one (or via confirmed bulk publish) → verify immutable `content_review_audit_logs` entries → verify `GET /api/learner/published/*` delivers only the published lessons.
