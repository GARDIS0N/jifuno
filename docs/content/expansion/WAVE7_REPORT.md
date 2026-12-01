# JIFUNO — WAVE 7 CURRICULUM EXPANSION REPORT (`WAVE7_REPORT.md`)

- **Date:** 2026-12-01
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`193`** staged lessons (**`1,804`** questions) remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Waves 1–6 | Wave 7 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 150 | **25** | **193 / 193** |
| **Questions Generated & QA-Passed** | 54 | 1,500 | **250** | **1,804 / 1,804** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 410 / 410 | **40 / 40** | **504 / 504** |
| **Ingested into Staging (Idempotent)** | 18 | 150 | **25** | **193** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 150 | **25** | **193** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | **0** | **0** |

---

## 2. Wave 7 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_31_grade3_wave7_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Capacity & Litre), English (Adjectives & Prepositions), Kiswahili (`Nyakati -na-, -li-, -ta-`), Environmental (Physical Features & Compass), Creative (Singing & Performance) | 5 | 50 | `10 / 10` |
| `batch_32_grade4_wave7_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (2-Digit Multiplication), English (Technology & Communication), Kiswahili (`Afya na Lishe Bora`), Science (Digestive System), Social Studies (Agriculture & Farming) | 5 | 50 | `10 / 10` |
| `batch_33_grade5_wave7_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Decimals & Percentages), English (Digital Learning & Inventions), Science (Light, Shadows & Reflection), Agriculture (Small Animal Health), Social Studies (Crop Farming in Kenya) | 5 | 50 | `10 / 10` |
| `batch_34_grade6_wave7_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Volume, Capacity, Mass & Density), English (Road Safety & Highway Code), Kiswahili (`Usalama Barabarani & SGR`), Science (Light & Sound), Social Studies (Cultural Heritage & Age Sets) | 5 | 50 | `10 / 10` |
| `batch_35_grades3_6_re_creative_agri_wave7_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 CRE (The Bible as the Word of God), G4 Agriculture (Domestic Animals), G5 Creative Arts (Kenyan Basketry, Leather & Beadwork), G6 Agriculture (Small Stock & Poultry), G6 CRE (Bible Translations in Kenya) | 5 | 50 | — |

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`193`** (`{"PENDING_ADMIN_REVIEW": 193}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`38`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`39`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`38`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`42`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `175` (`18/18` Grade 7 Math `KICD_VERIFIED` + `157` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 8+:** `203`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
