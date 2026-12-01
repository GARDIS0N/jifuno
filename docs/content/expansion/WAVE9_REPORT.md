# JIFUNO — WAVE 9 CURRICULUM EXPANSION REPORT

- **Date**: 2026-12-01
- **Branch**: `feat/wave2-curriculum-expansion`
- **Target Database**: `jifuno-staging` (`hmbpethyexejjvvizqpo`) — **Production (`gvddvgscydjzpqffwxrn`) UNTOUCHED**
- **Pricing / Billing Files**: All 7 pre-existing pricing files verified untouched

---

## 1. Wave 9 Summary

Wave 9 expanded Jifuno's Grades 3–6 curriculum by **+25 lessons** and **+250 multi-format questions** across **5 new batches (`batch_41`–`batch_45`)**, adding **+40 independent mathematical recomputation oracles** (bringing cumulative expansion math oracles to **530/530**).

| Metric | Wave 9 Delta | Cumulative Total (Waves 1–9 + Pilot) |
| --- | ---: | ---: |
| Expansion Batches | +5 (`batch_41`–`batch_45`) | 45 batches |
| Expansion Lessons | +25 | 225 expansion lessons |
| Total Staging `content_review_items` | +25 | **243** (18 pilot + 225 expansion) |
| Expansion Questions | +250 | 2,250 expansion questions |
| Total Questions in Pipeline | +250 | **2,304** (54 pilot + 2,250 expansion) |
| Independent Math Recomputation Oracles | +40 | **584** (54 pilot + 530 expansion) |
| Published / Learner-Visible Items | 0 | **0** (`100% PENDING_ADMIN_REVIEW`) |
| Learner / Anonymous Visibility Leaks | 0 | **0** |

---

## 2. Wave 9 Batches & Lessons Authored

All 25 Wave 9 lessons carry strict `BACKFILLED_UNVERIFIED_CITATION` provenance (mapped to `scope_status = 'UNVERIFIED'` in Postgres), 10 questions each (`3 FOUNDATION / 4 CORE / 3 CHALLENGE`), and all 8 question formats (`MULTIPLE_CHOICE`, `TRUE_FALSE`, `FILL_BLANK`, `SHORT_ANSWER`, `MATCHING`, `PROBLEM_SOLVING`, `APPLICATION_REASONING`, `SCENARIO`).

### Batch 41 — Grade 3 Core Subjects (`batch_41_grade3_core_wave9_backfilled.json`)
1. `exp-g3-math-u11` — Mathematical Activities: *Kenyan Currency & Shopping within KES 1,000* (`10/10` math oracles)
2. `exp-g3-eng-u9` — English Language Activities: *Capitalization & Punctuation Mechanics*
3. `exp-g3-kisw-u8` — Kiswahili Language Activities: *Vinyume vya Maneno na Vihusishi vya Mahali*
4. `exp-g3-env-u9` — Environmental Activities: *Economic Activities and Markets in the Community*
5. `exp-g3-cr-u7` — Creative Activities: *Basic Locomotor and Non-Locomotor Movements*

### Batch 42 — Grade 4 Core Subjects (`batch_42_grade4_core_wave9_backfilled.json`)
1. `exp-g4-math-u6` — Mathematics: *Fractions: Proper, Equivalent & Comparing* (`10/10` math oracles)
2. `exp-g4-eng-u8` — English Language: *The Environment and Cleanliness*
3. `exp-g4-kisw-u7` — Kiswahili: *Wanyamapori na Utalii*
4. `exp-g4-sci-u6` — Science & Technology: *Environment & Health: Water & Conservation*
5. `exp-g4-soc-u8` — Social Studies: *Transport & Communication in Kenya*

### Batch 43 — Grade 5 Core Subjects (`batch_43_grade5_core_wave9_backfilled.json`)
1. `exp-g5-math-u8` — Mathematics: *Volume, Capacity, and Mass* (`10/10` math oracles)
2. `exp-g5-eng-u8` — English Language: *Environmental Protection and Climate Action*
3. `exp-g5-kisw-u2` — Kiswahili: *Lishe Bora, Usafi wa Mazingira na Ngeli ya YA-YA / Vihusishi*
4. `exp-g5-sci-u9` — Science & Technology: *Word Processing and Digital Tools*
5. `exp-g5-soc-u8` — Social Studies: *Mining, Forestry and Trade in Kenya*

