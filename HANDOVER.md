# Jifuno — Dual-Track Handover Report (`HANDOVER.md`)

**Date:** 2026-12-03  
**Track A Branch / PR:** `antigravity/completion` — PR #103 (`https://github.com/GARDIS0N/jifuno/pull/103`)  
**Track B Branch / PR:** `antigravity/content` — PR #104 (`https://github.com/GARDIS0N/jifuno/pull/104`)  
**Safety Posture:** Zero merges to `main`, zero deploys, zero force pushes, zero production Supabase (`gvddvgscydjzpqffwxrn`) writes, zero secrets exposed, zero content published or approved.

---

## 1. Track A: Engineering Summary (`antigravity/completion`, PR #103)

- **RLS Migration & Rollback (`20261203000001_harden_anon_insert_rls.sql`):**
  - Updated `SELECT`, `INSERT`, and `UPDATE` (with **both `USING` and `WITH CHECK`**) on `attempts`, `lesson_progress`, `review_queue`, and `skill_mastery` + `reports_insert_learner` to accept both `<auth.uid>` and `student-<auth.uid>` (`TO authenticated`) and block anonymous arbitrary-`learner_id` writes.
  - Updated `public.is_parent_of_learner(p_learner_id text)` to match both `<uid>` and `student-<uid>`.
- **API Ownership, Cold-Start Safety & Core Loop:**
  - Locked down `POST /api/reports` (ownership check for authenticated users; `anonymous-learner`/`anon-*`/`guest-*` only for anonymous callers) and 9 critical learner/parent endpoints with cold-start Postgres fallback (`requireLearnerOwnerOrParent`).
  - Added support and 26 automated assertions (`test/variable-option-counts.test.ts`) for **2-, 3-, and 4-option** questions + surfaced per-option `whyWrong` explanations in `DuolingoLessonModal`.
  - Fixed `"The Rift Valley Math Arena Challenge"` empty questions and verified end-to-end in the browser at `360x800` (3/3 Grade 4 Math questions, 0 header clipping).
- **Verified Passing:** `npm run lint` (`0`), `npm run build` (`0`), **17 / 17** engineering test suites PASS (`PASS=17, FAIL=0`).
- **NOT RUN (Blocked):** Live Postgres RLS tests (as `anonymous`, `child`, `another child`, `parent`, `admin`) and `handle_attempt_review_queue` twice-wrong trigger test on `jifuno-staging` (`hmbpethyexejjvvizqpo`) were **NOT RUN** because `jifuno-staging` is `INACTIVE` (paused under Supabase Free 2-project limit held by `jifuno` + `foleni`).

---

## 2. Track B: Content Summary (`antigravity/content`)

- **Content Coverage Audit (`CONTENT_COVERAGE.md`):**
  - **Grades 3–6 Legacy Bank (`data/cbe_database.json`):** `8,746` questions (`G3: 1,492`, `G4: 2,112`, `G5: 2,448`, `G6: 2,448`, shared/untagged: `246`; `365` sub-strands, `10` thin `< 15`).
  - **Grade 7 Mathematics (Official KICD 2024 Design, ISBN `978-9914-43-932-8`):** **18 / 18 sub-strands authored** across all 5 Strands (`1.0 Numbers`, `2.0 Algebra`, `3.0 Measurements`, `4.0 Geometry`, `5.0 Data Handling`), **18 original lessons**, **270 original questions** — all `status: "PENDING_ADMIN_REVIEW"`.
  - **Grades 3–4 Thin Sub-Strands (`10 / 10` thin sub-strands `< 15` questions filled):** **10 original lessons**, **150 original questions** (Batch 6: 4 Grade 3 Math sub-strands, 60 questions; Batch 7: 6 Grade 4 Core sub-strands including full Kiswahili `Ngeli za Nomino`, 90 questions) — all `status: "PENDING_ADMIN_REVIEW"`.
  - **Grades 1, 2, 8, 9 & Grade 7 non-Mathematics:** **BLOCKED** (`BLOCKED.md`) — official KICD curriculum designs are not readable on disk (portal serves view-only embeds); zero strands or outcomes invented.
- **Automated Quality Checks (`scripts/content/validate_content_batch.ts`):**
  - **420 / 420 passed (`0` rejected)** across schema, duplicate check, `validateQuestion`, `evaluateAnswer` right/wrong grading, easy -> medium -> hard progression (never opening with hard), variable 2/3/4 option counts (`2-opt: 57`, `3-opt: 93`, `4-opt: 102`; 252 choice + 168 non-option = 420) with mixed 2-option positions, `170` close-option misconception challenges (`40.5%`) with `whyWrong` on every distractor, and explicit `independentCheck` re-solve proofs (including post-audit cleanup of 25 questions + stenohaline African catfish *Clarias gariepinus* fix on `g4-hab-q13`).
- **Awaiting Admin Review:** `28` lessons / `420` questions in `content/pending-review/` (`grade7_math_batch[1-5]_*.json`, `grade3_math_thin_substrands.json`, `grade4_core_thin_substrands.json`). **Published:** `0`.

---

## 3. Exact Ordered Production Steps

1. **Verify `SUPABASE_SERVICE_ROLE_KEY` FIRST** in Vercel Production and Supabase Edge Function secrets (`check-answer`), along with `PARENT_SESSION_SECRET` (`>= 32` chars), `CRON_SECRET`, `MPESA_CALLBACK_SECRET`, and `ALLOW_MPESA_SIMULATION=false`.
2. **Unpause `jifuno-staging` (`hmbpethyexejjvvizqpo`)** (free one active Supabase slot or upgrade plan).
3. **Run Real Multi-Role RLS & Trigger Tests on Staging:** Apply `20261203000001_harden_anon_insert_rls.sql` to `jifuno-staging` and execute real `SELECT`/`INSERT`/`UPDATE` tests as `anonymous`, `child` (`<uid>` & `student-<uid>`), `another child`, `parent`, and `admin`, plus the `handle_attempt_review_queue` twice-wrong trigger test.
4. **Ingest Track B Content into Staging (`PENDING_ADMIN_REVIEW`):** Load `content/pending-review/grade7_math_batch[1-5]_*.json` into staging for human SME admin review (never bypass review).
5. **Back Up Production (`gvddvgscydjzpqffwxrn`), Apply Migrations & Merge:** Take a manual production snapshot -> apply prerequisite PR #101 migrations -> apply `20261203000001_harden_anon_insert_rls.sql` -> merge PR #101, PR #103 (`antigravity/completion`), and Track B PR (`antigravity/content`) after review.
6. **Rollback (if needed):** Run `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` in a transaction.
