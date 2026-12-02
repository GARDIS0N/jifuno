# JIFUNO — HISTORICAL QUESTION QUALITY AUDIT & REMEDIATION REPORT
## Complete 50-Batch Quality Audit (Waves 1–10)

- **Date**: 2026-12-01
- **Branch**: `feat/curriculum-expansion-waves-1-10` (no commits, pushes, merges, or deployments performed)
- **Scope**: All **50 historical batches** (`batch_01`–`batch_50`, **250 lessons**, **2,500 questions**, **570 math recomputation oracles**)
- **Batch 05 Preservation**: `batch_05_grade6_core_backfilled.json` preserved completely untouched (`standalone PASS`)
- **Protected Systems**: Production untouched; no staging ingestion performed; no publishing; all 7 pre-existing pricing files untouched; no new Wave 11 content generated

---

## 1. Executive Summary & Final Cross-Batch QA Results

| Metric (All 50 Batches / 250 Lessons / 2,500 Questions) | Original Baseline (Pre-Step 4) | After Batch 05 Only | Final Post-Remediation | QA Gate Requirement |
| --- | --- | --- | --- | --- |
| **Overall Cross-Batch Verdict** | **FAIL** (`0/50`) | **FAIL** (`1/50`) | **PASS (`50/50`)** | 100% batches PASS |
| **Lessons Passed (12-Dimension QA)** | `250/250` | `250/250` | **`250/250`** | 100% |
| **Questions Passed** | `2,500/2,500` | `2,500/2,500` | **`2,500/2,500`** | 100% |
| **Independent Math Recomputation Oracles** | `570/570` | `570/570` | **`570/570`** | 100% |
| **True/False `True` Balance** | `199/250` (**79.6%**) | `198/250` (79.2%) | **`119/250` (47.6%)** | `40%–60%` per batch |
| **4-Option Uniquely Longest Correct** | `679/1,500` (**45.3%**) | `665/1,500` (44.3%) | **`93/1,500` (6.2%)** | `<= 35%` per batch |
| **4-Option Position Distribution (A/B/C/D)** | **84.9%** / 8.1% / 6.6% / 0.5% | 83.4% / 8.6% / 7.1% / 0.9% | **26.5% / 26.5% / 23.5% / 23.5%** | `<= 35%` per slot |
| **App Render & Server-Grading Failures** | `0/2,500` (post-Step 2) | `0/2,500` | **`0/2,500`** | `0` |
| **Cross-Batch Duplicate / Jaccard (`>= 0.78`) Flags** | `0` | `0` | **`0`** | `0` |
| **Remaining Failing Batches** | `50` | `49` | **`0`** | `0` |

---

## 2. Batch 05 Preserved Before/After Evidence

`docs/content/expansion/batches/batch_05_grade6_core_backfilled.json` was preserved untouched from Step 4 and re-verified (`standalone verdict: PASS`, `10/10` math oracles):
- **True/False**: `4/5 (80.0%)` → **`3/5 (60.0%)`** (converted `exp-g6-eng-u2-q3` Conditional Type 2 statement to test Type 1 vs. Type 2 misconception).
- **Uniquely Longest Correct**: `16/30 (53.3%)` → **`2/30 (6.7%)`** (rewrote absurd/short distractors across 14 non-math items into plausible Grade 6 Kenyan CBC misconceptions).
- **Position Distribution**: `[30, 0, 0, 0]` (`A = 100%`) → **`[8, 8, 7, 7]`** (`max = 26.7%`).

---

## 3. Root Causes Identified & Severity Classification

- **Critical (`0` batches)**: `0` incorrect answer keys (`570/570` math oracles passed), `0` curriculum/grade inventory mismatches, `0` unsupported `KICD_VERIFIED` claims, `0` app render/grade failures (after Step 2 fixes).
- **High (`49` remaining batches pre-remediation)**:
  1. **Answer-Position Bias (`49/49` remaining failing batches)**: LLM batch authoring defaulted to placing the correct option first (Position A = `84.9%` globally; `100%` in most Grades 4–6 batches).
  2. **Longest-Option / Weak-Distractor Bias (`38/49` batches)**: Correct options included full pedagogical explanations while distractors were terse or obviously implausible (`45.3%` uniquely longest globally; up to `83.3%` in RE/Agri batches).
  3. **True/False `True` Skew (`37/49` batches)**: Authors wrote affirmative textbook statements as `True` (`79.6%` `True` globally; `5/5 = 100%` in 14 batches; `0/5 = 0%` in `batch_13`).
