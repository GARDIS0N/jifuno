# Jifuno Grades 1–9 Scope Expansion — Phase 0 Discovery & Audit Report

> **Mode**: Read-Only Audit (zero code, migration, env, or production data changes)  
> **Repo**: `GARDIS0N/jifuno` (local checkout `redesign/foundation` @ `2d7e4fc`)  
> **Target Scope**: Kenyan CBC/CBE **Grades 1–9** — Lower Primary (1–3), Upper Primary (4–6), Junior School (7–9), driven by configurable database records with **no hardcoded maximum grade**.  
> **Audit Date**: 2026-11-23

---

## Executive Summary

Jifuno is currently engineered end-to-end for **Grades 3–6 only**. Expanding to configurable **Grades 1–9** (Lower Primary 1–3, Upper Primary 4–6, Junior School 7–9) without breaking existing learners requires removing hardcoded `3..6` constraints across five layers:

1. **Database & SQL**: One live `CHECK` constraint (`telegram_subscribers_grade_id_check`) and one RPC (`recommend_next_lesson`) hardcode `grade-3..grade-6`. More fundamentally, curriculum entities (`frameworks`, `stages`, `grades`, `learning_areas`, `strands`, `sub_strands`, `learning_outcomes`, `competencies`, `assessments`, `projects`, `progression_rules`) do **not** yet exist as relational tables in Supabase — curriculum currently lives in bundled TypeScript/JSON files.
2. **Server, AI & Telegram Bot**: Explicit allowlists (`['grade-3', 'grade-4', 'grade-5', 'grade-6']`) and numeric clamps (`Math.min(Math.max(grade, 3), 6)`) block Grades 1, 2, 7, 8, and 9 in `server/apiRouter.ts`, `server/cbeDb.ts`, `server/ai/qualityGate.ts`, and `bot/*`.
3. **Client Theme, Mascot & UI Layer**: `GradeTheme = '3' | '4' | '5' | '6'`, `normalizeGrade()`, `GRADE_UI_TOKENS`, `GRADE_STYLES`, `index.html` anti-flash script, `Buddy` mappings, and `LearningPathView` skins assume exactly 4 grades.
4. **Content Coverage**: Grades **1, 2, 7, 8, and 9 have 0 lessons and 0 questions**. Even within Grades 3–6, out of **8,746** questions in `data/cbe_database.json`, only **250** are `PUBLISHED` (all in Grade 4 + 4 orphans) while **8,496** remain in `REVIEW`.
5. **Live Supabase Drift Note**: Live Supabase could **not** be queried directly during this read-only audit (no `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` in `.env` and offline DNS). Database findings below come from all 27 SQL files in `supabase/migrations/` (including `20261028_live_objects_snapshot.sql`), `health-report.md`, and `data/cbe_database.json`.

---

## Section A: Hardcoded Grade Assumptions

### A.1 Database, SQL & Edge Functions

| File | Line(s) | Current Behaviour | Proposed Replacement |
|---|---|---|---|
| `supabase/migrations/20261028_live_objects_snapshot.sql` | L175 | `telegram_subscribers_grade_id_check`: `CHECK ((grade_id = ANY (ARRAY['grade-3','grade-4','grade-5','grade-6'])))` | Drop enum-style CHECK; replace with FK `grade_id REFERENCES public.grades(id)`. |
| `supabase/migrations/20261011_03_learning_engine.sql` & `20261028_live_objects_snapshot.sql` | L203–206 / L780–807 | `recommend_next_lesson()` defaults to `'grade-4'` and uses `CASE p_grade_id WHEN 'grade-3' ... WHEN 'grade-6'` hardcoded starter quest IDs. | Look up first active lesson/quest for `p_grade_id` from relational curriculum tables ordered by `display_order`. |
| `supabase/migrations/20261028_live_objects_snapshot.sql` | L97 | `chk_valid_question_type` restricts `questions.type` to 8 types (missing `NUMBER_ENTRY`, `READING_COMPREHENSION`, `WORD_BUILDER`, `KENYAN_MONEY` used by client). | Expand allowed types or back by a configurable `question_types` lookup table. |
| `supabase/functions/check-answer/index.ts`, `nightly-maintenance/index.ts`, `weekly-summary/index.ts` | — | Zero hardcoded grade arrays found (grade-agnostic). | Preserve; ensure summary payloads include `grade_id` & `stage_key` from `grades`. |

