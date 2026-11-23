# Phase 2: Grade 9 & Multi-Grade KICD Source Reconciliation Report

> **Policy Compliance (Rule 5)**: Zero curriculum has been invented from memory. No Grade 9, Grade 7–8, or Grade 1–2 learning areas, strands, sub-strands, or learning outcomes have been added or published without an official KICD source document and citation.

---

## 1. Official Source Access Status

- **Online KICD Portal Access**: **Unavailable** in this workspace environment (external DNS/network to KICD is not accessible here).
- **Reconciliation Against Existing Repo Data**:

| Grade Range | Existing Repo Rows (`data/cbe_database.json`) | Official KICD Citations Attached | Reconciliation Status |
|---|---:|---:|---|
| **Grade 1** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 2** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 3** | 8 learning areas, 124 lessons | 0 (`REVIEW` only) | **Existing unverified — needs KICD reconciliation** |
| **Grade 4** | 10 learning areas, 184 lessons | 5 `TODO_KICD` seed items | **Existing unverified — needs KICD reconciliation** |
| **Grade 5** | 10 learning areas, 204 lessons | 0 (`REVIEW` only) | **Existing unverified — needs KICD reconciliation** |
| **Grade 6** | 10 learning areas, 204 lessons | 0 (`REVIEW` only) | **Existing unverified — needs KICD reconciliation** |
| **Grade 7** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 8** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |
| **Grade 9** | 0 learning areas, 0 outcomes | 0 | **Awaiting official KICD upload** (`UNVERIFIED`) |

---

## 2. Official KICD Documents Needed From You to Populate Grade 9 (and Grades 1–2, 7–8)

Please upload the latest **rationalised KICD Curriculum Design PDFs** (or CSV/JSON extracts exported from them) for:

1. **Grade 9 (Priority — Junior School terminal year)**:
   - Official KICD Rationalised Grade 9 Curriculum Designs for each compulsory and optional Junior School learning area (e.g., Mathematics, English, Kiswahili, Integrated Science, Pre-Technical Studies, Agriculture and Nutrition, Social Studies, Creative Arts and Sports, Religious Education — exact official titles to be verified directly from the uploaded PDFs).
   - Official KICD / KNEC **Junior School School-Based Assessment (SBA) & Project Guidelines** (exact rubric performance level names and descriptors).
   - Official KICD / Ministry of Education **Junior School to Senior School Pathway Transition Guidelines** (needed for Phase 3 Item 6 transition report; we will not state pathway rules from memory).
2. **Grades 7 & 8 (Junior School)**:
   - Official KICD Rationalised Grade 7 and Grade 8 Curriculum Designs per learning area.
3. **Grades 1 & 2 (Lower Primary)**:
   - Official KICD Rationalised Grade 1 and Grade 2 Curriculum Designs per learning area.

---

## 3. Ready-to-Use Import Format (CSV or JSON)

Once you upload any KICD document or CSV/JSON extract, run the dry-run pipeline:

```powershell
tsx scripts/import_kicd_curriculum.ts --file <your-kicd-file.csv> --dry-run
```

Required columns (CSV header or JSON `rows[]` fields):

```csv
frameworkCode,gradeNumber,learningAreaCode,learningAreaName,strandCode,strandTitle,subStrandCode,subStrandTitle,outcomeCode,outcomeDescription,kicdCode,sourceReference,verificationStatus
```

- Every imported record lands strictly as **`DRAFT`**.
- Any row missing `sourceReference` is automatically forced to **`UNVERIFIED`** with a warning.
- Publishing requires explicit per-learning-area human approval (`APPROVED: publish <gradeId> <learningAreaCode>`) through `CurriculumReviewQueue` (`src/services/curriculumReviewQueue.ts`), and is hard-blocked if any item in that learning area is `UNVERIFIED` or lacks a citation.