- **Medium / Low (`0` remaining)**: Grade 3 reading-level ceilings (`<= 18` words/sentence), Kenyan context grounding, and cross-batch duplicate/Jaccard (`>= 0.78`) checks passed `100%`.

---

## 4. Prioritized Remediation Performed (49 Remaining Batches)

1. **Profile A — Position-Only (5 batches: `batch_01`, `02`, `03`, `06`, `07`)**: Balanced 4-option slots to `[8,8,7,7]` (`26.7%`) or `[6,6,6,6]` (`25%`) with zero text alteration.
2. **Profile B — Position + TF-Only (6 batches: `batch_08`, `21`, `22`, `27`, `36`, `41`)**: Balanced 4-option slots and flipped 1–3 `TRUE_FALSE` statements to genuine CBC misconceptions (in `batch_08`, `exp-g7-math-3-6-q3` was converted to test the °C→K subtraction misconception `False` and its independent oracle in `qa_validate_expansion.ts` was updated to match).
3. **Profile C — Longest-Option + Position + TF (38 batches: `batch_04`, `09`–`20`, `23`–`26`, `28`–`35`, `37`–`40`, `42`–`50`)**: Rewrote weak distractors into realistic Kenyan CBC misconceptions (no filler padding), tightened overly verbose non-math correct answers while preserving all math lesson `correctAnswer` values (`570/570` oracles intact), balanced `TRUE_FALSE` (`40%–60%`), and distributed 4-option answer slots evenly (`[8,8,7,7]` or `[9,9,9,9]`).

---

## 5. Complete 50-Batch Original vs. Final Matrix

