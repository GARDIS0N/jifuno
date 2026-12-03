# Jifuno — Supabase Changes Log (`SUPABASE_CHANGES.md`)

**Policy:**
- **Staging (`hmbpethyexejjvvizqpo` — `jifuno-staging`):** Additive migrations only, each paired with a rollback file, verified with RLS tests as `anon`, `child`, `parent`, and `admin`.
- **Production (`gvddvgscydjzpqffwxrn` — `jifuno`):** **READ SCHEMA ONLY.** Zero writes, zero migrations applied. Exact production apply steps will be listed in `HANDOVER.md`.

---

## Change History

| Date | Project Ref | Migration File | Tables / Policies / Functions Touched | Why | How to Roll Back | Status |
|---|---|---|---|---|---|---|
| 2026-12-03 | `hmbpethyexejjvvizqpo` (staging — **PAUSED / `INACTIVE`**; NOT applied to staging or prod `gvddvgscydjzpqffwxrn`) | `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` | Policies `attempts_insert` (`public.attempts`), `lesson_progress_insert` (`public.lesson_progress`), `review_queue_insert` (`public.review_queue`), `skill_mastery_insert` (`public.skill_mastery`), `reports_insert_learner` (`public.reports`) | Live read-only inspection of `gvddvgscydjzpqffwxrn` revealed `auth.uid() IS NULL` in `WITH CHECK` allowed anonymous callers to insert forged rows for arbitrary `learner_id`s. Policies updated to require `authenticated` and accept both `<auth.uid>` and `student-<auth.uid>` learner IDs (and restrict `anon` `reports` inserts to `anonymous-learner`, `anon-*`, `guest-*`). **Prerequisite:** confirm `SUPABASE_SERVICE_ROLE_KEY` is configured on server/edge functions before applying. | Apply `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` inside a transaction. | **NOT TESTED LIVE ON STAGING (`jifuno-staging` is paused — see `BLOCKED.md` #6). Static SQL check only.** |
