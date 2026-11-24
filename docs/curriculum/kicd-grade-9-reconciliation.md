# Phase 2: Grade 9 & Multi-Grade KICD Source Reconciliation Report

> **Policy Compliance (Rule 5)**: Zero curriculum has been invented from memory. No Grade 9, Grade 7–8, or Grade 1–2 learning areas, strands, sub-strands, or learning outcomes have been added or published without an official KICD source document and citation.

---

## 1. Official Source Access Status (Live Discovery — 2026-11-24)

- **Authoritative KICD Portal**: **`https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/#kjs-grade9`** (WordPress Page ID `7835`, last modified `2026-11-19T15:59:19`).
  - Legacy URL `https://kicd.ac.ke/cbc-materials/curriculum-designs/grade-nine-designs/` returns **HTTP 404 Not Found**.
- **Grade 9 Discovery Result**: **15 official Regular Grade 9 Curriculum Designs** catalogued in `docs/curriculum/kicd/grade-9/document-registry.json` (plus 27 SNE Grade 9 links; `Christian Religious Education` is present in Grades 7 & 8 but absent from KICD's `#kjs-grade9` index).
- **Download Blocker**: KICD hosts all 15 Regular Grade 9 PDFs as view-only Google Drive `/preview` iframes with **owner-enforced download disabled** (14 return *"Sorry, the owner hasn't given you permission to download this file"*; Arabic returns `HTTP 404 Not Found`). Per access-control and source-integrity rules, downloads were **not** bypassed and third-party sites were **not** substituted.
- **Reconciliation Against Existing Repo & Live Supabase Data**:

| Grade Range | Live Supabase Relational Rows | Official KICD Citations Attached | Reconciliation Status |
|---|---:|---:|---|
| **Grade 1** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 2** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 3** | 8 learning areas, 27 strands, 62 sub-strands, 124 outcomes | 0 (`DRAFT` / `NEEDS_REVIEW`) | **Backfilled to Supabase — needs KICD reconciliation** |
| **Grade 4** | 10 learning areas, 37 strands, 94 sub-strands, 268 outcomes | 5 `TODO_KICD` seed items | **Backfilled to Supabase — needs KICD reconciliation** |
| **Grade 5** | 10 learning areas, 39 strands, 102 sub-strands, 186 outcomes | 0 (`DRAFT` / `NEEDS_REVIEW`) | **Backfilled to Supabase — needs KICD reconciliation** |
| **Grade 6** | 10 learning areas, 39 strands, 102 sub-strands, 0 outcomes | 0 (`DRAFT` / `NEEDS_REVIEW`) | **Backfilled to Supabase — needs KICD reconciliation** |
| **Grade 7** | 0 learning areas, 0 outcomes | 0 | **Awaiting authorized KICD PDFs** (`UNVERIFIED`) |
| **Grade 8** | 0 learning areas, 0 outcomes | 0 | **Awaiting authorized KICD PDFs** (`UNVERIFIED`) |
| **Grade 9** | 0 learning areas, 0 outcomes | 0 (15 discovered, 0 downloadable) | **Catalogued in registry; blocked by KICD Google Drive permissions** |

---

## 2. Automated KICD Pipeline Commands (Ready Once Authorized PDFs Are Placed)

1. Place authorized KICD Grade 9 PDFs into `docs/curriculum/kicd/grade-9/source-pdfs/<learning-area-slug>/kicd-grade-9-<slug>.pdf`.
2. Refresh registry & SHA-256 checksums:
   ```powershell
   python scripts/kicd/download_grade9_kicd.py
   ```
3. Extract full curriculum hierarchy with exact PDF page citations, JSON, CSV, and per-learning-area reconciliation reports:
   ```powershell
   python scripts/kicd/extract_grade9_kicd.py
   ```
4. Run dry-run schema validation & reconciliation diff (strictly `--dry-run`, lands as `DRAFT`, never auto-published):
   ```powershell
   npx tsx scripts/import_kicd_curriculum.ts --file docs/curriculum/kicd/grade-9/extracted-csv/grade-9-all.csv --dry-run
   ```

Required CSV columns:

```csv
frameworkCode,gradeNumber,learningAreaCode,learningAreaName,strandCode,strandTitle,subStrandCode,subStrandTitle,outcomeCode,outcomeDescription,kicdCode,sourceReference,verificationStatus
```

- Every imported record lands strictly as **`DRAFT`**.
- Any row missing `sourceReference` is automatically forced to **`UNVERIFIED`** with a warning.
- Publishing requires explicit per-learning-area human approval (`APPROVED: publish <gradeId> <learningAreaCode>`) through `CurriculumReviewQueue` (`src/services/curriculumReviewQueue.ts`).