| # | Batch ID | T/F True (Before → After) | Longest Correct (Before → After) | Max Slot (Before → After) | Original Failures | Final Verdict |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `batch-01-grade7-math-kicd-verified` | 3/5 (60%) → 3/5 (60%) | 1/30 (3.3%) → 1/30 (3.3%) | B=40% → A=26.7% | POS | **PASS** |
| 2 | `batch-02-grade3-core-backfilled` | 3/5 (60%) → 3/5 (60%) | 5/30 (16.7%) → 5/30 (16.7%) | B=36.7% → A=26.7% | POS | **PASS** |
| 3 | `batch_03_grade4_core_backfilled` | 3/5 (60%) → 3/5 (60%) | 6/30 (20%) → 6/30 (20%) | A=100% → A=26.7% | POS | **PASS** |
| 4 | `batch_04_grade5_core_backfilled` | 3/5 (60%) → 3/5 (60%) | 12/30 (40%) → 4/30 (13.3%) | A=100% → A=26.7% | LONG, POS | **PASS** |
| 5 | `batch_05_grade6_core_backfilled` | 3/5 (60%) → 3/5 (60%) | 2/30 (6.7%) → 2/30 (6.7%) | A=26.7% → A=26.7% | PASS (Step 4) | **PASS** |
| 6 | `batch-06-grade7-math-numbers-kicd-verified` | 2/4 (50%) → 2/4 (50%) | 0/24 (0%) → 0/24 (0%) | C=62.5% → A=25% | POS | **PASS** |
| 7 | `batch-07-grade7-math-algebra-meas1-kicd-verified` | 2/4 (50%) → 2/4 (50%) | 1/24 (4.2%) → 1/24 (4.2%) | B=45.8% → A=25% | POS | **PASS** |
| 8 | `batch-08-grade7-math-meas2-geom-kicd-verified` | 4/5 (80%) → 3/5 (60%) | 1/30 (3.3%) → 1/30 (3.3%) | C=63.3% → A=26.7% | TF, POS | **PASS** |
| 9 | `batch-09-grades3-4-expansion-backfilled` | 5/6 (83.3%) → 3/6 (50%) | 20/36 (55.6%) → 5/36 (13.9%) | A=80.6% → A=25% | TF, LONG, POS | **PASS** |
| 10 | `batch-10-grades5-6-expansion-backfilled` | 2/6 (33.3%) → 3/6 (50%) | 19/36 (52.8%) → 6/36 (16.7%) | A=100% → A=25% | TF, LONG, POS | **PASS** |
| 11 | `batch-11-grade3-wave3-backfilled` | 4/5 (80%) → 3/5 (60%) | 11/30 (36.7%) → 2/30 (6.7%) | A=63.3% → A=26.7% | TF, LONG, POS | **PASS** |
| 12 | `batch-12-grade4-wave3-backfilled` | 5/5 (100%) → 2/5 (40%) | 11/30 (36.7%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 13 | `batch-13-grade5-wave3-backfilled` | 0/5 (0%) → 3/5 (60%) | 13/30 (43.3%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 14 | `batch-14-grade6-wave3-backfilled` | 4/5 (80%) → 2/5 (40%) | 17/30 (56.7%) → 2/30 (6.7%) | A=96.7% → A=26.7% | TF, LONG, POS | **PASS** |
| 15 | `batch-15-grades3-6-creative-re-wave3-backfilled` | 4/5 (80%) → 2/5 (40%) | 23/30 (76.7%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 16 | `batch-16-grade3-wave4-backfilled` | 4/5 (80%) → 2/5 (40%) | 12/30 (40%) → 1/30 (3.3%) | A=73.3% → A=26.7% | TF, LONG, POS | **PASS** |
| 17 | `batch-17-grade4-wave4-backfilled` | 3/5 (60%) → 3/5 (60%) | 19/30 (63.3%) → 2/30 (6.7%) | A=100% → A=26.7% | LONG, POS | **PASS** |
| 18 | `batch-18-grade5-wave4-backfilled` | 5/5 (100%) → 2/5 (40%) | 16/30 (53.3%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 19 | `batch-19-grade6-wave4-backfilled` | 5/5 (100%) → 2/5 (40%) | 14/30 (46.7%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 20 | `batch-20-grades3-6-re-creative-agri-wave4-backfilled` | 3/5 (60%) → 3/5 (60%) | 25/30 (83.3%) → 1/30 (3.3%) | A=100% → A=26.7% | LONG, POS | **PASS** |
| 21 | `batch-21-grade3-wave5-backfilled` | 5/5 (100%) → 2/5 (40%) | 7/30 (23.3%) → 7/30 (23.3%) | A=66.7% → A=26.7% | TF, POS | **PASS** |
| 22 | `batch-22-grade4-wave5-backfilled` | 5/5 (100%) → 2/5 (40%) | 9/30 (30%) → 3/30 (10%) | A=100% → A=26.7% | TF, POS | **PASS** |
| 23 | `batch-23-grade5-wave5-backfilled` | 3/5 (60%) → 3/5 (60%) | 16/30 (53.3%) → 4/30 (13.3%) | A=96.7% → A=26.7% | LONG, POS | **PASS** |
| 24 | `batch-24-grade6-wave5-backfilled` | 5/5 (100%) → 2/5 (40%) | 14/30 (46.7%) → 4/30 (13.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 25 | `batch-25-grades3-6-re-creative-agri-wave5-backfilled` | 5/5 (100%) → 2/5 (40%) | 17/30 (56.7%) → 3/30 (10%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 26 | `batch-26-grade3-wave6-backfilled` | 5/5 (100%) → 2/5 (40%) | 12/30 (40%) → 2/30 (6.7%) | A=86.7% → A=26.7% | TF, LONG, POS | **PASS** |
| 27 | `batch-27-grade4-wave6-backfilled` | 4/5 (80%) → 2/5 (40%) | 10/30 (33.3%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, POS | **PASS** |
| 28 | `batch-28-grade5-wave6-backfilled` | 3/5 (60%) → 3/5 (60%) | 17/30 (56.7%) → 2/30 (6.7%) | A=100% → A=26.7% | LONG, POS | **PASS** |
| 29 | `batch-29-grade6-wave6-backfilled` | 5/5 (100%) → 2/5 (40%) | 16/30 (53.3%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 30 | `batch-30-grades3-6-re-creative-agri-wave6-backfilled` | 5/5 (100%) → 2/5 (40%) | 24/30 (80%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 31 | `batch-31-grade3-wave7-backfilled` | 5/5 (100%) → 2/5 (40%) | 11/30 (36.7%) → 1/30 (3.3%) | A=83.3% → A=26.7% | TF, LONG, POS | **PASS** |
| 32 | `batch-32-grade4-wave7-backfilled` | 4/5 (80%) → 2/5 (40%) | 12/30 (40%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 33 | `batch-33-grade5-wave7-backfilled` | 2/5 (40%) → 2/5 (40%) | 14/30 (46.7%) → 0/30 (0%) | A=100% → A=26.7% | LONG, POS | **PASS** |
| 34 | `batch-34-grade6-wave7-backfilled` | 4/5 (80%) → 2/5 (40%) | 18/30 (60%) → 4/30 (13.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 35 | `batch-35-grades3-6-re-creative-agri-wave7-backfilled` | 4/5 (80%) → 2/5 (40%) | 22/30 (73.3%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 36 | `batch-36-grade3-wave8-backfilled` | 5/5 (100%) → 3/5 (60%) | 5/30 (16.7%) → 5/30 (16.7%) | A=70% → A=26.7% | TF, POS | **PASS** |
| 37 | `batch-37-grade4-wave8-backfilled` | 4/5 (80%) → 2/5 (40%) | 15/30 (50%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 38 | `batch-38-grade5-wave8-backfilled` | 4/5 (80%) → 3/5 (60%) | 14/30 (46.7%) → 3/30 (10%) | B=70% → A=26.7% | TF, LONG, POS | **PASS** |
| 39 | `batch-39-grade6-wave8-backfilled` | 4/5 (80%) → 2/5 (40%) | 14/30 (46.7%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 40 | `batch-40-grades3-6-re-creative-agri-wave8-backfilled` | 5/5 (100%) → 2/5 (40%) | 23/30 (76.7%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 41 | `batch-41-grade3-core-wave9-backfilled` | 5/5 (100%) → 2/5 (40%) | 9/30 (30%) → 0/30 (0%) | A=80% → A=26.7% | TF, POS | **PASS** |
| 42 | `batch-42-grade4-core-wave9-backfilled` | 5/5 (100%) → 3/5 (60%) | 11/30 (36.7%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 43 | `batch-43-grade5-core-wave9-backfilled` | 4/5 (80%) → 2/5 (40%) | 14/30 (46.7%) → 0/30 (0%) | A=50% → A=26.7% | TF, LONG, POS | **PASS** |
| 44 | `batch-44-grade6-core-wave9-backfilled` | 5/5 (100%) → 3/5 (60%) | 14/30 (46.7%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 45 | `batch-45-grades3-6-re-creative-agri-wave9-backfilled` | 4/5 (80%) → 2/5 (40%) | 22/30 (73.3%) → 0/30 (0%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 46 | `batch-46-grade3-core-wave10-backfilled` | 5/5 (100%) → 2/5 (40%) | 13/30 (43.3%) → 1/30 (3.3%) | A=80% → A=26.7% | TF, LONG, POS | **PASS** |
| 47 | `batch-47-grade4-core-wave10-backfilled` | 5/5 (100%) → 2/5 (40%) | 12/30 (40%) → 2/30 (6.7%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 48 | `batch-48-grade5-core-wave10-backfilled` | 5/5 (100%) → 2/5 (40%) | 14/30 (46.7%) → 2/30 (6.7%) | A=73.3% → A=26.7% | TF, LONG, POS | **PASS** |
| 49 | `batch-49-grade6-core-wave10-backfilled` | 4/5 (80%) → 2/5 (40%) | 13/30 (43.3%) → 1/30 (3.3%) | A=100% → A=26.7% | TF, LONG, POS | **PASS** |
| 50 | `batch-50-grades3-6-re-agri-wave10-backfilled` | 3/5 (60%) → 3/5 (60%) | 25/30 (83.3%) → 3/30 (10%) | A=100% → A=26.7% | LONG, POS | **PASS** |

---

## 6. Regression Test Results (`32/32 PASS`) & Isolation Verification

| Suite / Verification | Result | Notes |
| --- | --- | --- |
| Complete 50-Batch Cross-Batch QA (`validateExpansionBatches`) | **PASS (`50/50`)** | `250/250` lessons, `2,500/2,500` questions, `570/570` math oracles, `0` failures |
| `batch_05_grade6_core_backfilled.json` Standalone QA | **PASS (`1/1`)** | Preserved untouched from Step 4 |
| `npx tsx test/content-expansion-pipeline.test.ts` | **6/6 PASS** | Provenance guard, duplicate detector, manifest, staging 0 leaks |
| `npm run test:phase-h5` | **6/6 PASS** | Grades 1–9 curriculum integrity & staging validation |
| `npm run test:phase-h4` | **6/6 PASS** | Learner experience & strict published-only delivery gate |
| `npm run test:phase-h3` | **14/14 PASS** | Admin review operations, RBAC, bulk review, CAS, rollback |
| Protection Checks (`git status --short`) | **PASS** | Production untouched; no staging ingestion; all 7 pricing files untouched; no commits/pushes |

---

## 7. Remaining Failures & Next Action

- **Remaining QA Failures**: **0** across all 50 batches, 250 lessons, and 2,500 questions.
- **Pending Authorization**: Local repaired batches (`batch_01`–`batch_50`) have **not** been ingested to staging, committed, or pushed. Awaiting explicit authorization on next steps (e.g., idempotent staging re-ingestion of the repaired batches, commit/push to branch, or Wave 11).
