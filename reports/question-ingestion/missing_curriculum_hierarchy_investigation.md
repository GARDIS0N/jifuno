# Jifuno Staging — Missing Curriculum Hierarchy Investigation

**Date:** `2026-12-27`  
**Target Environment:** `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`)  
**Production Environment (`gvddvgscydjzpqffwxrn`):** **UNTOUCHED (READ-ONLY)**

## 1. Findings Before Migration

Inspecting live Staging tables (`learning_areas`, `grade_learning_areas`, `strands`, `sub_strands`) confirmed two genuinely missing KICD hierarchies responsible for all `30` quarantined v2 questions:

### Gap 1 — Grade 1 Christian Religious Education (`JIF-G1-CRE-CREATION-BATCH-001`, 15 questions)
- **Observed in Staging:** `grade-1` had 5 learning areas (`la-math-g1`, `la-english-g1`, `la-kiswahili-g1`, `la-env-g1`, `la-creative-g1` at `display_order` 1–5) and **0** CRE learning areas, strands, or sub-strands. By contrast, Grades 3–6 already had `la-g3-cre`, `la-cre-g4`, `la-cre-g5`, and `la-cre-g6` (`icon_key = 'church'`).
- **Curriculum Evidence:** Official KICD Volume 3 Curriculum Designs (September 2017) & 2024 Rationalized Grade 1 CRE design (`1.0 Creation` → `1.1 Self-Awareness`, `1.2 My Family`, `1.3 Creation of Plants and Animals`).
- **Seeded Staging Hierarchy (All `DRAFT`/`UNVERIFIED`, `religious_stream = 'CRE'`):**
  - `learning_areas`: `la-cre-g1` (`LA-CRE-G1`, `Christian Religious Education`)
  - `grade_learning_areas`: `gla-la-cre-g1` (`grade-1`, `display_order = 6`, `is_compulsory = false`)
  - `strands`: `strand-cre-g1-creation` (`CRE-G1-STR-01`, `kicd_code = '1.0'`, `Creation`)
  - `sub_strands`:
    - `substrand-cre-g1-creation-01` (`1.1 Self-Awareness`) — 5 questions
    - `substrand-cre-g1-creation-02` (`1.2 My Family`) — 5 questions
    - `substrand-cre-g1-creation-03` (`1.3 Creation of Plants and Animals`) — 5 questions

### Gap 2 — Grade 7 Social Studies `1.0 Personal Development / 1.1 Self Exploration` (`JIF-G7-SS-PERSONAL-DEV-BATCH-001`, 15 questions)
- **Observed in Staging:** `la-social-g7` / `gla-la-social-g7` existed with 3 strands (`People and Population`, `Natural and Historic Built Environments`, `Political Developments and Governance` at `display_order` 1–3, 6 sub-strands), but lacked `1.0 Personal Development` / `1.1 Self Exploration`.
- **Curriculum Evidence:** `SRC-G7-SS` (2024 Rationalized Grade 7 Social Studies scheme of work mirror; explicitly flagged `UNVERIFIED` pending official KICD PDF verification).
- **Seeded Staging Hierarchy (All `DRAFT`/`UNVERIFIED`, preserving existing strands 1–3 untouched):**
  - `strands`: `strand-social-g7-personal-development` (`SOC-G7-STR-04`, `kicd_code = '1.0'`, `Personal Development`, `display_order = 4`)
  - `sub_strands`: `substrand-social-g7-personal-development-01` (`1.1 Self Exploration`) — 15 questions

## 2. Migration & Rollback Artifacts

- **Staging Migration:** `supabase/migrations/20261227195500_staging_seed_g1_cre_and_g7_ss_personal_dev.sql` (applied to `hmbpethyexejjvvizqpo` only; `strands`: `250 → 252`, `sub_strands`: `578 → 582`).
- **Reversible Rollback:** `reports/question-ingestion/staging_curriculum_seed_rollback.sql`.
