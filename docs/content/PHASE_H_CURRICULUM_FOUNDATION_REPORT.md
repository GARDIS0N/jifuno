# Jifuno Phase H — Curriculum Foundation & Grades 3–6 Reconciliation Report

> **Branch**: `feat/phase-h-curriculum-foundation`  
> **Staging Environment**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, PostgreSQL `17.11`). Production (`gvddvgscydjzpqffwxrn`) untouched.  
> **Integrity Principle**: Zero fabricated KICD curriculum outcomes, sources, or page citations.

---

## 1. Phase G2.1 Blocker Resolution (Task 1)

1. **Duplicate Python Validator Test Resolved**:
   - `test/curriculum/test_validate_grades_3_6.py` now delegates directly to the canonical `tests/curriculum/test_validate_grades_3_6.py` (`TestValidateGrades36`), and `.github/workflows/curriculum-pipeline-ci.yml` runs both `tests/curriculum` and `test/curriculum`.
   - **Verified Locally**:
     - `python -m unittest discover -s tests/curriculum -p "test_*.py" -v`: **7/7 OK**
     - `python -m unittest discover -s test/curriculum -p "test_*.py" -v`: **6/6 OK**
2. **Staging Service-Role REST Integration Dependency**:
   - Local `.env.staging.local` is still missing `STAGING_SUPABASE_SERVICE_ROLE_KEY` (and Supabase MCP intentionally does not expose `service_role` keys). `npm run test:staging-roundtrip` remains honestly **BLOCKED (Exit Code 2)** until the user places the staging service-role key in gitignored `.env.staging.local`.
3. **Cloudflare Workers External CI Failure (`Workers Builds: jifuno`)**:
   - Confirmed no `wrangler.toml` or `wrangler.jsonc` exists in the repository. Jifuno deploys on Vercel (`Vercel – jifuno` = **SUCCESS**). Disconnecting or fixing the external Cloudflare dashboard webhook is an account-level admin action outside the repo.

---

## 2. Grades 1–9 KICD Curriculum Repository Foundation (Task 2)

Every grade folder `docs/curriculum/kicd/grade-1/` through `docs/curriculum/kicd/grade-9/` now has a uniform, traceable `document-registry.json`, `coverage-matrix.md`, `inbox/`, and `source-pdfs/` structure, and `scripts/kicd/intake_local_pdfs.py` supports all 9 grades (`DEFAULT_GRADES = [1..9]`).

| Grade | Stage | Registry Status | Local Official KICD PDFs | Verification Status | Acquisition Blocker |
|---|---|---|---:|---|---|
| **Grade 1** | Lower Primary | `grade-1/document-registry.json` (`24` docs: 9 Reg + 15 SNE) | **0** | `UNVERIFIED` | KICD Google Drive view-only (`BLOCKED_BY_OWNER`) |
| **Grade 2** | Lower Primary | `grade-2/document-registry.json` (`23` docs: 9 Reg + 14 SNE) | **0** | `UNVERIFIED` | KICD Google Drive view-only (`BLOCKED_BY_OWNER`) |
| **Grade 3** | Lower Primary | `grade-3/document-registry.json` (`8` legacy LAs registered) | **0** | `BACKFILLED_UNVERIFIED_CITATION` | Pending official KICD PDF acquisition |
| **Grade 4** | Upper Primary | `grade-4/document-registry.json` (`10` legacy LAs registered) | **0** | `BACKFILLED_UNVERIFIED_CITATION` | Pending official KICD PDF acquisition |
| **Grade 5** | Upper Primary | `grade-5/document-registry.json` (`10` legacy LAs registered) | **0** | `BACKFILLED_UNVERIFIED_CITATION` | Pending official KICD PDF acquisition |
| **Grade 6** | Upper Primary | `grade-6/document-registry.json` (`10` legacy LAs registered) | **0** | `BACKFILLED_UNVERIFIED_CITATION` | Pending official KICD PDF acquisition + **0 outcomes mapped** |
| **Grade 7** | Junior School | `grade-7/document-registry.json` (`41` docs: 16 Reg + 25 SNE) | **0** | `UNVERIFIED` | KICD Google Drive view-only (`BLOCKED_BY_OWNER`) |
| **Grade 8** | Junior School | `grade-8/document-registry.json` (`42` docs: 16 Reg + 26 SNE) | **0** | `UNVERIFIED` | KICD Google Drive view-only (`BLOCKED_BY_OWNER`) |
| **Grade 9** | Junior School | `grade-9/document-registry.json` (`42` docs: 15 Reg + 27 SNE; **CRE missing**) | **0** | `UNVERIFIED` | KICD Google Drive view-only + missing Regular CRE |

---

## 3. Grades 3–6 Curriculum Reconciliation Report (Task 3)

Audit of `data/cbe_database.json` and `docs/curriculum/snapshots/grades-3-6-live-snapshot.json` (`validate_grades_3_6.py`):

| Category | Exact Count / Scope | Disposition |
|---|---|---|
| **Existing Legacy Content (`LEGACY_GRADES_3_6_GRANDFATHERED`)** | **714** lessons (`124` G3, `182` G4, `204` G5, `204` G6) & **8,741** grade-mapped questions (`1,488` G3, `2,357` G4, `2,448` G5, `2,448` G6) | **Preserved** (zero breaking changes to existing learner experience) |
| **Verified KICD Curriculum Content** | **0** outcomes with real KICD PDF page citations | Requires authorized KICD PDFs dropped into `grade-{3..6}/inbox/` |
| **Unverified Curriculum Content** | **1,156** rows carrying placeholder backfill citation `"Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)"` (`456` structurally valid outcomes, `153` sub-strands, `59` strands) | Blocked from promotion (`0` promotable) until official KICD page citations are attached |
| **Missing Curriculum Mappings** | **Grade 6 has `0` mapped learning outcomes** across all 10 learning areas (39 strands, 102 sub-strands exist without outcome rows); **144** empty sub-strands; **4** empty strands; **12** CRE/IRE/HRE nodes missing `religious_stream` | Must be extracted from official Grade 6 KICD PDFs — never invented |
| **Content Requiring Revision** | **122** `MALFORMED_OUTCOME_DESCRIPTION` (ID-echoed descriptions), **63** sub-strands with all outcomes malformed, **9** `NAMING_CONVENTION_MISMATCH` (*Creative Activities* vs *Creative Arts and Sports*), **5** unmapped questions (`UNKNOWN` grade) | Queued for cleanup once official Grade 3–6 KICD PDFs are ingested |
