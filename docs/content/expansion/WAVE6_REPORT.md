# JIFUNO — WAVE 6 CURRICULUM EXPANSION REPORT (`WAVE6_REPORT.md`)

- **Date:** 2026-12-01
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`168`** staged lessons (**`1,554`** questions) remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Waves 1–5 | Wave 6 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 125 | **25** | **168 / 168** |
| **Questions Generated & QA-Passed** | 54 | 1,250 | **250** | **1,554 / 1,554** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 370 / 370 | **40 / 40** | **464 / 464** |
| **Ingested into Staging (Idempotent)** | 18 | 125 | **25** | **168** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 125 | **25** | **168** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | **0** | **0** |

---

## 2. Wave 6 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_26_grade3_wave6_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Mass & Kilogram), English (Verbs & Tenses), Kiswahili (`Ngeli A-WA/KI-VI`), Environmental (Light, Heat & Sound), Creative (Modeling & Pottery) | 5 | 50 | `10 / 10` |
| `batch_27_grade4_wave6_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Subtraction of Whole Numbers), English (Wild Animals), Kiswahili (`Mavazi na Vyakula`), Science (Teeth & Dental Hygiene), Social Studies (Cultural Heritage) | 5 | 50 | `10 / 10` |
| `batch_28_grade5_wave6_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Fractions Operations), English (Wildlife & Marine Conservation), Science (Mixtures & Separation), Agriculture (Small Domestic Animals), Social Studies (Culture & Governance) | 5 | 50 | `10 / 10` |
| `batch_29_grade6_wave6_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Area of Plane Figures), English (Financial Literacy & Mobile Money), Kiswahili (`Elimu ya Kifedha & M-Pesa`), Science (Matter & Changes of State), Social Studies (Eastern Africa Migrations) | 5 | 50 | `10 / 10` |
| `batch_30_grades3_6_re_creative_agri_wave6_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 HRE (Virtues, Sewa & Festivals), G4 Agriculture (Container Gardening), G5 Creative Arts (Clay Modeling & Pottery), G6 Agriculture (Kitchen Gardening), G6 CRE (Talents & Digital Living) | 5 | 50 | — |

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`168`** (`{"PENDING_ADMIN_REVIEW": 168}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`32`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`33`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`32`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`35`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `150` (`18/18` Grade 7 Math `KICD_VERIFIED` + `132` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 7+:** `228`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
