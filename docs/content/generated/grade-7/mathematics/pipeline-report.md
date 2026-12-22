# Phase 1 Pilot Pipeline Report — Grade 7 Mathematics: Numbers (`OER_SCOPE_ONLY`)

- **Generated At:** 2026-12-07T12:54:44.505605+00:00
- **Status / Governance:** All items saved as `content_status = 'REVIEW'` and `verification_status = 'UNVERIFIED'` (`OER_SCOPE_ONLY`). Zero items published.
- **Totals:** Generated = `120` | Passed = `120` | Rejected = `0` | Duplicates = `0` (checked against all `8523` existing `data/cbe_database.json` prompts + within-batch)

## 1. Per Sub-Strand Counts

| Sub-Strand ID | Title | Generated | Passed | Rejected |
|---|---|---:|---:|---:|
| `substrand-math-g7-numbers-01` | Whole Numbers, Place Value and Rounding | 30 | 30 | 0 |
| `substrand-math-g7-numbers-02` | Factors, Multiples, Prime Factorisation, GCD and LCM | 30 | 30 | 0 |
| `substrand-math-g7-numbers-03` | Operations on Fractions, Decimals and Percentages | 30 | 30 | 0 |
| `substrand-math-g7-numbers-04` | Integers and Operations on the Number Line | 30 | 30 | 0 |

## 2. Rejection Reasons

- None (0 rejected items).

## 3. Type Distribution

| Question Type | Count | Share |
|---|---:|---:|
| `FILL_BLANK` | 12 | 10.0% |
| `MATCHING` | 8 | 6.7% |
| `MULTIPLE_CHOICE` | 48 | 40.0% |
| `NUMBER_ENTRY` | 12 | 10.0% |
| `ORDERING` | 4 | 3.3% |
| `SCENARIO` | 20 | 16.7% |
| `TRUE_FALSE` | 16 | 13.3% |

## 4. Difficulty Distribution

| Difficulty | Count | Share | Target |
|---|---:|---:|---:|
| `EASY` | 48 | 40.0% | 40% |
| `MEDIUM` | 48 | 40.0% | 40% |
| `HARD` | 24 | 20.0% | 20% |

## 5. 10 Randomly Sampled Items with Independent Correctness Check

