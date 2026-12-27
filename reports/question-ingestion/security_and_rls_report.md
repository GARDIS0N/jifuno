# Jifuno Master Question Ingestion — Security & RLS Verification Report

**Timestamp:** `2026-12-27T16:40:00Z`  
**Target Environment:** `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`)  
**Production Environment:** `gvddvgscydjzpqffwxrn` (**READ-ONLY VERIFIED — ZERO WRITES**)

## 1. Environment Isolation Check

| Check | Expected | Observed | Result |
|---|---|---|---|
| Active Staging Project Ref | `hmbpethyexejjvvizqpo` | `hmbpethyexejjvvizqpo` (`ACTIVE_HEALTHY`) | PASS |
| Production Rows Written by Run | `0` | `0` (`prod_total_questions = 13,558` unchanged) | PASS |
| Credentials / Secrets Exposed in Reports or SQL | `0` | `0` | PASS |

## 2. Row-Level Security (RLS) & Table Privileges (Staging Live Query)

| Table | RLS Enabled | Active Policies | Result |
|---|---|---|---|
| `public.questions` | `true` | `questions_select_admin_only`, `questions_admin_insert`, `questions_admin_update`, `questions_admin_delete` | PASS |
| `public.lessons` | `true` | `lessons_admin_read`, `lessons_admin_write`, `lessons_public_published_read` | PASS |
| `public.curriculum_import_batches` | `true` | `curriculum_import_batches_admin_only` | PASS |

| Privilege Probe | Result | Status |
|---|---|---|
| `has_table_privilege('anon', 'public.questions', 'SELECT')` | `false` | PASS (anonymous direct PostgREST access blocked) |
| `has_table_privilege('authenticated', 'public.questions', 'SELECT')` | `true` (RLS-gated to admins only) | PASS |
| Newly ingested rows visible to learners (`PUBLISHED` + `VERIFIED`) | `0` of `285` | PASS |

## 3. Database Integrity & Publication Guard Triggers (Staging Live Query)

All three triggers on `public.questions` remained enabled and enforced throughout ingestion:
1. `trg_guard_question_publication` — prevents any question from being set to `PUBLISHED` unless `verification_status = 'VERIFIED'`.
2. `trg_validate_matching_pairs` — enforces camelCase `leftText`/`rightText` schema on `MATCHING` questions.
3. `trg_validate_question_integrity` — enforces option counts, valid `correct_option_id`, boolean/blank/order invariants (actively verified during ingestion and replay testing).

## 4. Governance Status Enforcement

| Governance Check | Count | Expected | Result |
|---|---|---|---|
| Newly ingested questions with `content_status = 'DRAFT'` | `285` | `285` | PASS |
| Newly ingested questions with `verification_status = 'UNVERIFIED'` | `285` | `285` | PASS |
| Newly ingested questions with `review_status = 'REVIEW'` | `285` | `285` | PASS |
| Newly ingested questions auto-published or auto-verified | `0` | `0` | PASS |
| Orphan `sub_strand_id` foreign keys | `0` | `0` | PASS |
