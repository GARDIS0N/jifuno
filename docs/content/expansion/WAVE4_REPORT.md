# JIFUNO — WAVE 4 CURRICULUM EXPANSION REPORT (`WAVE4_REPORT.md`)

- **Date:** 2026-11-30
- **Branch:** `feat/wave2-curriculum-expansion` (all uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`118`** staged lessons (**`1,054`** questions) remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot | Wave 1 | Wave 2 | Wave 3 | Wave 4 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Lessons Generated & QA-Passed** | 18 | 25 | 25 | 25 | **25** | **118 / 118** |
| **Questions Generated & QA-Passed** | 54 | 250 | 250 | 250 | **250** | **1,054 / 1,054** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 100 / 100 | 150 / 150 | 40 / 40 | **40 / 40** | **384 / 384** |
| **Ingested into Staging (Idempotent)** | 18 | 25 | 25 | 25 | **25** | **118** (`0` duplicates on re-run) |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 25 | 25 | 25 | **25** | **118** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anonymous Visibility** | 0 | 0 | 0 | 0 | **0** | **0** |

---

## 2. Wave 4 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_16_grade3_wave4_backfilled.json` | Grade 3 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Fractions 1/2, 1/4, 1/8), English (Reading Comp), Kiswahili (Kusoma), Environmental (Plants), **HRE (Paramatma & Avatars)** | 5 | 50 | `10 / 10` |
| `batch_17_grade4_wave4_backfilled.json` | Grade 4 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Whole Numbers to 10,000), English (Etiquette), Kiswahili (`Familia Yetu`), Science (Plants & Fungi), Social Studies (County Weather) | 5 | 50 | `10 / 10` |
| `batch_18_grade5_wave4_backfilled.json` | Grade 5 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Mult & Div), English (Digital Etiquette), Science (Breathing System), Agriculture (Container Gardening), Social Studies (Kenya Climate) | 5 | 50 | `10 / 10` |
| `batch_19_grade6_wave4_backfilled.json` | Grade 6 | `BACKFILLED_UNVERIFIED_CITATION` | Math (Fractions/Decimals/Percentages), English (Health & Modals), Kiswahili (`Lishe Bora & Ngeli`), Science (Excretory System), Social Studies (Eastern Africa Climate) | 5 | 50 | `10 / 10` |
| `batch_20_grades3_6_re_creative_agri_wave4_backfilled.json` | Grades 3–6 | `BACKFILLED_UNVERIFIED_CITATION` | G3 Creative (Drawing & Coloring), G4 Agriculture (Nursery Beds), G4 CRE (Talents & Purpose), G5 IRE (Surah Al-Humazah & Al-Asr), G6 Agriculture (Climbing Crops) | 5 | 50 | — |

**Milestone Achieved:** Over **1,000+ QA-verified multi-format questions (`1,054` total)** across **all 10 Grades 3–6 CBC Learning Areas** (including CRE, IRE, and HRE) + **100% (`18/18`) of Grade 7 Mathematics `KICD_VERIFIED` sub-strands**.

---

## 3. Live Staging Distribution & Test Results

- **Live `content_review_items` Total:** **`118`** (`{"PENDING_ADMIN_REVIEW": 118}`)
  - `grade-7`: **`36`** (`18` pilot + `18` deepened — **`100% KICD_VERIFIED`**)
  - `grade-3`: **`20`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`21`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`20`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`21`** (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Automated & Live Staging Tests (`32 / 32 PASS`):**
  - `test/content-expansion-pipeline.test.ts`: **6 / 6 PASS**
  - `npm run test:phase-h5`: **6 / 6 PASS**
  - `npm run test:phase-h4`: **6 / 6 PASS**
  - `npm run test:phase-h3`: **14 / 14 PASS**

---

## 4. Remaining Curriculum Gaps
From `docs/content/expansion/content-expansion-manifest.json` (`907` unique sub-strands across Grades 1–9):
- **Completed Expansion Sub-Strands:** `100` (`18/18` Grade 7 Math `KICD_VERIFIED` + `82` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Grades 3–6 Backfilled Sub-Strands Ready for Wave 5+:** `278`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across Grades 1, 2, 7 (non-Math), 8, and 9 (`212` acquisition queue items tracked in staging).
