# Jifuno — Supabase Changes Log (`SUPABASE_CHANGES.md`)

**Policy:**
- **Staging (`hmbpethyexejjvvizqpo` — `jifuno-staging`):** Additive migrations only, each paired with a rollback file, verified with RLS tests as `anon`, `child`, `parent`, and `admin`.
- **Production (`gvddvgscydjzpqffwxrn` — `jifuno`):** **READ SCHEMA ONLY.** Zero writes, zero migrations applied. Exact production apply steps will be listed in `HANDOVER.md`.

---

## Change History

| Date | Project Ref | Migration File | Tables / Policies / Functions Touched | Why | How to Roll Back | Status |
|---|---|---|---|---|---|---|
| 2026-12-03 | `hmbpethyexejjvvizqpo` (staging — **PAUSED / `INACTIVE`**; NOT applied to staging or prod `gvddvgscydjzpqffwxrn`) | `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` | Function `public.is_parent_of_learner(text)` + `SELECT`/`INSERT`/`UPDATE` (with `WITH CHECK`) policies on `attempts`, `lesson_progress`, `review_queue`, `skill_mastery`, and `reports_insert_learner` on `reports` | Live read-only inspection of `gvddvgscydjzpqffwxrn` revealed `auth.uid() IS NULL` in `INSERT` policies allowed anonymous callers to forge rows, and `SELECT`/`UPDATE`/`is_parent_of_learner` only matched raw `<auth.uid>` instead of `student-<auth.uid>`. Policies now require `authenticated`, accept both `<auth.uid>` and `student-<auth.uid>` across `SELECT`/`INSERT`/`UPDATE` (`USING` + `WITH CHECK`), and restrict `anon` `reports` inserts to `anonymous-learner`/`anon-*`/`guest-*`. **Prerequisite:** confirm `SUPABASE_SERVICE_ROLE_KEY` is configured on server/edge functions before applying. | Apply `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` inside a transaction. | **NOT TESTED LIVE ON STAGING (`jifuno-staging` is paused — see `BLOCKED.md` #6). Real DB tests & `handle_attempt_review_queue` trigger test NOT RUN.** |
