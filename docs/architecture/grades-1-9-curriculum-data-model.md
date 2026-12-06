# Phase 1: Configurable Curriculum Data Model (Grades 1–9 & Future Grades)

> **Status**: **PROPOSAL ONLY — NOT APPLIED TO ANY DATABASE**  
> **Branch**: `grades-1-9-scope`  
> **Safety Guarantees**: 100% additive, idempotent SQL (`IF NOT EXISTS` / `ON CONFLICT DO NOTHING`), reversible via dedicated rollback script, zero changes to existing learner IDs (`'grade-3'..'grade-6'`), zero changes to existing auth/XP/coins/hearts/progress rows, and **no hardcoded maximum grade anywhere**.

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  curriculum_frameworks ||--o{ education_stages : "defines"
  curriculum_frameworks ||--o{ grades : "contains"
  education_stages ||--o{ grades : "groups"
  curriculum_frameworks ||--o{ learning_areas : "catalogues"
  grades ||--o{ grade_learning_areas : "offers"
  learning_areas ||--o{ grade_learning_areas : "assigned_to"
  grade_learning_areas ||--o{ strands : "organises"
  strands ||--o{ sub_strands : "breaks_into"
  sub_strands ||--o{ learning_outcomes : "targets"
  curriculum_frameworks ||--o{ competencies : "defines"
  learning_outcomes ||--o{ outcome_competencies : "maps"
  competencies ||--o{ outcome_competencies : "mapped_by"
  grades ||--o{ assessments : "assesses"
  assessments ||--o{ assessment_items : "contains"
  grades ||--o{ projects : "assigns"
  projects ||--o{ learner_project_submissions : "submitted_for"
  grades ||--o{ progression_rules : "rolls_over_from"
  grades ||--o{ learner_grade_history : "recorded_in"
  education_stages ||--o{ stage_completion_records : "completed_at"
  curriculum_frameworks ||--o{ curriculum_import_batches : "imported_into"
  curriculum_import_batches ||--o{ import_audit_log : "audited_by"
```

---

## 2. Migration Files (Proposal Only — Not Applied)

| Order | File | Purpose | Reversible? |
|---|---|---|---|
| 1 | [20261123000001_grades_1_9_curriculum_core.sql](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/supabase/migrations/20261123000001_grades_1_9_curriculum_core.sql) | Creates `curriculum_frameworks`, `education_stages`, `grades`, `learning_areas`, `grade_learning_areas`, `strands`, `sub_strands`, `learning_outcomes`, `competencies`, `outcome_competencies`, `progression_rules`, hot-path indexes, full RLS, and structural seeds (KICD CBC/CBE framework, 3 stages, Grades 1–9, progression rules `1->2..8->9`). Zero unverified KICD outcomes invented. | Yes |
| 2 | [20261123000002_grades_1_9_assessments_projects_imports.sql](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/supabase/migrations/20261123000002_grades_1_9_assessments_projects_imports.sql) | Creates `assessments`, `assessment_items`, `projects`, `learner_project_submissions`, `learner_grade_history`, `stage_completion_records`, `curriculum_import_batches`, `import_audit_log`, hot-path indexes, and full RLS. | Yes |
| 3 | [20261123000003_grades_1_9_remove_hardcoded_checks.sql](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/supabase/migrations/20261123000003_grades_1_9_remove_hardcoded_checks.sql) | Drops `telegram_subscribers_grade_id_check` (`3..6`), adds `NOT VALID` FK to `public.grades(id)` on `telegram_subscribers` & `profiles`, adds nullable `learning_outcome_id`/`source_reference`/`verification_status` to `questions`, widens `chk_valid_question_type` to all 12 client question types, and replaces hardcoded `CASE 'grade-3'..'grade-6'` in `recommend_next_lesson()`. | Yes |
| R | [20261123_grades_1_9_rollback.sql](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/supabase/migrations/rollbacks/20261123_grades_1_9_rollback.sql) | Drops constraints/columns from migration 3 and drops all 19 new tables in reverse dependency order without touching existing learner/auth/progress/billing tables. | — |

---

## 3. Key Design Guarantees

1. **No Hardcoded Maximum Grade**: `grades.grade_number CHECK (grade_number >= 1)` has **no upper limit**. Adding Grade 10 (Senior School) or a future curriculum framework requires inserting rows into `curriculum_frameworks`, `education_stages`, `grades`, and `progression_rules` — **zero code or schema changes**.
2. **Citation & Verification Enforcement at DB Level**: `strands`, `sub_strands`, and `learning_outcomes` carry DB `CHECK` constraints (`chk_*_published_requires_verified`) so **no row can enter `PUBLISHED` unless `verification_status = 'VERIFIED'` AND `source_reference` is non-empty**.
3. **Zero ID Mutation on Existing Data**: `grades.id` retains canonical strings `'grade-3'`, `'grade-4'`, `'grade-5'`, `'grade-6'` (alongside `'grade-1'`, `'grade-2'`, `'grade-7'`, `'grade-8'`, `'grade-9'`). Existing `profiles.grade_id`, `questions.grade_id`, `telegram_subscribers.grade_id`, `attempts`, `skill_mastery`, and `lesson_progress` rows remain 100% intact.
4. **Row Level Security Matrix**:
   - **Public / Authenticated learners**: `SELECT` active reference rows (`curriculum_frameworks`, `education_stages`, `grades`, `learning_areas`, `grade_learning_areas`, `competencies`) and `PUBLISHED`-only rows of `strands`, `sub_strands`, `learning_outcomes`, `assessments`, `projects`. Zero write access.
   - **Learner / Linked Parent (`is_parent_of`)**: `SELECT` (and scoped learner/parent updates) on `learner_project_submissions`, `learner_grade_history`, and `stage_completion_records` for own/linked learner only.
   - **Admin (`has_admin_role(ARRAY['super_admin','content_editor'])`)**: Full CRUD on curriculum, review queues, `curriculum_import_batches`, and `import_audit_log`; `super_admin` only on `progression_rules`.

---

## 4. Zero-Data-Loss Backfill Plan (Dry-Run First)

- Script: [scripts/backfill_grades_1_9_curriculum.ts](file:///C:/Users/Aranza/.gemini/antigravity/scratch/jifuno/scripts/backfill_grades_1_9_curriculum.ts)
- **Default mode**: `--dry-run` (read-only; prints exact counts of learning areas, strands, sub-strands, learning outcomes, quarantined orphan rows, and duplicate prompts without mutating any file or database).
- **ID Preservation**: Uses existing IDs from `data/cbe_database.json` verbatim (`la-*`, `strand-*`, `sub-*`, `lo-*`) so existing `questions.sub_strand_id` and `skill_mastery` references stay valid without rewriting foreign keys.
- **Verification Safety**: Backfilled legacy rows land with `verification_status = 'NEEDS_REVIEW'` and `content_status = 'REVIEW'` (never silently marked `VERIFIED`) until KICD source citations are attached in Phase 2.

---

## 5. Per-Migration Test Plan (Before Production Apply)

Run ONLY against a disposable Supabase branch or local Postgres copy:

1. **Before Snapshot**: Record `COUNT(*)` and checksums for `profiles`, `questions`, `attempts`, `skill_mastery`, `lesson_progress`, `review_queue`, `telegram_subscribers`, `subscriptions`.
2. **Apply Migrations 1 -> 2 -> 3**: Verify clean execution, then **re-run all 3 migrations a second time** to prove 100% idempotency.
3. **Constraint & Citation Enforcement Tests**:
   - Confirm inserting `'grade-1'`, `'grade-9'`, and `'grade-10'` succeeds.
   - Confirm inserting a `strand` or `learning_outcome` with `content_status = 'PUBLISHED'` and `verification_status = 'UNVERIFIED'` fails with `chk_*_published_requires_verified`.
   - Confirm inserting a `telegram_subscribers` row with `grade_id = 'grade-9'` succeeds and `grade_id = 'grade-999'` fails FK.
4. **RLS Tests**:
   - Anonymous user: can read active `grades` and `PUBLISHED` strands; cannot read `DRAFT` rows or write to any table.
   - Learner A: can read/submit own `learner_project_submissions`; cannot read Learner B's submissions, grade history, or stage completion records.
   - Parent of Learner A: can read Learner A's history/submissions/stage completion; cannot read Learner B's.
   - `content_editor`: can stage/review `curriculum_import_batches` and `strands`; cannot alter `progression_rules` (`super_admin` only).
5. **Rollback Test**: Execute `rollbacks/20261123_grades_1_9_rollback.sql`, then verify before/after `COUNT(*)` on all pre-existing tables matches 100%.