### Batch 44 — Grade 6 Core Subjects (`batch_44_grade6_core_wave9_backfilled.json`)
1. `exp-g6-math-u9` — Mathematics: *Financial Literacy, Bills, Profit & Loss, Simple Interest & Postal Rates* (`10/10` math oracles)
2. `exp-g6-eng-u8` — English Language: *Governance, Child Rights (Kenyan Constitution 2010) & Reported Speech*
3. `exp-g6-kisw-u8` — Kiswahili: *Utawala Bora, Haki za Watoto & Kauli Halisi na Kauli Taarifa*
4. `exp-g6-sci-u9` — Science & Technology: *Digital Technology: Spreadsheets, Coding & Cyber Safety*
5. `exp-g6-soc-u8` — Social Studies: *Mining, Forestry, Fisheries, Transport & EAC Regional Trade*

### Batch 45 — Grades 3–6 CRE & Agriculture/Nutrition (`batch_45_grades3_6_re_creative_agri_wave9_backfilled.json`)
1. `exp-g3-cre-u4` — Grade 3 Christian Religious Education: *Miracles and Teachings of Jesus*
2. `exp-g4-agri-u8` — Grade 4 Agriculture & Nutrition: *Food Nutrients & Balanced Diet*
3. `exp-g5-agri-u8` — Grade 5 Agriculture & Nutrition: *Nutritive Value and Cooking Methods*
4. `exp-g6-agri-u8` — Grade 6 Agriculture & Nutrition: *Meal Planning & Household Food Budgeting*
5. `exp-g6-cre-u5` — Grade 6 Christian Religious Education: *Teachings of Jesus: The Beatitudes & Kingdom Righteousness*

---

## 3. Quality Assurance & Live Staging Verification

- **12-Dimension Automated QA (`validateExpansionBatches`)**:
  - `QA Verdict: PASS`
  - `Batches: 45`
  - `Lessons: 225/225`
  - `Questions: 2,250/2,250`
  - `Math Oracles: 530/530`
  - `Duplicate / Near-Duplicate Flags (Jaccard >= 0.78)`: **0**
  - `Grade 3 Reading-Level Check`: **100% PASS**
- **Idempotent Live Staging Ingestion (`ingest_expansion_to_staging.ts --execute` × 2)**:
  - Run 1: `243` total `content_review_items`, `{"PENDING_ADMIN_REVIEW": 243}`, `Learner Visibility Leaks: 0`
  - Run 2: `243` total `content_review_items`, `{"PENDING_ADMIN_REVIEW": 243}`, `Learner Visibility Leaks: 0` (0 duplicates created)
- **Live Staging Grade Breakdown**:
  - `grade-3`: **50**
  - `grade-4`: **51**
  - `grade-5`: **50**
  - `grade-6`: **56**
  - `grade-7`: **36** (`18` pilot + `18` KICD-verified expansion)

---

## 4. Automated & Live Staging Test Results (`32/32 PASS`)

| Suite | Result |
| --- | --- |
| `npx tsx test/content-expansion-pipeline.test.ts` | **6/6 PASS** |
| `npm run test:phase-h5` | **6/6 PASS** |
| `npm run test:phase-h4` | **6/6 PASS** |
| `npm run test:phase-h3` | **14/14 PASS** |

---

## 5. Remaining Curriculum Gaps & Blockers

From [content-expansion-manifest.json](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/docs/content/expansion/content-expansion-manifest.json) (`907` total unique sub-strands):
- **Completed Expansion Sub-Strands**: **225** (`18/18` Grade 7 Math `KICD_VERIFIED` + `207` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Remaining Ready for Generation (Grades 3–6 Backfilled)**: **153** sub-strands (~6 more 25-lesson waves to reach 100% of Grades 3–6)
- **Blocked on Official KICD Curriculum Designs**: **529** sub-strands (`OER_SCOPE_ONLY` / `UNVERIFIED` across Grades 1, 2, 7 non-Math, 8, 9, SNE, and Grade 9 CRE/Arabic), tracked against `212` items in `curriculum_acquisition_queue`. No content will be fabricated for these until official KICD outcomes are acquired and verified.