### A.2 Server, API, AI Generation & Telegram Bot

| File | Line(s) | Current Behaviour | Proposed Replacement |
|---|---|---|---|
| `server/apiRouter.ts` | L1152, L1225 | Validates `gradeId` against hardcoded `['grade-3', 'grade-4', 'grade-5', 'grade-6']`. | Validate against active `grades` table/cache (`isActiveGradeId(gradeId)`). |
| `server/cbeDb.ts` | L126, L140, L1872 | `allowedGrades = ['grade-3', 'grade-4', 'grade-5', 'grade-6']`; seeds only 4 grades. | Load active grades from DB (`grades` ordered by `display_order`); seed configurable fallback list. |
| `server/ai/qualityGate.ts` | L174 | `const validGrades = ['grade-3', 'grade-4', 'grade-5', 'grade-6']`. | Validate against active `grades` records + require verified `learning_outcome_id`. |
| `server/ai/contentGapDetector.ts` | L4, L32, L91 | Scans static `ALL_CURRICULUM_GRADES` (Grades 3–6 only). | Query relational `grades -> grade_learning_areas -> strands -> sub_strands` filtered by `active = true`. |
| `bot/types.ts` | L10, L52–66 | `gradeNumberToGradeId` clamps `Math.min(Math.max(grade, 3), 6)`; `gradeIdToGradeNumber` rejects outside `3..6`. | Resolve grade numbers dynamically against active `grades` records (no min/max clamp). |
| `bot/questionSelector.ts` | L38–79, L100 | `FALLBACK_CBC_QUESTIONS` has keys `3..6`; clamps `grade` to `3..6`. | Query `public.questions` by any active `grade_id` (`content_status = 'PUBLISHED'`); graceful "no published questions yet" reply when empty. |
| `bot/telegramBot.ts` | L11, L91, L135 | `/grade 3-6` help copy and command validation only list Grades 3–6. | Generate `/grade` command list dynamically from active `grades` grouped by `education_stages`. |
| `bot/dailyQuiz.ts`, `bot/telegramDb.ts` | L13 / L112 | Docs/grouping assume `'grade-3'..'grade-6'`. | Group dynamically by `subscriber.grade_id` from active `grades`. |

### A.3 Client Application, Themes, Mascots & Onboarding

| File | Line(s) | Current Behaviour | Proposed Replacement |
|---|---|---|---|
| `index.html` | L6–7, L17, L23, L34 | Title/meta say `Grades 3–6`; anti-flash script regex `/^[3-6]$/` and `['3','4','5','6']`. | Update copy to `Grades 1–9`; anti-flash script accepts any positive integer grade/slug (`data-grade` + `data-stage`). |
| `src/utils/themeManager.ts` | L11, L21–42, L50, L70–75, L143 | `export type GradeTheme = '3' \| '4' \| '5' \| '6'`; `normalizeGrade()` matches only `[3-6]` and falls back to `'3'`. | Widen `GradeTheme` to string/theme_key backed by `grades.theme_key` + stage fallback (`lower_primary`, `upper_primary`, `junior_school`). |
| `src/utils/gradeStyles.ts` | L37–381 | `GRADE_STYLES` and `GRADE_UI_TOKENS` keyed strictly by `'3' \| '4' \| '5' \| '6'`. | Key by `theme_key` (with per-grade identities for 1–9 and stage-level fallback for any future Grade 10+). |
| `src/index.css` | `[data-grade="3".."6"]` | CSS custom properties defined only for `data-grade="3".."6"`. | Add tokens for `1, 2, 7, 8, 9` plus `[data-stage="lower_primary" | "upper_primary" | "junior_school"]` defaults. |
| `src/components/mascot/buddies/types.ts` | L3, L75–80 | `getBuddyForGrade()` maps only `3..6` (`duma`, `sungura`, `twiga`, `tai`). | Map via `grades.mascot_key` or stage-aware buddy registry so Grades 1–2 and 7–9 have distinct age-appropriate companions. |
| `src/components/onboarding/OnboardingFlow.tsx` & `GradeStep.tsx` | L65–95 | Hardcoded 4-grade cards with `levelGroup: 'Lower Primary' / 'Upper Primary'`. | Render grades dynamically from API/DB grouped by `education_stages` (Lower Primary 1–3, Upper Primary 4–6, Junior School 7–9). |
| `src/components/path/LearningPathView.tsx` | L280–288 | `if (grade === '3') ... else if (grade === '6')` skin switch. | Resolve home experience by `grade.stage_key` + `grade.theme_key` (no hardcoded grade number chain). |
| `src/utils/lessonStateMachine.ts` | `getQuestionCountForGrade` | Hardcoded switch `3->5, 4->6, 5->8, 6->10`. | Read `questions_per_lesson` from grade/stage config (e.g. Lower Primary 5, Upper Primary 6–8, Junior School 10–12). |
| `src/services/questsService.ts` | Weekly challenges & Class League | Checks `gradeNum === '5' \|\| gradeNum === '6'`. | Gate by `stage_key` / feature flags on `grades` (e.g. `supports_weekly_challenges`, `supports_class_league` for Upper Primary 5–6 & Junior School 7–9). |
| `src/services/shopCatalog.ts` | `getCrewStatus` | Hardcodes crew unlock order `3, 4, 5, 6`. | Derive crew unlock order from `grades.display_order`. |
| `src/services/placementQuestions.ts` | Quick check curation | Assumes `grade-3..grade-6` exist in static curriculum. | Query/load quick-check items by `grade_id` with graceful fallback when a grade's items are still in `DRAFT`. |
| `src/components/student/MeProfileView.tsx` & `ParentDashboard.tsx` | Grade selector & `SUBJECT_CATALOG` | Hardcodes 4 grade options and Grade 4 `SUBJECT_CATALOG` fallback. | Fetch active `grades` and `grade_learning_areas` dynamically for each child's grade. |
| `src/types/subscription.ts` | L151, L161, L211 | Copy references `Grades 3-6`. | Update copy to dynamic/configurable `Grades 1–9` CBC scope. |

