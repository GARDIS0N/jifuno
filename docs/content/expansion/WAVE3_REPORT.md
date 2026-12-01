# JIFUNO — WAVE 3 CURRICULUM EXPANSION REPORT (`WAVE3_REPORT.md`)

- **Date:** 2026-11-29
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`93`** staged lessons remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Wave 1 | Wave 2 | Wave 3 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 25 | 25 | **25** | **93 / 93** |
| **Questions Generated & QA-Passed** | 54 | 250 | 250 | **250** | **804 / 804** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 100 / 100 | 150 / 150 | **40 / 40** | **344 / 344** |
| **Ingested into Staging (Idempotent)** | 18 | 25 | 25 | **25** | **93** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 25 | 25 | **25** | **93** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | 0 | **0** | **0** |

---

## 2. Wave 3 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_11_grade3_wave3_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Division), English (Phonics/Digraphs), Kiswahili (Sauti Mseto), Environmental (Soil), CRE (Creation) | 5 | 50 | `10 / 10` |
| `batch_12_grade4_wave3_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Kenyan Shillings & Change), Science (Wildlife/Parks), Kiswahili (`Ngeli A-WA/KI-VI`), English (Family), Social Studies (County Features) | 5 | 50 | `10 / 10` |
| `batch_13_grade5_wave3_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (6-Digit Add/Sub), English (Community Service), Science (Invertebrates/Metamorphosis), Agriculture (Compost), Social Studies (Kenya Relief/Drainage) | 5 | 50 | `10 / 10` |
| `batch_14_grade6_wave3_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Divisibility/Primes/Squares), English (Digital Ethics), Kiswahili (`Usalama Mtandaoni`), Science (Circulatory System), Social Studies (Eastern Africa Relief) | 5 | 50 | `10 / 10` |
| `batch_15_grades3_6_creative_re_wave3_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 IRE (Selected Surahs), G4 Agriculture (Water Conservation), G5 CRE (Stewardship), G6 Agriculture (Strip Cropping), G6 Creative Arts (Perspective) | 5 | 50 | — |

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`93`** (`{"PENDING_ADMIN_REVIEW": 93}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`14`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`14`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`14`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`15`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `75` (`18/18` Grade 7 Math `KICD_VERIFIED` + `57` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 4+:** `303`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
