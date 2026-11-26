# Jifuno Phase H.1 — First Real KICD-Verified Lesson Pilot Report (Grade 7 Mathematics)

> **Pilot Status**: **STOPPED AT SOURCE VERIFICATION GATE (Honest Block)**  
> **Branch**: `feat/phase-h1-grade-7-maths-pilot`  
> **Target**: Grade 7 Mathematics (`grade-7` / `MATH`)  
> **Staging Environment**: `jifuno-staging` (`hmbpethyexejjvvizqpo`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`)  
> **Production Environment (`gvddvgscydjzpqffwxrn`)**: **UNTOUCHED** — zero queries, zero migrations, zero writes, zero credentials read.

---

## Milestone Status Matrix (Strictly Separated)

| Milestone | Status | Evidence |
|---|---|---|
| 1. **Source verified** | **BLOCKED (NOT MET)** | `docs/curriculum/kicd/grade-7/inbox/` and `source-pdfs/` contain **0 PDF files** (`.gitkeep` only). Official KICD Grade 7 Mathematics design (`googleDriveFileId: 12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK`) is `BLOCKED_BY_OWNER` (`copyRequiresWriterPermission`). |
| 2. **Mapping verified** | **NOT STARTED (BLOCKED)** | Halted at Source Verification Gate — zero strands, sub-strands, outcomes, or page citations fabricated. |
| 3. **Lesson generated** | **NOT STARTED (BLOCKED)** | Halted per Final Execution Rule — no lesson generated without an authenticated official KICD PDF. |
| 4. **Lesson validated** | **NOT STARTED (BLOCKED)** | Dependent on Milestone 3. |
| 5. **Lesson approved** | **NOT STARTED (BLOCKED)** | Dependent on Milestone 4 + staging `admin_roles` currently has **0** reviewer/publisher accounts. |
| 6. **Lesson published** | **NOT STARTED (BLOCKED)** | Dependent on Milestone 5. |
| 7. **Lesson available to learners** | **NOT STARTED (BLOCKED)** | Dependent on Milestone 6. |

---

## 1. Source Document Verification & Acquisition Report

- **Inspected Paths**:
  - `content/curriculum/grade-7/`: Does not exist (`False`).
  - Actual repository path: `docs/curriculum/kicd/grade-7/` (`True`).
    - `document-registry.json`: Exists — lists `41` discovered KICD Grade 7 designs (`16` Regular + `25` SNE), **all `41` in `BLOCKED_BY_OWNER`** status (`localFilesProvided: 0`, `downloaded: 0`, `extracted: 0`, `verified: 0`).
    - `coverage-matrix.md`: Confirms Regular Grade 7 `MATH` = `BLOCKED_BY_OWNER` (`Local File Provided: NO`, `Extracted: NO`, `Verified: NO`).
    - `inbox/` & `source-pdfs/`: Contain only `.gitkeep` (0 bytes).
- **Exact Missing Document Required to Unblock Pilot**:
  - **Document Title**: *KICD Grade 7 Mathematics Curriculum Design* (Regular track)
  - **Authoritative KICD Portal**: `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/`
  - **KICD Google Drive Reference ID**: `12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK`
  - **Required Placement**: Drop the authorized, readable official `.pdf` into `docs/curriculum/kicd/grade-7/inbox/` and run:
    ```powershell
    python scripts/kicd/intake_local_pdfs.py --grades 7 --json
    ```
- **Integrity Compliance**: Per safety rules, no search snippets, third-party summaries, AI-generated outcomes, or placeholder citations were substituted.

---

## 2. Exact Curriculum Mapping & Page Citations

- **Status**: **NONE (0 mapped)** — awaiting official Grade 7 Mathematics KICD PDF. Zero strands, sub-strands, learning outcomes, or page numbers were invented.

---

## 3. Lesson Specification

- **Status**: **NOT CREATED (BLOCKED AT SOURCE GATE)** — will be derived strictly from an authenticated Grade 7 Mathematics KICD learning outcome and exact PDF page reference once the PDF is ingested.

---

## 4. Generation & Validation Results

- **Status**: **NOT EXECUTED (BLOCKED AT SOURCE GATE)** — zero paid AI calls, zero generation jobs created, zero unverified drafts written to `jifuno-staging`.

---

## 5. Content Review, Approval & Publication Status

- **Staging Governance Roles (`jifuno-staging`, `hmbpethyexejjvvizqpo`)**: Read-only query confirmed:
  - `public.admin_roles`: **`0` rows** (no authorized `content_editor`, `content_admin`, or `super_admin` with `can_publish_content = true` account currently exists in staging).
  - `public.curriculum_inventory_records`: **`0` rows**
  - `public.content_review_items`: **`0` rows**
  - `public.content_generation_jobs`: **`0` rows**
- **Requirement**: Before executing the live approval/publication stages of the Grade 7 Math pilot, provision authorized staging admin accounts in `jifuno-staging` (`auth.users` + `public.admin_roles`) for a reviewer (`content_admin`, `can_publish_content = false`) and a publisher (`super_admin`, `can_publish_content = true`).

---

## 6. Staging Persistence Evidence

- **Local Credential Check (No Secrets Printed)**:
  - `.env.staging.local`: **MISSING (`False`)**
  - `STAGING_SUPABASE_URL`: **MISSING**
  - `STAGING_SUPABASE_ANON_KEY`: **MISSING**
  - `STAGING_SUPABASE_SERVICE_ROLE_KEY`: **MISSING**
- **`npm run test:staging-roundtrip` Status**: **BLOCKED** — not executed because `STAGING_SUPABASE_SERVICE_ROLE_KEY` is unavailable locally. End-to-end Node REST service-role persistence is **NOT** claimed as verified.

---

## 7. Legacy Question-Count Discrepancy Reconciliation (8,741 vs 8,746)

Read-only inspection of `data/cbe_database.json` proved **zero questions were deleted or lost**. The 5-question difference is caused strictly by **5 orphaned/unmapped `subStrandId` references** that `scripts/audit_and_validate_questions.ts` includes in `db.questions.length` (`8,746`), whereas per-grade relational joins (`subStrandId → subStrands[] → strands[] → learningAreas[] → gradeId`) resolve `8,741` questions (`1,488` G3 + `2,357` G4 + `2,448` G5 + `2,448` G6):

| Metric | Count |
|---|---:|
| Original / Total `data/cbe_database.json` `questions.length` | **8,746** |
| Grade-Mapped Questions (Grades 3–6 via `subStrands[]`) | **8,741** |
| Unmapped / Orphaned-`subStrandId` Questions | **5** |
| Deleted / Missing / Duplicated | **0** |

### Exact 5 Affected Question Identifiers (Preserved Untouched)

| # | Question ID | Stored `subStrandId` | `contentStatus` | `sourceType` | Explanation | Recommended Action |
|---:|---|---|---|---|---|---|
| 1 | `q-engine-import-01` | `National Heroes` | `null` | `null` | Free-text string instead of a valid `subStrands[].id` key (legacy import test record) | Review with curriculum admin; map to valid Social Studies sub-strand ID or archive in dedicated cleanup PR |
| 2 | `q-gen-e816a57d` | `substrand-math-g3-add` | `PUBLISHED` | `AI_PRACTICE` | Retired Grade 3 Math sub-strand ID absent from `subStrands[]` | Remap to canonical Grade 3 Addition sub-strand ID after KICD citation verification |
| 3 | `q-gen-9f0f4bfd` | `substrand-math-g3-sub` | `PUBLISHED` | `AI_PRACTICE` | Retired Grade 3 Math sub-strand ID absent from `subStrands[]` | Remap to canonical Grade 3 Subtraction sub-strand ID after KICD citation verification |
| 4 | `q-gen-8e5fa769` | `substrand-math-g3-mult` | `PUBLISHED` | `AI_PRACTICE` | Retired Grade 3 Math sub-strand ID absent from `subStrands[]` | Remap to canonical Grade 3 Multiplication sub-strand ID after KICD citation verification |
| 5 | `q-gen-7991f867` | `substrand-math-g3-money` | `PUBLISHED` | `AI_PRACTICE` | Retired Grade 3 Math sub-strand ID absent from `subStrands[]` | Remap to canonical Grade 3 Money sub-strand ID after KICD citation verification |

---

## 8. Automated Test & Quality Gate Results (Executed on `feat/phase-h1-grade-7-maths-pilot`)

| Suite / Command | Result |
|---|---|
| `npm run test:payment-security` | **11/11 PASS** |
| `npm run test:task1` | **7/7 PASS** |
| `npm run test:mpesa-durable` | **4/4 PASS** |
| `npm run test:phase-g-staging` | **5/5 PASS** |
| `npm run test:phase-f-audit` | **5/5 PASS** |
| `npm run test:learner-delivery` | **5/5 PASS** |
| `npm run test:orchestrator` | **13/13 PASS** |
| `npm run test:content-review` | **11/11 PASS** |
| `npm run test:curriculum-inventory` | **5/5 PASS** |
| `npx tsx test/phase-h-persistence-bridge.test.ts` | **3/3 PASS** |
| `python -m unittest discover -s tests/curriculum -p "test_*.py" -v` | **7/7 OK** |
| `python -m unittest discover -s test/curriculum -p "test_*.py" -v` | **6/6 OK** |
| `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** |
| `npm run build` (Legal audit + 8,746 question audit + Vite production build) | **PASS** |
| `npm run test:staging-roundtrip` | **BLOCKED (Missing `STAGING_SUPABASE_SERVICE_ROLE_KEY`)** |

---

## 9. Outstanding Blockers Before Grade 7 Mathematics Pilot Can Execute

1. **Missing Official KICD Grade 7 Mathematics PDF** (`BLOCKED_BY_OWNER` on KICD portal; `0` files in `docs/curriculum/kicd/grade-7/inbox/`).
2. **Missing Staging Service-Role Credentials** (`.env.staging.local` absent; `STAGING_SUPABASE_SERVICE_ROLE_KEY` unset) blocking `npm run test:staging-roundtrip`.
3. **Zero Provisioned Admin Reviewer/Publisher Accounts in `jifuno-staging`** (`public.admin_roles` has `0` rows).

---

## 10. Production Isolation Proof

- Production Supabase project (`gvddvgscydjzpqffwxrn`) was **never** queried, inspected, migrated, or written to.
- Only `jifuno-staging` (`hmbpethyexejjvvizqpo`) was queried (strictly read-only `SELECT count(*)`).
- Zero legacy questions or lessons were modified or deleted (`data/cbe_database.json` untouched).