### A.4 Content Packs, Scripts, Config, Metadata & Tests

| File | Line(s) | Current Behaviour | Proposed Replacement |
|---|---|---|---|
| `public/content/packs/v1/manifest.json` | L3–8 | Hardcodes `"grades": ["grade-3","grade-4","grade-5","grade-6"]`, `"totalPacks": 4`. | Generate manifest dynamically from published grade packs. |
| `public/manifest.webmanifest` | L4 | Description says `(Grades 3–6)`. | Update to `(Grades 1–9)` CBC/CBE. |
| `twa-manifest.json` | L1–44 | Clean (no hardcoded grade range in manifest fields). | Verify Play Store listing copy & screenshots in `store-assets/` before release. |
| `src/data/cbc/schema.json` | L7, L13 | `"grade": { "type": "integer", "enum": [3, 4, 5, 6] }`. | Replace enum with `"type": "integer", "minimum": 1` (no upper cap). |
| `scripts/validate_cbc_data.ts` | L34, L75 | Checks `![3, 4, 5, 6].includes(...)`. | Validate against configured `grades` registry (`grade >= 1`). |
| `scripts/seed_supabase_questions.ts` | L178 | Loops `['grade-3','grade-4','grade-5','grade-6']`. | Loop dynamically over discovered/configured grades. |
| `test/*.test.ts` (12+ files) | e.g. `contrast-tokens`, `onboarding-chapters`, `telegram-bot`, `world-class-redesign` | Loop over `['3','4','5','6']` or `['grade-3'..'grade-6']`. | Parameterise from active grades config + add CI check failing on hardcoded max-grade constants. |

---

## Section B: Database Audit

### B.1 Live Supabase vs Repo Drift (Explicit Disclosure)
- **Live Supabase query status**: **Not queried directly** (read-only local environment has no `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` in `.env`, and outbound DNS to external hosts is restricted).
- **Documented historical drift observed in repo migrations**:
  - `20261028_live_objects_snapshot.sql` and `20261105000001_baseline_live_schema_gaps.sql` were previously created to capture objects that existed in live Supabase before repo migrations.
  - **Duplicate/parallel table pairs exist across migrations** (must be reconciled against live Supabase before Phase 1 apply):
    - `public.admin_audit_log` (`20261105000001`) vs `public.admin_audit_logs` (`20261119000001`)
    - `public.family_rewards` (`20261105000001`) vs `public.parent_rewards` (`20261119000003`)
    - `public.reports` (`20261011_02`) vs `public.problem_reports` (`20261119000004`)
    - `public.mpesa_payments` (`20261105000001`) vs `public.payment_transactions` (`20261022000001`)
    - `public.subscriptions` (`20261022000002`) vs `public.server_subscriptions` (`20261108000001`)
  - `health-report.md` (2026-11-18, static only) and `scripts/health_known_gaps.json` currently report **0 unmigrated code references**, but a live `pg_catalog` diff against Supabase project `"jifuno"` is required before any Phase 1 migration is applied.

