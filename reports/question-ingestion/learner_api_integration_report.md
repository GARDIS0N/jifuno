# Jifuno Master Question Ingestion — Learner API & Admin Review Integration Report

**Target Environment:** `jifuno-staging` (`hmbpethyexejjvvizqpo`)  
**Date:** `2026-12-27`

## 1. Learner-Facing API Isolation (Zero Leakage Verified)

- **Direct Anonymous Access (`anon` role):** `has_table_privilege('anon', 'public.questions', 'SELECT')` = **`false`**. Anonymous users cannot query `public.questions` directly via PostgREST.
- **Learner RPC / API Filter:** Learner endpoints (`GET /api/curriculum/questions`, `src/services/questionService.ts`, and Supabase RPCs) filter strictly on `content_status = 'PUBLISHED' AND verification_status = 'VERIFIED'` and strip answer keys before delivery.
- **Newly Ingested Visibility:** Live Staging query confirmed **`0` of `285`** newly ingested questions satisfy `content_status = 'PUBLISHED' AND verification_status = 'VERIFIED'`. Zero unverified questions or answer keys are visible to learners.

## 2. Admin Review & Approval Compatibility

- All **285** newly ingested questions are stored in `public.questions` with:
  - `content_status = 'DRAFT'`
  - `verification_status = 'UNVERIFIED'`
  - `review_status = 'REVIEW'`
  - Valid `grade_id` (`grade-4` through `grade-9`) and verified live `sub_strand_id` (`0` orphan FKs).
- **Admin Dashboard (`/admin` -> Review tab):** Queries `public.questions` via authenticated admin session (`questions_select_admin_only` policy) and hydrates items with `review_status = 'REVIEW'` and `content_status = 'DRAFT'`, allowing human admins to inspect bilingual English/Kiswahili prompts, scenarios, hints, explanations, options, and numeric answers before individually or bulk verifying and publishing.
- **Publication Guard:** Attempting to publish any of the 285 questions without first setting `verification_status = 'VERIFIED'` is rejected at the database layer by `trg_guard_question_publication`.

## 3. Question Type Rendering & Grading Compatibility

All 7 ingested question types match the exact enums and JSON payload contracts expected by `DuolingoLessonModal`, `QuestionCard`, and server grading:

| Question Type | Newly Ingested Count | Compatibility Notes |
|---|---:|---|
| `MULTIPLE_CHOICE` | 110 | 4 options (`A`–`D`), valid `correct_option_id` |
| `SCENARIO` | 53 | `story_scenario` + `swahili_story_scenario` + 4 options + `correct_option_id` |
| `FILL_BLANK` | 38 | `fill_blank_answers` array + `blank_template` |
| `TRUE_FALSE` | 34 | Boolean `correct_boolean` (`TRUE`/`FALSE`) |
| `MATCHING` | 19 | 4 camelCase `leftText`/`rightText` pairs passing `trg_validate_matching_pairs` |
| `ORDERING` | 19 | 4 options + `correct_order_ids` array |
| `NUMBER_ENTRY` | 12 | `fill_blank_answers` + `blank_template` + `metadata.numericAnswer` (`{value, tolerance, unit}`) |
| **TOTAL** | **285** | **100% auto-gradeable & schema-compliant** |
