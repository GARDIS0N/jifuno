# Jifuno — Autonomous Engineering Decisions (`DECISIONS.md`)

**Branch:** `antigravity/completion`

| Date | Decision | Rationale |
|---|---|---|
| 2026-12-03 | Created isolated git worktree `jifuno-completion` on branch `antigravity/completion` from `origin/main` (`44c7d44`) | Keeps existing worktrees (`jifuno`, `jifuno-pr1`, `jifuno-pr2`, `jifuno-p0`) and the 7 pricing files on `feat/curriculum-expansion-waves-1-10` 100% untouched while giving a clean milestone branch for PRs. |
| 2026-12-03 | Restored paused Supabase staging project `jifuno-staging` (`hmbpethyexejjvvizqpo`) via `restore_project` | Staging was `INACTIVE` (free-tier auto-pause); restoring does not spend money and is required to test additive RLS migrations and staging verification without touching production (`gvddvgscydjzpqffwxrn`). |
| 2026-12-03 | Kept `POST /api/game/student/hearts` backward-compatible for decrement-only (`hearts <= currentHearts`) while rejecting client-initiated increases | Prevents users from directly editing/refilling their own hearts while not breaking existing lesson heart-loss calls during a quiz. |
| 2026-12-03 | Kept Grades 1, 2, 7, 8, 9 missing curriculum content explicitly empty/pending rather than falling back to Grade 4 quests | Aligns with "Every Grade 1-9 has a working path; missing content is listed, not faked" and never publishes unverified KICD content. |