### B.2 Existing Tables, Columns, Constraints, Policies & RPCs Touching Curriculum / Grade / Progress

| Table / Object | Key Grade / Curriculum Columns | Constraints / Indexes | RLS & RPC Notes |
|---|---|---|---|
| `public.profiles` | `grade_id TEXT`, `role`, `religious_stream` | `profiles_role_check`, `profiles_religious_stream_check`; no FK on `grade_id` | RLS: learner own row, `is_parent_of(id)`, `is_admin()`; trigger `protect_profile_privileged_columns`. |
| `public.questions` | `grade_id`, `sub_strand_id`, `type`, `content_status` | `chk_valid_question_type` (8 types), `chk_prompt_not_empty`, `chk_mcq_options_count`, `chk_true_false_boolean`, `chk_fill_blank_answers`, `chk_matching_pairs_count`; triggers `validate_question_integrity`, `validate_matching_pairs_integrity` | RLS: public/auth read published, admin write; RPC `admin_set_question_status`. |
| `public.attempts` | `learner_id`, `question_id`, `is_correct` | Indexed by learner/question | Trigger `handle_attempt_review_queue`, `handle_attempt_stats`. |
| `public.skill_mastery` | `learner_id`, `learning_area_id`, `skill_id`, `mastery_percentage`, `status`, `mastery_stage` | `mastery_percentage 0..100`, `status IN (NEEDS_PRACTICE..EXCEEDING)`, `mastery_stage IN (NOT_STARTED..MASTERED)` | Used by `parent_get_child_subject_progress`. |
| `public.lesson_progress` | `learner_id`, `lesson_id`, `score_percentage`, `stars` | `score_percentage 0..100`, `stars 0..3` | Learner/parent/admin RLS. |
| `public.review_queue` | `learner_id`, `question_id`, `interval_days`, `status` | `interval_days IN (1,3,7)`, `status IN (PENDING,COMPLETED,EXPIRED)` | RPC `process_review_result`. |
| `public.weekly_learner_summaries` | `learner_id`, `strands` / summary JSON | RLS enabled | RPC `run_weekly_summaries`. |
| `public.ai_question_candidates` & `ai_generation_runs` | `grade_id`, `learning_area_id`, `sub_strand_id`, `status` | `status IN (PENDING_REVIEW,APPROVED,REJECTED,PUBLISHED,ARCHIVED)` | RPC `publish_ai_candidate_question`, locks. |
| `public.telegram_subscribers` & `telegram_polls` | `grade_id` | **BLOCKER**: `CHECK (grade_id = ANY (ARRAY['grade-3','grade-4','grade-5','grade-6']))` | RPCs `pick_telegram_question`, `record_telegram_answer`. |
| `public.parent_controls`, `parent_child_links`, `parent_rewards`, `family_rewards`, `admin_roles`, `admin_audit_log(s)`, `reports`, `problem_reports`, `subscriptions`, `server_subscriptions`, `mpesa_payments`, `payment_transactions` | Auth, billing, parent/admin ops | Preserved untouched in Phase 1 | Preserve all existing RLS & RPCs (`is_parent_of`, `has_admin_role`, `delete_learner_data`, `merge_anonymous_progress`). |

### B.3 Local Snapshot (`data/cbe_database.json`) Row Counts & Data Hygiene
- **Row counts**: `users`: 231, `students`: 228, `parents`: 1, `teachers`: 1, `classes`: 1, `grades`: 4 (`grade-3..grade-6`), `learningAreas`: 38, `strands`: 142, `subStrands`: 360, `learningOutcomes`: 578, `lessons`: 714, `missions`: 716, `questions`: **8,746**, `sessionResults`: 219, `subscriptions`: 16, `paymentTransactions`: 33.
- **Data hygiene issues detected**:
  - **218 duplicate `(grade + prompt)` questions** inside `data/cbe_database.json`.
  - **5 orphan questions** whose `subStrandId` does not exist in `subStrands` (4 `PUBLISHED`, 1 `REVIEW`).
  - **246 questions** missing explicit `gradeId` (relying on `subStrandId` inference).
