# Jifuno — Autonomous Engineering Decisions (`DECISIONS.md`)

**Branch:** `antigravity/completion`

| Date | Decision | Rationale |
|---|---|---|
| 2026-12-03 | Created isolated git worktree `jifuno-completion` on branch `antigravity/completion` from `origin/main` (`44c7d44`) | Keeps existing worktrees (`jifuno`, `jifuno-pr1`, `jifuno-pr2`, `jifuno-p0`) and the 7 pricing files on `feat/curriculum-expansion-waves-1-10` 100% untouched while giving a clean milestone branch for PRs. |
| 2026-12-03 | Attempted to restore paused Supabase staging project `jifuno-staging` (`hmbpethyexejjvvizqpo`) via `restore_project`; failed with `ForbiddenException` (Supabase Free 2-active-project limit currently held by `jifuno` production and `foleni`). Left `foleni` untouched and logged in `BLOCKED.md` #6. | Must not pause unrelated projects, touch production, or upgrade paid billing. Live staging RLS insert tests remain blocked until the owner unpauses `jifuno-staging`. |
| 2026-12-03 | Kept `POST /api/game/student/hearts` backward-compatible for decrement-only (`hearts <= currentHearts`) while rejecting client-initiated increases | Prevents users from directly editing/refilling their own hearts while not breaking existing lesson heart-loss calls during a quiz. |
| 2026-12-03 | Kept Grades 1, 2, 7, 8, 9 missing curriculum content explicitly empty/pending rather than falling back to Grade 4 quests | Aligns with "Every Grade 1-9 has a working path; missing content is listed, not faked" and never publishes unverified KICD content. |
