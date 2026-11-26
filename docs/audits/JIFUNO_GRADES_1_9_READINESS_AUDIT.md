# Jifuno — Grades 1–9 Curriculum, Technical & Content Readiness Audit

> **Audit Mode**: Strictly READ-ONLY (zero production access, zero schema/code mutations, zero content generation/publishing).  
> **Branch / Commit Inspected**: `feat/phase-g2-staging-remediation` (`c6010f6`, PR #95).  
> **Staging Database Inspected (Read-Only)**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`).  
> **Production Database (`gvddvgscydjzpqffwxrn`)**: Strictly untouched.

---

## 1. Grades 1–9 Curriculum Coverage Matrix (Verified Evidence)

### Critical Distinctions Enforced
- **Curriculum inventory records** (`docs/curriculum/inventory/grades-1-9-inventory.json`) are **NOT** counted as generated lessons.
- **Legacy Grades 3–6 bundled content** (`data/cbe_database.json` + `src/data/curriculum/grades/grade3..6.ts`) is explicitly classified as **`LEGACY_GRADES_3_6_GRANDFATHERED`** — it is NOT yet migrated into the governed `content_review_items` pipeline, and its KICD source references are backfilled placeholders (`0` KICD-verified citations).
- **Governed Pipeline (`jifuno-staging` `content_review_items`)**: Currently holds **`0` generated drafts, `0` awaiting review, `0` approved, and `0` published** governed items.

| Grade | Stage | Learning Areas (Mapped / Discovered) | Official KICD Sources (Discovered / Local PDFs) | Strands Mapped | Sub-Strands Mapped | Learning Outcomes Mapped | Legacy Bundled Lessons (`cbe_database.json`) | Legacy Bundled Questions (`cbe_database.json`) | Governed Generated / Validated / In Review / Approved / Published | Missing Content & Sources |
|---|---|---|---:|---:|---:|---:|---:|---:|---|---|
| **Grade 1** | Lower Primary | 0 mapped (`12` areas in inventory; 9 Regular + 15 SNE discovered) | 24 discovered / **0 local PDFs** | 0 | 0 | 0 | 0 | 0 | **0 / 0 / 0 / 0 / 0** | All KICD PDFs, all strands/sub-strands/outcomes, all lessons & questions |
| **Grade 2** | Lower Primary | 0 mapped (`12` areas in inventory; 9 Regular + 14 SNE discovered) | 23 discovered / **0 local PDFs** | 0 | 0 | 0 | 0 | 0 | **0 / 0 / 0 / 0 / 0** | All KICD PDFs, all strands/sub-strands/outcomes, all lessons & questions |
| **Grade 3** | Lower Primary | **8 mapped**: Math Activities, English, Kiswahili, Environmental, Creative, CRE, IRE, HRE | Backfilled placeholder / **0 local PDFs** | **27** | **62** | **124** | **124** *(legacy)* | **1,488** *(legacy)* | **0 / 0 / 0 / 0 / 0** | Official KICD PDFs & page citations; migration into governed review/publish pipeline |
| **Grade 4** | Upper Primary | **10 mapped**: Math, Science & Tech, Kiswahili, English, Agriculture & Nutrition, Social Studies, Creative Activities, CRE, IRE, HRE | Backfilled placeholder / **0 local PDFs** | **37** | **94** | **268** | **182** *(legacy)* | **2,357** *(legacy)* | **0 / 0 / 0 / 0 / 0** | Official KICD PDFs & page citations; naming drift (*Creative Activities* vs *Creative Arts and Sports*); governed pipeline migration |
| **Grade 5** | Upper Primary | **10 mapped**: Math, English, Science & Tech, Agriculture & Nutrition, Social Studies, Creative Arts & Sports, CRE, IRE, HRE, Kiswahili | Backfilled placeholder / **0 local PDFs** | **39** | **102** | **186** | **204** *(legacy)* | **2,448** *(legacy)* | **0 / 0 / 0 / 0 / 0** | Official KICD PDFs & page citations; malformed/empty outcome nodes flagged by validator; governed pipeline migration |
| **Grade 6** | Upper Primary | **10 mapped**: Math, English, Kiswahili, Science & Tech, Agriculture & Nutrition, Social Studies, Creative Arts & Sports, CRE, IRE, HRE | Backfilled placeholder / **0 local PDFs** | **39** | **102** | **0** *(missing)* | **204** *(legacy)* | **2,448** *(legacy)* | **0 / 0 / 0 / 0 / 0** | **All Grade 6 learning outcomes missing (0)**; official KICD PDFs & page citations; governed pipeline migration |
| **Grade 7** | Junior School | 0 mapped (`23` areas in inventory; 16 Regular + 25 SNE discovered) | 41 discovered / **0 local PDFs** | 0 | 0 | 0 | 0 | 0 | **0 / 0 / 0 / 0 / 0** | All KICD PDFs, all strands/sub-strands/outcomes, all lessons & questions |
| **Grade 8** | Junior School | 0 mapped (`24` areas in inventory; 16 Regular + 26 SNE discovered) | 42 discovered / **0 local PDFs** | 0 | 0 | 0 | 0 | 0 | **0 / 0 / 0 / 0 / 0** | All KICD PDFs, all strands/sub-strands/outcomes, all lessons & questions |
| **Grade 9** | Junior School | 0 mapped (`43` areas in inventory; 15 Regular + 27 SNE discovered; **CRE missing** from KICD portal) | 42 discovered / **0 local PDFs** | 0 | 0 | 0 | 0 | 0 | **0 / 0 / 0 / 0 / 0** | All KICD PDFs (including missing Grade 9 CRE), all strands/sub-strands/outcomes, all lessons & questions |
| **TOTAL** | **Grades 1–9** | **38 legacy LAs (G3–6)** / **0 mapped (G1–2, G7–9)** | **172+ discovered / 0 local PDFs** | **142** *(G3–6)* | **360** *(G3–6)* | **578** *(G3–5; 0 in G6)* | **714** *(legacy G3–6)* | **8,746** *(8,741 G3–6 + 5 unmapped)* | **0 / 0 / 0 / 0 / 0** | **5 entire grades (1, 2, 7, 8, 9) have 0 mapped curriculum & 0 content; 0 official KICD PDFs ingested locally** |

### Additional Grades 3–6 Data-Quality Evidence (`docs/curriculum/snapshots/grades-3-6-live-snapshot.json`)
Running `scripts/curriculum/validate_grades_3_6.py` against the Grades 3–6 snapshot reports:
- **1,589 total issues** (`1,580` errors, `9` warnings): `1,156` `UNVERIFIED_SOURCE_REFERENCE`, `144` `EMPTY_SUB_STRAND_NO_OUTCOMES`, `122` `MALFORMED_OUTCOME_DESCRIPTION` (ID-echoed descriptions), `79` `STRAND_NO_USABLE_SUB_STRANDS`, `63` `SUB_STRAND_ALL_OUTCOMES_MALFORMED`, `12` `MISSING_RELIGIOUS_STREAM`, `9` `NAMING_CONVENTION_MISMATCH`, `4` `EMPTY_STRAND_NO_SUB_STRANDS`.
- **0 fully promotable outcomes** until official KICD page citations replace backfill placeholders.
- **5 orphaned questions** in `data/cbe_database.json` do not resolve to any grade (`UNKNOWN`).

---

## 2. Technical & Content Architecture Readiness (Task 6)

### A. Staging Database Schema (`jifuno-staging`, PostgreSQL `17.11`)
20 tables exist in `public`:
- **Governance & Content Factory (9 tables)**: `admin_roles`, `curriculum_inventory_records`, `curriculum_acquisition_queue`, `content_review_items`, `content_review_versions`, `content_review_audit_logs`, `content_generation_jobs`, `content_generation_checkpoints`, `content_generation_cost_ledger`, `content_generation_events`.
- **Learning & Billing (10 tables)**: `profiles`, `questions`, `attempts`, `lesson_progress`, `skill_mastery`, `review_queue`, `reports`, `weekly_learner_summaries`, `payment_transactions`, `maintenance_logs`.
- **Live Staging Row Counts**: **0 rows across all inspected governance, questions, payment, and admin_roles tables** (schema & RLS are verified, but staging has not been seeded with curriculum or test admin accounts).

### B. Content Generation, Review & Publishing Architecture
- **Implemented & Unit-Tested**:
  - `server/curriculumInventoryService.ts` (9-grade inventory & acquisition queue).
  - `server/generationOrchestratorService.ts` (zero-spend dry-run default, pause/resume, retries with backoff, API key scrubbing, budget caps, cost ledger, atomic worker locks, idempotent checkpoints).
  - `server/contentReviewService.ts` (DRAFT → IN_REVIEW → APPROVED → PUBLISHED → UNPUBLISHED → ROLLBACK, strict reviewer vs publisher separation, bulk confirmation).
  - `server/learnerPublishedContentService.ts` (strictly `PUBLISHED`-only delivery, strips internal admin fields, `no-store` cache + cache epoch invalidation).
  - `server/postgresGovernanceRepository.ts` (parameterized Supabase query builders, fail-closed `503` in production when Postgres is unconfigured, SQLSTATE preservation `42501/23505/23514`).
- **Critical Architectural Gaps for Grades 1–9 Scale**:
  1. **Dual-World Persistence Gap**: `ContentReviewService`, `GenerationOrchestratorService`, and `CurriculumFactoryDashboardService` still default to in-memory stores in `server/apiRouter.ts` unless explicitly wired to `Postgres*Repository` instances with a configured `SUPABASE_SERVICE_ROLE_KEY`.
  2. **Legacy vs Governed Content Split**: `LearningPathView.tsx` currently reads Grades 3–6 static bundles (`src/data/curriculum/grades/grade3..6.ts`) directly in the browser, with a fallback (`getCurriculumGrade(gradeId) || getCurriculumGrade('grade-4')!`) that **silently renders Grade 4 curriculum if Grade 1, 2, 7, 8, or 9 is selected** without a published content pack!
  3. **Zero Seeded Staging Data & Blocked REST Round-Trip**: `npm run test:staging-roundtrip` remains **BLOCKED** pending local `STAGING_SUPABASE_SERVICE_ROLE_KEY`.
  4. **Split-Brain Python Curriculum Tests**: Two competing test files exist for `scripts/curriculum/validate_grades_3_6.py`:
     - `tests/curriculum/test_validate_grades_3_6.py` (passes in `audit-and-test` CI; expects `DEFAULT_SNAPSHOT`, `validate_snapshot`).
     - `test/curriculum/test_validate_grades_3_6.py` (fails in `Curriculum Pipeline CI`; expects `DEFAULT_INPUT`, `validate_dataset`, `normalize_cbe_database`).
  5. **Legacy Database Security Advisor Backlog**: While Phase G2/G2.1 cleared `payment_transactions` RLS and both Phase G trigger `search_path` warnings, `jifuno-staging` still carries pre-existing `2026-11-05` baseline notices: `4` `security_definer_view`, `18` legacy `function_search_path_mutable`, `1` `materialized_view_in_api`, and `16` `SECURITY DEFINER` RPCs executable by `anon`/`authenticated`.
  6. **Unstaged Pricing/Billing Work-in-Progress**: Local working tree has pre-existing unstaged changes in `server/cbeDb.ts`, `server/postgresStore.ts`, `src/services/entitlementService.ts`, `src/types/subscription.ts`, and `20261125000001_jifuno_premium_pricing_and_family_billing.sql` not yet reconciled with PR #95.

### C. Security, Auth, Payments & Build Status
- **Auth & RLS**: 10/10 governance & payment tables have RLS enabled; 13/13 live PostgreSQL 17.11 role/escalation/immutability proofs passed; 5/5 live Node HTTPS anon REST denial checks passed.
- **Payments & M-Pesa (Phase G2.1)**: `GET /api/payments/status/:checkoutRequestId` now enforces server-verified auth, owner-or-ADMIN check, identical `404` anti-enumeration, minimal response payload, and `30 req/min` rate limiting. M-Pesa callback enforces fail-closed secret in staging & prod, `timingSafeEqual`, `MerchantRequestID` matching, strict `Amount` verification, in-flight lock, and durable idempotency.
- **Automated Tests & Build**: 66/66 Node security/governance/M-Pesa tests pass (`test:payment-security` 11/11 + 8 suites 55/55), `npm run lint` 0 errors, `npm run build` passes (legal audit + 8,746 question audit + Vite `dist/`).
- **PR #95 CI Status (`c6010f6`)**: `audit-and-test`, `secrets` (Gitleaks), `deps`, `semgrep`, `Vercel – jifuno` all **SUCCESS**. `Curriculum Pipeline CI` failed on the duplicate `test/curriculum/test_validate_grades_3_6.py` mismatch; `Workers Builds: jifuno` is an external Cloudflare dashboard hook (no `wrangler.toml` in repo).
