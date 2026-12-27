# Jifuno Master Question Ingestion — Database Schema Mapping

**Target Environment:** `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, PostgreSQL `17.11.0.018`)  
**Target Table:** `public.questions`  
**Audit Table:** `public.curriculum_import_batches`  
**Script:** `scripts/question-ingestion/master_question_ingestion.ts`

## 1. Live `public.questions` Column Mapping

| `public.questions` Column | PostgreSQL Type | Source JSON Field (v2 Expansion) | Transformation / Rule |
|---|---|---|---|
| `id` | `text` (PK) | `question_id` / `id` | Preserved verbatim (e.g. `JIF-G9-MATH-Q01`); idempotent via `ON CONFLICT (id) DO NOTHING` |
| `grade_id` | `text` (FK → `grades.id`) | `grade` / `grade_id` | Normalized to `grade-1` … `grade-9` |
| `sub_strand_id` | `text` (NOT NULL, FK → `sub_strands.id`) | `(grade, learning_area, strand, sub_strand)` | Resolved strictly against live Staging `578` `public.sub_strands` via verified KICD map; never fabricated |
| `type` | `text` (CHECK enum) | `question_type` / `type` | Allowed: `MULTIPLE_CHOICE`, `SCENARIO`, `TRUE_FALSE`, `FILL_BLANK`, `NUMBER_ENTRY`, `MATCHING`, `ORDERING`. Open-ended v1 (`SHORT_ANSWER`, `APPLICATION_WORD_PROBLEM`) held back (`122` items) |
| `prompt` | `text` (NOT NULL) | `prompt_en` / `prompt` / `question` | Normalized string; verified zero raw LaTeX delimiters |
| `swahili_prompt` | `text` | `prompt_sw` / `swahili_prompt` | Preserved bilingual Kiswahili prompt |
| `story_scenario` | `text` | `scenario_en` / `reading_passage` / `story_scenario` | Populated for `SCENARIO` and comprehension items |
| `swahili_story_scenario` | `text` | `scenario_sw` / `ufahamu` / `swahili_story_scenario` | Populated for bilingual `SCENARIO` and Kiswahili ufahamu items |
| `difficulty` | `text` (CHECK enum) | `difficulty` | Normalized to `EASY`, `MEDIUM`, `HARD` |
| `options` | `jsonb` | `options` | Normalized to `[{"id":"A","text":"..."}]` for `MULTIPLE_CHOICE`, `SCENARIO`, and `ORDERING` |
| `correct_option_id` | `text` | `correct_option_id` / `correct_answer` | Validated against `options[].id` for `MULTIPLE_CHOICE` and `SCENARIO` |
| `correct_boolean` | `boolean` | `correct_boolean` / `correct_answer` | `TRUE`/`FALSE` (`Kweli` → `TRUE`, `Si kweli` → `FALSE`) for `TRUE_FALSE` |
| `matching_pairs` | `jsonb` | `matching_pairs` | Normalized to camelCase `[{"id","leftId","leftText","rightId","rightText"}]` to satisfy `trg_validate_matching_pairs` |
| `correct_order_ids` | `jsonb` | `correct_order_ids` | JSON array of option IDs for `ORDERING` |
| `fill_blank_answers` | `jsonb` | `fill_blank_answers` / `numeric_answer` | JSON array of accepted strings for `FILL_BLANK` and canonical string value for `NUMBER_ENTRY` (e.g. `["7"]`) |
| `blank_template` | `text` | `blank_template` / `prompt` | Populated for `FILL_BLANK` and `NUMBER_ENTRY` |
| `explanation` | `text` | `explanation_en` / `explanation` | English worked explanation |
| `swahili_explanation` | `text` | `explanation_sw` / `swahili_explanation` | Kiswahili worked explanation |
| `hint` | `text` | `hint_en` / `hint` | English scaffold hint |
| `swahili_hint` | `text` | `hint_sw` / `swahili_hint` | Kiswahili scaffold hint |
| `points` | `integer` | `points` | Default `10` |
| `content_status` | `text` | Forced constant | **Always `'DRAFT'`** |
| `verification_status` | `text` | Forced constant | **Always `'UNVERIFIED'`** |
| `review_status` | `text` | Forced constant | **Always `'REVIEW'`** |
| `source_reference` | `text` | `kicd_reference` / `source_reference` | Full KICD curriculum provenance string |
| `metadata` | `jsonb` | Computed provenance + `numericAnswer` | Stores `track`, `batch_id`, `learning_area`, `strand`, `sub_strand`, `mapping_method`, `ingested_by`, plus `numericAnswer: { value, tolerance, unit }` for `NUMBER_ENTRY` |

## 2. `NUMBER_ENTRY` Storage Convention (Verified Against Live Staging)

`public.questions` does **not** have a `correct_number` column. Existing Staging `NUMBER_ENTRY` records store the answer across three fields:
1. `fill_blank_answers`: e.g. `["483000"]`
2. `blank_template`: prompt text
3. `metadata.numericAnswer`: `{"value": 483000, "tolerance": 0, "unit": ""}`

All **12** newly ingested v2 `NUMBER_ENTRY` questions (`JIF-G6/G7/G8/G9-MATH-Q06..Q08`) follow this exact convention and passed post-import verification (`valid_number_entry_count = 12`).

## 3. Audit Trail (`public.curriculum_import_batches`)

- **Record ID:** `8ae051c4-44e7-4f9b-b6aa-70a8795c6099`
- **Framework ID:** `fw-kicd-cbc`
- **Status:** `STAGED`
- **Dry Run:** `false`
- **Summary:** Records `28` batches discovered, `870` read, `122` open-ended held back, `433` duplicates skipped, `285` inserted (`DRAFT`/`UNVERIFIED`/`REVIEW`), `30` quarantined (missing Staging hierarchy), `0` auto-published, `0` auto-verified.