- **Missing relational curriculum tables**: No SQL tables exist yet for `curriculum_frameworks`, `education_stages`, `grades`, `learning_areas`, `grade_learning_areas`, `strands`, `sub_strands`, `learning_outcomes`, `competencies`, `assessments`, `assessment_items`, `projects`, `progression_rules`, `stage_completion_records`, or `curriculum_import_batches`.

---

## Section C: Content Audit (Grades 1–9 Coverage Matrix)

*Sources audited: `data/cbe_database.json` (authoritative local bank: 8,746 questions), `src/data/curriculum/` (716 missions across 4 grades), `public/content/packs/v1/` (1,488 / 2,354 / 2,448 / 2,448 offline pack questions), and `src/data/cbc/` (Grade 4 Math seed: 5 lessons / 5 questions marked `TODO_KICD`; 6 draft Kenyan questions).*

| Stage | Grade | Learning Areas | Lessons / Missions | Questions (`PUBLISHED`) | Questions (`REVIEW`) | Questions (`DRAFT`) | Assessments | Projects / Tasks | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| Lower Primary | **Grade 1** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **GAP (Not built)** |
| Lower Primary | **Grade 2** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **GAP (Not built)** |
| Lower Primary | **Grade 3** | 8 | 124 | 0 | 1,488 | 0 | 0 | 0 | All in `REVIEW` (0 published) |
| Upper Primary | **Grade 4** | 10 | 184 | **245** | 1,912 | 6* | 0 | 0 | Partial publish (Math 234, Sci 7, Kisw 4) |
| Upper Primary | **Grade 5** | 10 | 204 | 0 | 2,448 | 0 | 0 | 0 | All in `REVIEW` (0 published) |
| Upper Primary | **Grade 6** | 10 | 204 | 0 | 2,448 | 0 | 0 | 0 | All in `REVIEW` (0 published) |
| Junior School | **Grade 7** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **GAP (Not built)** |
| Junior School | **Grade 8** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **GAP (Not built)** |
| Junior School | **Grade 9** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | **GAP (Not built)** |
| Unmapped | **Orphans** | — | 0 | 4 | 1 | 0 | 0 | 0 | 5 orphan `subStrandId` rows |
| **TOTAL** | **1–9** | **38** | **716** | **250**† | **8,496** | **6*** | **0** | **0** | **5 of 9 grades empty; 0 assessments/projects** |

*\*`src/data/cbc/draft-kenyan-questions.json` holds 6 draft items + `grade4-mathematics.seed.json` holds 5 `TODO_KICD` seed items. †Total `PUBLISHED` in `data/cbe_database.json` is 250 (245 mapped to G4 + 4 orphans + 1 uncategorised).*

### Grade 3–6 Per-Learning-Area Breakdown (`data/cbe_database.json`)
- **Grade 3 (8 areas, 124 lessons, 1,488 `REVIEW`, 0 `PUBLISHED`)**: Mathematical Activities (22 / 264), English Language Activities (20 / 240), Kiswahili Language Activities (20 / 240), Environmental Activities (20 / 240), Creative Activities (18 / 216), CRE (10 / 120), IRE (8 / 96), HRE (6 / 72).
- **Grade 4 (10 areas, 184 lessons, 245 `PUBLISHED`, 1,912 `REVIEW`)**: Mathematics (39 / 234 pub + 408 rev), Science & Tech (22 / 7 pub + 240 rev), Kiswahili (21 / 4 pub + 240 rev), English (20 / 240 rev), Agriculture & Nutrition (20 / 240 rev), Social Studies (20 / 240 rev), Creative Activities (18 / 216 rev), CRE (10 / 120 rev), IRE (8 / 96 rev), HRE (6 / 72 rev).
- **Grade 5 (10 areas, 204 lessons, 2,448 `REVIEW`, 0 `PUBLISHED`)**: Mathematics (24 / 288), English, Kiswahili, Science & Tech, Agriculture & Nutrition, Social Studies, Creative Arts & Sports, CRE, IRE, HRE (each 20 lessons / 240 rev).
- **Grade 6 (10 areas, 204 lessons, 2,448 `REVIEW`, 0 `PUBLISHED`)**: Same 10 areas and counts as Grade 5 (204 lessons / 2,448 rev).

