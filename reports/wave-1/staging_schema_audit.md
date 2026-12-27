# Wave 1 Staging Schema Audit (`hmbpethyexejjvvizqpo`)

## Verified Tables & Constraints
- **`public.lessons` (33 columns):** Present and synchronized with Stage A migration. `sub_strand_id` is nullable; `grade_id` FK → `public.grades(id)`; `chk_lesson_published_requires_verified` blocks publishing unverified lessons; RLS `lessons_public_published_read` restricts anon/authenticated reads to `PUBLISHED` + `VERIFIED`.
- **`public.questions`:** `sub_strand_id` is **`NOT NULL`**; column names are `type` (not `question_type`), `fill_blank_answers` (not `acceptable_answers`), `matching_pairs` requiring camelCase `leftText`/`rightText` via `validate_matching_pairs_integrity()`, and `options` (not `items` for `ORDERING`). Staging also enforces `review_status` CHECK (`REVIEW`, `APPROVED`, etc.) and `trg_guard_question_publication`.
- **`public.curriculum_import_batches`:** Present with FK `framework_id` → `public.curriculum_frameworks(id)` (`fw-kicd-cbc`).
- **Practical Resources & Visual Briefs:** Stored in `public.lessons.extra` (`practical_resources`, `visual_asset_specs`) plus version-controlled batch JSON; no redundant tables created.
