# Jifuno Phase H — Content Factory PostgreSQL Wiring & End-to-End Pilot Validation

> **Branch**: `feat/phase-h-curriculum-foundation`  
> **Staging Database**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, PostgreSQL `17.11`). Production (`gvddvgscydjzpqffwxrn`) untouched.

---

## 1. Content Factory PostgreSQL Connection & Fail-Closed Guard (Task 4)

### Implemented Code
- Created `server/governancePersistenceBridge.ts`:
  - `getGovernancePostgresRepositories()` enforces `assertProductionPostgresConfigured()` and instantiates `PostgresContentReviewRepository`, `PostgresGenerationOrchestratorRepository`, `PostgresCurriculumInventoryRepository`, and `PostgresLearnerPublishedRepository`.
  - `enforceGovernancePersistenceMode` middleware is mounted on **both** `createContentReviewRouter()` (`server/contentReviewRouter.ts`) and `createGenerationOrchestratorRouter()` (`server/generationOrchestratorRouter.ts`).
  - **Fail-Closed Production Guarantee**: In `NODE_ENV=production`, if `SUPABASE_URL` or server credentials are missing, governance endpoints return **`503 POSTGRES_REQUIRED_IN_PRODUCTION`** and **never** silently fall back to in-memory storage.
- Added automated verification test `test/phase-h-persistence-bridge.test.ts` (**3/3 PASS**).

---

## 2. Live 10-Stage End-to-End Pilot Proof on `jifuno-staging` (Task 5)

> **Honest Scope Disclosure**: Because **0 official KICD PDFs** are locally present yet, this pilot ran as a clearly tagged **`SYNTHETIC_STAGING_PILOT`** inside a rolled-back PostgreSQL 17.11 transaction on `jifuno-staging` (`hmbpethyexejjvvizqpo`, `0` leftover rows, zero fabricated KICD citations).

| Stage | Verification Step | Live PostgreSQL 17.11 Result |
|---:|---|---|
| 1 | Curriculum inventory record persisted (`curriculum_inventory_records`, `UNVERIFIED`) | **PASS** |
| 2 | Generation job persisted (`content_generation_jobs`, `dry_run=true`) | **PASS** |
| 3 | Idempotent checkpoint upsert + duplicate retry (`content_generation_checkpoints`) | **PASS** (`1` row) |
| 4 | Cost ledger (`0.00 USD`) & job event logged (`content_generation_cost_ledger`, `content_generation_events`) | **PASS** |
| 5 | Draft lesson & v1 version snapshot persisted (`content_review_items`, `content_review_versions`) | **PASS** |
| 6 | Unapproved `DRAFT` lesson blocked from learner `PUBLISHED`-only query | **PASS** (`0` visible rows) |
| 7 | `content_admin` reviews & approves (`DRAFT` → `APPROVED`) + audit log; still blocked from learners | **PASS** (`0` visible rows) |
| 8 | `content_admin` without `can_publish_content=true` blocked from publishing | **PASS** (`SQLSTATE 42501`) |
| 9 | Authorized publisher (`super_admin` + `can_publish_content=true`) publishes lesson + audit log | **PASS** (`status=PUBLISHED`) |
| 10 | Learner `PUBLISHED`-only query delivers published lesson (`1` row) & audit log blocks `DELETE` (`42501`) | **PASS** |

---

## 3. Automated Test Suite Results (Phase H)

| Suite | Result |
|---|---|
| `npx tsx test/phase-h-persistence-bridge.test.ts` | **3/3 PASS** |
| `npm run test:content-review` | **11/11 PASS** |
| `npm run test:orchestrator` | **13/13 PASS** |
| `npm run test:phase-g-staging` | **5/5 PASS** |
| `npm run test:learner-delivery` | **5/5 PASS** |
| `python -m unittest discover -s tests/curriculum -p "test_*.py" -v` | **7/7 OK** |
| `python -m unittest discover -s test/curriculum -p "test_*.py" -v` | **6/6 OK** |
| `npm run lint` (`tsc --noEmit`) | **0 errors** |
| `npm run test:staging-roundtrip` | **BLOCKED (Exit 2)** — missing local `STAGING_SUPABASE_SERVICE_ROLE_KEY` |