---

## Section D: Feature Audit (Readiness for Grades 1–9)

| Feature | Current State | Gaps for Grades 1–9 |
|---|---|---|
| **Grade Selectors** | Hardcoded 4-card lists in `GradeStep.tsx`, `MeProfileView.tsx`, `ParentDashboard.tsx`. | Must become DB-driven and grouped by stage (Lower Primary 1–3, Upper Primary 4–6, Junior School 7–9). |
| **Onboarding** | 5-chapter Buddy flow (`OnboardingFlow.tsx`), EN/SW toggle, `ParentGate`. | Grade picker must expand cleanly to 3 stage tabs/groups without overwhelming children; quick-check needs grade-aware fallback when a grade has no published items yet. |
| **Learner Dashboard** | Redesigned `LearnerDashboardHero` + `Interactive Learning Worlds` + winding `PathNode` map. | Needs Junior School (G7–9) visual tone (more mature yet friendly, deep high-contrast palette), plus Assessment / Revision / Project tabs for Junior School. |
| **Parent Dashboard** | Multi-child switcher, calm Consistency & Subjects cards, goal presets, quiet hours, billing, export/delete. | Needs mixed-grade support (e.g. Grade 2 + Grade 9 siblings), grade progression rollover confirmation (`N -> N+1`), competency rubric view, and Junior School completion/transition PDF report. |
| **Admin & CMS** | `AdminDashboard.tsx` (2,587 lines) + `BulkContentImportModal.tsx` + `admin_roles`. | Needs Grade/Stage/Learning-Area management UI, KICD curriculum import staging + dry-run diff + human review queue (`DRAFT -> REVIEW -> VERIFIED -> PUBLISHED`) with citation enforcement. |
| **Analytics** | `AnalyticsDashboard.tsx`, `analytics_events`, `src/services/analytics.ts`. | Segment all funnels, retention, mastery, and content-gap views dynamically by `grade_id` and `stage_key` (no hardcoded grade lists). |
| **Notifications** | `notification_campaigns` table + quiet hours (`20:00–06:00 EAT`). | Add stage/grade targeting filters backed by `grades` table. |
| **Telegram Quiz Bot** | `bot/` (`grammy`) supports `/start`, `/grade 3-6`, `/quiz`, `/stop`. | Blocked by `telegram_subscribers_grade_id_check` SQL constraint and `3..6` clamps in `bot/types.ts` & `bot/questionSelector.ts`. |
| **Adaptive Difficulty** | `src/utils/adaptiveDifficulty.ts` + `skill_mastery` (`NEEDS_PRACTICE..EXCEEDING`). | Grade-agnostic already; align performance level descriptors with official KICD CBC rubric levels and map to `learning_outcomes` + `competencies`. |
| **Leaderboards & Rewards** | `rewardsEngine.ts` (EAT streaks, Shilingi, 5 Sparks), `questsService.ts` (G5–6 Class League), `DukaniShopView.tsx`. | Replace `grade === '5' \|\| '6'` checks with stage/grade feature flags; scale Crew/Stickers to Grades 1–9 without breaking existing unlocks. |
| **Offline & Caching** | `offlineSync.ts`, `public/sw.js`, `public/content/packs/v1/grade-{3..6}-questions.json`. | Dynamic per-grade pack manifest + lazy grade-chunk code-splitting so bundling Grades 1–9 does **not** bloat the `curriculum-data` chunk (`248 kB` gzip today) on low-end Android phones. |

---

## Section E: Risk Register & Rollback Strategy

