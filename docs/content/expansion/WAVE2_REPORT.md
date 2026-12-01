# JIFUNO — WAVE 2 CURRICULUM EXPANSION REPORT (`WAVE2_REPORT.md`)

- **Date:** 2026-11-29
- **Branch:** `feat/wave2-curriculum-expansion` (uncommitted working-tree changes & all 7 pricing files preserved untouched; no commit/push/merge/deploy performed)
- **Target Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) — production (`gvddvgscydjzpqffwxrn`) untouched
- **Governance Status:** All **`68`** staged lessons remain strictly in **`PENDING_ADMIN_REVIEW`** (`0` approved, `0` published, `0` visible to learners or anonymous clients).

---

## 1. Cumulative Production, QA & Staging Counts

| Metric | Pilot (Phase H.2) | Wave 1 Added | Wave 2 Added | Live Staging Total |
| :--- | :---: | :---: | :---: | :---: |
| **Lessons Generated** | 18 | 25 | **25** | **68** |
| **Questions Generated** | 54 | 250 | **250** | **554** |
| **Lessons Passing 12-Dim QA** | 18 / 18 | 25 / 25 | **25 / 25** | **68 / 68** |
| **Questions Passing QA** | 54 / 54 | 250 / 250 | **250 / 250** | **554 / 554** |
| **Math Oracles Recomputed Exact** | 54 / 54 | 100 / 100 | **150 / 150** | **304 / 304** |
| **Ingested into Staging (Idempotent)** | 18 | 25 | **25** | **68** |
| **Status: `PENDING_ADMIN_REVIEW`** | 18 | 25 | **25** | **68** |
| **Status: `APPROVED` / `PUBLISHED`** | 0 / 0 | 0 / 0 | **0 / 0** | **0 / 0** |
| **Learner / Anon Visibility** | 0 | 0 | **0** | **0** |

*Idempotency Verification:* `npx tsx scripts/content/ingest_expansion_to_staging.ts --execute` was executed twice consecutively; both runs reported `50/50` expansion lessons upserted with live `content_review_items` count unchanged at **`68`** (`0` duplicate rows).

---

## 2. Wave 2 Batch Breakdown (5 Parallel Batches, 25 Lessons, 250 Questions)

| Batch File | Grade(s) | Verification Status | Learning Areas & Sub-Strands Covered | Lessons | Questions | Math Oracles |
| :--- | :---: | :--- | :--- | :---: | :---: | :---: |
| `batch_06_grade7_math_numbers_kicd_verified.json` | Grade 7 | `KICD_VERIFIED` | Mathematics: `1.2 Factors`, `1.3 Fractions`, `1.4 Decimals`, `1.5 Squares & Square Roots` | 4 | 40 | `40 / 40` |
| `batch_07_grade7_math_algebra_meas1_kicd_verified.json` | Grade 7 | `KICD_VERIFIED` | Mathematics: `2.2 Linear Equations`, `2.3 Linear Inequalities`, `3.1 Pythagorean Relationship`, `3.2 Length` | 4 | 40 | `40 / 40` |
| `batch_08_grade7_math_meas2_geom_kicd_verified.json` | Grade 7 | `KICD_VERIFIED` | Mathematics: `3.3 Area`, `3.4 Volume & Capacity`, `3.5 Time, Distance & Speed`, `3.6 Temperature`, `4.2 Geometrical Constructions` | 5 | 50 | `50 / 50` |
| `batch_09_grades3_4_expansion_backfilled.json` | Grades 3–4 | `BACKFILLED_UNVERIFIED_CITATION` | G3: Creative Activities, English Narrative, Environmental Weather; G4: Math Fractions, Agriculture & Nutrition, Creative Activities | 6 | 60 | `10 / 10` |
| `batch_10_grades5_6_expansion_backfilled.json` | Grades 5–6 | `BACKFILLED_UNVERIFIED_CITATION` | G5: Kiswahili (`Ngeli U-I`), Science Flowering Plants, Creative Arts & Sports; G6: Math Whole Numbers/Roman Numerals, Social Studies Eastern Africa, Science Plant Reproduction | 6 | 60 | `10 / 10` |

**Milestone Achieved:** All **18 / 18 Grade 7 Mathematics `KICD_VERIFIED` sub-strands** now have full deepened lesson structures + 10 independently recomputed multi-format questions (`180` expansion questions + `54` pilot questions).

---

## 3. Live Staging Database Breakdown by Grade & Source Verification

- **Live `content_review_items` Total:** **`68`** (`{"PENDING_ADMIN_REVIEW": 68}`)
  - `grade-7`: **`36`** lessons (`18` pilot + `18` deepened expansion — **`100% KICD_VERIFIED`**, `scope_status = 'CROSS_REFERENCED_SCOPE'`)
  - `grade-3`: **`8`** lessons (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-4`: **`8`** lessons (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-5`: **`8`** lessons (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
  - `grade-6`: **`8`** lessons (`BACKFILLED_UNVERIFIED_CITATION`, `scope_status = 'UNVERIFIED'`)
- **Learning Areas Represented (9 distinct areas):** Mathematics / Mathematical Activities, English Language / Activities, Kiswahili / Activities, Science & Technology, Environmental Activities, Social Studies, Agriculture & Nutrition, Creative Activities, Creative Arts and Sports.

---

## 4. Admin Review Readiness & Test Results

All admin review capabilities (viewing lessons/questions, learner preview, editing with version snapshots, individual/bulk approve & reject with meaningful reason validation, reviewer identity/timestamps, provenance badges, and strict `content_admin` publish lock) are verified by automated suites:

| Test Suite | Result |
| :--- | :---: |
| `test/content-expansion-pipeline.test.ts` (12-dim QA, provenance guard, duplicate detector, live staging `50/50`, `0` leaks) | **6 / 6 PASS** |
| `npm run test:phase-h5` (Grades 1–9 inventory `1,366` + `212` queue + `0` learner/anon leaks) | **6 / 6 PASS** |
| `npm run test:phase-h4` (Grade 7 learner delivery gate, server-side grading, `0` leaks) | **6 / 6 PASS** |
| `npm run test:phase-h3` (Admin review RBAC, `content_admin` publish block, optimistic locking, sanitized errors) | **14 / 14 PASS** |
| **Total** | **32 / 32 PASS (0 failures)** |

---

## 5. Remaining Curriculum Gaps & Blockers

From [content-expansion-manifest.json](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/docs/content/expansion/content-expansion-manifest.json) (`907` unique sub-strands across Grades 1–9):
- **Completed Deepened Sub-Strands:** `50` (`18/18` Grade 7 Math `KICD_VERIFIED` + `32` Grades 3–6 `BACKFILLED_UNVERIFIED_CITATION`)
- **Pilot-Only Sub-Strands Remaining:** `0`
- **Remaining Backfilled Sub-Strands Ready for Wave 3+ (Grades 3–6):** `328`
- **Blocked — Missing Official KICD Outcomes (`OER_SCOPE_ONLY` / `UNVERIFIED`):** `529` sub-strands across **Grades 1, 2, 7 (non-Math), 8, and 9** (plus SNE & Grade 9 CRE/Arabic), linked to the **`212` acquisition queue items** already tracked in staging `curriculum_acquisition_queue`. Official KICD curriculum design PDFs must be acquired and extracted before generating `KICD_VERIFIED` lessons for those areas.