### Sample 1: `q-math-g7-numbers-01-p1-20` (`TRUE_FALSE` · `MEDIUM` · `substrand-math-g7-numbers-01`)
- **Outcome:** `lo-math-g7-numbers-01-04`
- **Prompt:** True or False: Using BODMAS, 48 / (6 + 2) x 3 equals 18.
- **Correct Answer:** `True`
- **Explanation:** Brackets first: 6 + 2 = 8. Then left to right: 48 / 8 = 6, and 6 x 3 = 18. The statement is True.
- **Independent Verification:** Recomputed value = `True`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 2: `q-math-g7-numbers-04-p1-11` (`NUMBER_ENTRY` · `EASY` · `substrand-math-g7-numbers-04`)
- **Outcome:** `lo-math-g7-numbers-04-02`
- **Prompt:** Evaluate 10 - (-4).
- **Correct Answer:** `14`
- **Explanation:** Subtracting a negative is the same as adding: 10 + 4 = 14.
- **Independent Verification:** Recomputed value = `14`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 3: `q-math-g7-numbers-01-p1-14` (`MULTIPLE_CHOICE` · `MEDIUM` · `substrand-math-g7-numbers-01`)
- **Outcome:** `lo-math-g7-numbers-01-03`
- **Prompt:** Round the Nakuru stadium attendance figure 1,245,600 to the nearest 10,000.
- **Correct Answer:** `1,250,000`
- **Explanation:** Checking the thousands digit in 1,245,600, rounding to the nearest 10,000 gives 1,250,000.
- **Independent Verification:** Recomputed value = `1250000`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 4: `q-math-g7-numbers-04-p1-30` (`NUMBER_ENTRY` · `HARD` · `substrand-math-g7-numbers-04`)
- **Outcome:** `lo-math-g7-numbers-04-04`
- **Prompt:** Evaluate [(-12) x (-5) - 90] / (-6).
- **Correct Answer:** `5`
- **Explanation:** (-12) x (-5) = 60. Then 60 - 90 = -30. Finally (-30) / (-6) = 5.
- **Independent Verification:** Recomputed value = `5`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 5: `q-math-g7-numbers-03-p1-30` (`NUMBER_ENTRY` · `HARD` · `substrand-math-g7-numbers-03`)
- **Outcome:** `lo-math-g7-numbers-03-03`
- **Prompt:** Evaluate (4.8 x 1.25) / 0.5.
- **Correct Answer:** `12`
- **Explanation:** 4.8 x 1.25 = 6.0. Then 6.0 / 0.5 = 12.
- **Independent Verification:** Recomputed value = `12`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 6: `q-math-g7-numbers-01-p1-19` (`SCENARIO` · `MEDIUM` · `substrand-math-g7-numbers-01`)
- **Outcome:** `lo-math-g7-numbers-01-04`
- **Prompt:** Amina bought 15 maths textbooks at KES 450 each and 8 geometry sets at KES 320 each in Thika, receiving a KES 500 discount. How much did Amina pay in total after the discount?
- **Correct Answer:** `KES 8,810`
- **Explanation:** 15 x 450 = 6,750; 8 x 320 = 2,560; total before discount = 9,310; minus 500 = KES 8,810.
- **Independent Verification:** Recomputed value = `8810`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 7: `q-math-g7-numbers-03-p1-23` (`MATCHING` · `MEDIUM` · `substrand-math-g7-numbers-03`)
- **Outcome:** `lo-math-g7-numbers-03-03`
- **Prompt:** Match each decimal to its equivalent fraction in simplest form.
- **Correct Answer:** `0.125->1/8; 0.375->3/8; 0.625->5/8; 0.875->7/8`
- **Explanation:** 1/8=0.125, 3/8=0.375, 5/8=0.625, 7/8=0.875.
- **Independent Verification:** Recomputed value = `0.125->1/8; 0.375->3/8; 0.625->5/8; 0.875->7/8`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 8: `q-math-g7-numbers-02-p1-13` (`MULTIPLE_CHOICE` · `MEDIUM` · `substrand-math-g7-numbers-02`)
- **Outcome:** `lo-math-g7-numbers-02-01`
- **Prompt:** Which number is divisible by 6?
- **Correct Answer:** `738`
- **Explanation:** 738 is even (divisible by 2) and 7 + 3 + 8 = 18 (divisible by 3), so it is divisible by 6.
- **Independent Verification:** Recomputed value = `738`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 9: `q-math-g7-numbers-02-p1-10` (`FILL_BLANK` · `EASY` · `substrand-math-g7-numbers-02`)
- **Outcome:** `lo-math-g7-numbers-02-03`
- **Prompt:** The Greatest Common Divisor (GCD) of 16 and 28 is ____.
- **Correct Answer:** `4`
- **Explanation:** 16 = 2^4 and 28 = 2^2 x 7. Common prime power is 2^2 = 4.
- **Independent Verification:** Recomputed value = `4`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.

### Sample 10: `q-math-g7-numbers-02-p1-09` (`FILL_BLANK` · `EASY` · `substrand-math-g7-numbers-02`)
- **Outcome:** `lo-math-g7-numbers-02-04`
- **Prompt:** The Least Common Multiple (LCM) of 4 and 10 is ____.
- **Correct Answer:** `20`
- **Explanation:** Multiples of 10: 10, 20. 20 is divisible by 4, so LCM(4, 10) = 20.
- **Independent Verification:** Recomputed value = `20`; checker status = `PASS (checker.py + qa_engine_v2)`; unambiguous single answer confirmed.
