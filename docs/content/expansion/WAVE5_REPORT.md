# JIFUNO — WAVE 5 CURRICULUM EXPANSION REPORT (`WAVE5_REPORT.md`)

- **Date:** 2026-11-30
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`143`** staged lessons (**`1,304`** questions) remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Waves 1–4 | Wave 5 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 100 | **25** | **143 / 143** |
| **Questions Generated & QA-Passed** | 54 | 1,000 | **250** | **1,304 / 1,304** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 330 / 330 | **40 / 40** | **424 / 424** |
| **Ingested into Staging (Idempotent)** | 18 | 100 | **25** | **143** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 100 | **25** | **143** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | **0** | **0** |

---

## 2. Wave 5 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_21_grade3_wave5_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Length & Metre), English (Nouns & Pronouns), Kiswahili (`Ufahamu wa Kifungu`), Environmental (Animals), Creative (Indigenous Crafts & Weaving) | 5 | 50 | `10 / 10` |
| `batch_22_grade4_wave5_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Addition of Whole Numbers), English (Nutrition), Kiswahili (`Shule Yetu`), Science (Animals), Social Studies (Historic Origins & Communities) | 5 | 50 | `10 / 10` |
| `batch_23_grade5_wave5_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Divisibility/GCD/LCM), English (Balanced Diet), Science (Sense Organs), Agriculture (Vegetative Propagation), Social Studies (Migration & Settlement) | 5 | 50 | `10 / 10` |
| `batch_24_grade6_wave5_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Length, Perimeter & Circles), English (Tourism & Adjectives), Kiswahili (`Utalii & Nyakati`), Science (Nutrition & Hygiene), Social Studies (Vegetation & Conservation) | 5 | 50 | `10 / 10` |
| `batch_25_grades3_6_re_creative_agri_wave5_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 HRE (Sacred Scriptures & Symbols), G4 Agriculture (Crop Care), G5 Creative Arts (Color Harmony & Montage), G6 Agriculture (Indigenous Leafy Vegetables), G6 CRE (Ecosystem Care) | 5 | 50 | — |

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`143`** (`{"PENDING_ADMIN_REVIEW": 143}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`26`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`27`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`26`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`28`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `125` (`18/18` Grade 7 Math `KICD_VERIFIED` + `107` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 6+:** `253`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