| Risk | Severity | Impact | Mitigation & Rollback Strategy |
|---|---|---|---|
| **1. Repo vs Live Supabase Drift** (duplicate tables: `admin_audit_log` vs `admin_audit_logs`, `family_rewards` vs `parent_rewards`, etc.) | **High** | Applying new migrations blindly could fail or create conflicting FKs. | Run a read-only schema diff against live Supabase `"jifuno"` before Phase 1 apply; make every migration additive (`IF NOT EXISTS`) with an explicit down/rollback SQL script; test on a disposable Supabase branch first. |
| **2. Dropping `telegram_subscribers_grade_id_check`** | **Medium** | Invalid `grade_id` rows if FK isn't validated cleanly. | Pre-check distinct `grade_id` values in `telegram_subscribers` before dropping CHECK and adding `NOT VALID` FK -> `VALIDATE CONSTRAINT`. Rollback restores original CHECK only if all rows are in `3..6`. |
| **3. Existing Learner Progress / Auth Disruption** | **High** | Forced logouts or broken `profiles.grade_id` references (`'grade-3'..'grade-6'`). | Keep existing canonical string IDs (`'grade-1'`..`'grade-9'`) as primary keys in `public.grades` so zero existing `profiles`, `questions`, `attempts`, `skill_mastery`, or `lesson_progress` rows change IDs. Rollback leaves legacy columns untouched. |
| **4. RLS Regression on New Curriculum / Progress / Stage Tables** | **High** | Cross-child data leaks or anonymous writes. | Enable RLS on every new table in the same migration that creates it; reuse `public.is_admin()`, `public.has_admin_role(...)`, `public.is_parent_of(...)`; verify via automated RLS integration tests on a branch DB before production. |
| **5. Unverified Curriculum Leakage to Children** | **High** | Publishing unverified/invented KICD outcomes violates policy and erodes parent trust. | Enforce `verification_status` (`UNVERIFIED \| VERIFIED \| NEEDS_REVIEW`) + `content_status = 'DRAFT'` default on all imports; RLS & client queries strictly filter `content_status = 'PUBLISHED'`; publish RPC requires admin role + non-empty `source_reference`. |
| **6. Low-End Android Bundle Bloat** | **High** | `curriculum-data` is already `1,392 kB` (`248 kB` gzip) for 4 grades; adding 5 more grades statically would exceed 500 kB gzip and stall budget Android phones on 3G. | Stop bundling full curriculum JSON into the main JS bundle; load grade packs dynamically per active grade (`public/content/packs/v1/grade-<n>.json` + Supabase API + IndexedDB cache). |
| **7. Duplicate & Orphan Content Rows** | **Medium** | 218 duplicate prompts & 5 orphan `subStrandId`s in `data/cbe_database.json` can break FK backfills. | Backfill scripts run in dry-run mode first, quarantine orphan rows into a review report (never silently drop), and deduplicate only after human sign-off. |

---

## Section F: Open Questions for Your Decision (Max 10, Prioritised)

1. **Live Supabase Schema Access**: Can you share a read-only `pg_dump --schema-only` (or confirm a disposable Supabase branch) for project `"jifuno"` so Phase 1 reconciles the exact live schema (including the duplicate table pairs in Section B.1) before we write final migration SQL?
2. **Official KICD Source Documents**: Do you already have the official KICD PDFs/CSVs for **Grade 9** (and Grades 1–2, 7–8) ready to upload for Phase 2, or should we list the exact KICD curriculum design documents needed per learning area?
3. **Religious Education & Optional Pathways in Junior School (G7–9)**: For Junior School, should Jifuno keep the family-level `CRE / IRE / HRE` selector and support KICD's official Junior School learning areas (including any optional/elective subjects once verified against the official KICD Grade 7–9 designs)?
4. **Publishing Policy for Existing 8,496 `REVIEW` Questions (G3–6)**: Should those existing 8,496 `REVIEW` items stay in `REVIEW` until human/teacher sign-off, or is there an existing QA approval batch for Grades 3–6?
5. **Progression Rollover Timing (Kenya School Calendar)**: Should Grade `N -> N+1` rollover trigger manually via parent confirmation only, or also offer an optional January (Term 1) prompt for parents?
6. **Junior School (G7–9) Visual & Mascot Tone**: For Grades 7–9, should learners still have a friendly Kenyan companion mascot (e.g., more mature illustrated mentor/animal) with an option to toggle a clean "Focus Mode", or strictly mentor-style UI?
7. **Bundle Strategy for Grades 1–9**: Confirm we should move grade curriculum data out of the static JS bundle into on-demand per-grade JSON packs + Supabase queries (preserving offline caching per child's active grade) to protect low-end Android load times.
8. **Junior School School-Based Assessments (SBA) & Projects**: Should project evidence upload in Phase 3 support lightweight photo/text/checklist submissions stored in Supabase Storage with parent/teacher review, or start with structured rubric checklists + notes first?

---

*End of Phase 0 Read-Only Audit. No code, schema, environment, or production data was modified.*
