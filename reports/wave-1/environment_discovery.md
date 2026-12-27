# Wave 1 Environment Discovery Report

- **Generated:** 2026-12-27T13:05:25.129Z
- **Staging Project:** `jifuno-staging` (`hmbpethyexejjvvizqpo`, `eu-west-1`, `ACTIVE_HEALTHY`)
- **Production Project (Read-Only):** `gvddvgscydjzpqffwxrn` (0 writes performed)
- **RLS Status:** Enabled on `lessons`, `questions`, `curriculum_import_batches`, `strands`, `sub_strands`.
- **API Data Flow:** `/api/curriculum/lessons` and `/api/curriculum/lesson/:id` in `server/apiRouter.ts` now query Supabase `public.lessons` strictly filtered by `content_status = PUBLISHED` AND `verification_status = VERIFIED`, preserving zero draft/unverified leakage.
