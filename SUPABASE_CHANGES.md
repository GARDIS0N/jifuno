# Jifuno — Supabase Changes Log (`SUPABASE_CHANGES.md`)

**Policy:**
- **Staging (`hmbpethyexejjvvizqpo` — `jifuno-staging`):** Additive migrations only, each paired with a rollback file, verified with RLS tests as `anon`, `child`, `parent`, and `admin`.
- **Production (`gvddvgscydjzpqffwxrn` — `jifuno`):** **READ SCHEMA ONLY.** Zero writes, zero migrations applied. Exact production apply steps will be listed in `HANDOVER.md`.

---

## Change History

| Date | Project Ref | Migration File | Tables / Policies / Functions Touched | Why | How to Roll Back | Status |
|---|---|---|---|---|---|---|
| 2026-12-03 | `hmbpethyexejjvvizqpo` (staging — paused; NOT applied to prod `gvddvgscydjzpqffwxrn`) | `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` | Policies `attempts_insert` (`public.attempts`), `lesson_progress_insert` (`public.lesson_progress`), `review_queue_insert` (`public.review_queue`), `reports_insert_learner` (`public.reports`) | Live read-only inspection of `gvddvgscydjzpqffwxrn` revealed `auth.uid() IS NULL` in `WITH CHECK` allowed anonymous callers to insert forged attempts, progress, and review items for arbitrary `learner_id`s. | Apply `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` inside a transaction. | **Created & statically verified (`test/rls-policy-audit.test.ts` PASS). Pending staging unpause (`BLOCKED.md` #6).** |
