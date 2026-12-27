# Wave 1 Learner API Audit

- **`GET /api/curriculum/lessons` & `GET /api/curriculum/lesson/:id` (`server/apiRouter.ts`):** Upgraded from static-only `cbe_database.json` + cold-start-empty memory cache to dynamically query Supabase `public.lessons` with mandatory `.eq('content_status', 'PUBLISHED').eq('verification_status', 'VERIFIED')`.
- **`GET /api/curriculum/published-questions`:** Enforces `PUBLISHED` + `VERIFIED` and strips answer keys (`correct_option_id`, `explanation`, `correct_boolean`, `fill_blank_answers`).
- **Draft Protection Verified on Staging:** `0` of the 14 imported v2 lessons and `0` of the 15 imported v2 questions are returned by learner discovery queries.
