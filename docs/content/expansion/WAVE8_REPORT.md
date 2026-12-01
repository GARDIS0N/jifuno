# JIFUNO — WAVE 8 CURRICULUM EXPANSION REPORT (`WAVE8_REPORT.md`)

- **Date:** 2026-12-01
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`218`** staged lessons (**`2,054`** questions) remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Waves 1–7 | Wave 8 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 175 | **25** | **218 / 218** |
| **Questions Generated & QA-Passed** | 54 | 1,750 | **250** | **2,054 / 2,054** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 450 / 450 | **40 / 40** | **544 / 544** |
| **Ingested into Staging (Idempotent)** | 18 | 175 | **25** | **218** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 175 | **25** | **218** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | **0** | **0** |

---

## 2. Wave 8 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_36_grade3_wave8_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Time: Clocks, Days & Months), English (Conjunctions), Kiswahili (`Vivumishi na Viashiria`), Environmental (Culture & National Celebrations), Creative (Rhythm & Kenyan Instruments) | 5 | 50 | `10 / 10` |
| `batch_37_grade4_wave8_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Division of Whole Numbers), English (Road Safety & Travel), Kiswahili (`Sokoni na Biashara`), Science (Pollution), Social Studies (Trade, Markets & Enterprise) | 5 | 50 | `10 / 10` |
| `batch_38_grade5_wave8_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Length, Perimeter & Area), English (Tourism & Landmarks), Science (Heat Energy & Transfer), Agriculture (Balanced Diet), Social Studies (Livestock, Fishing & Wildlife) | 5 | 50 | `10 / 10` |
| `batch_39_grade6_wave8_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (24-Hour Clock, Speed & Travel Graphs), English (Agro-Processing & Passive Voice), Kiswahili (`Kilimo Biashara & Vitate`), Science (Electricity & Circuits), Social Studies (Eastern Africa Cash Crops & Pastoralism) | 5 | 50 | `10 / 10` |
| `batch_40_grades3_6_re_creative_agri_wave8_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 CRE (Birth & Baptism of Jesus), G4 Agriculture (Animal Care), G5 Creative Arts (Musical Rhythms, Sol-fa & Folk Songs), G6 Agriculture (Livestock Health & Parasites), G6 CRE (Old Testament Heroes of Faith) | 5 | 50 | — |

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`218`** (`{"PENDING_ADMIN_REVIEW": 218}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`44`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`45`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`44`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`49`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `200` (`18/18` Grade 7 Math `KICD_VERIFIED` + `182` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION` — **over 50% of all backfilled Grades 3–6 sub-strands now completed!**)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 9+:** `178`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
