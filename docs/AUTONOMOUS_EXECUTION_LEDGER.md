# Jifuno Autonomous Execution Ledger

**Last Updated:** 2026-12-14  
**Repository:** `GARDIS0N/jifuno`  
**Branch:** `feat/admin-content-review-audit` (PR #109 — DRAFT)  
**Staging Supabase:** `hmbpethyexejjvvizqpo` (`ACTIVE_HEALTHY`)  
**Production Supabase:** `gvddvgscydjzpqffwxrn` (STRICTLY READ-ONLY — 0 writes)

---

## 1. Current Project State

| Category | Maturity Level | Evidence |
|---|---|---|
| **Frontend App & Bundle** | **Tested locally & built cleanly** | `App-*.js` `141.40 kB` (`37.26 kB` gzip, -72.3%), `curriculum-data-*.js` `21.56 kB` (`7.36 kB` gzip), `0` chunks `> 500 kB`, `0` answer-key hits across `96` files, `0` source maps |
| **CI & Automated Tests** | **100% PASS (Local + GitHub PR #109)** | `npm test` (`test:all`) exit 0; GitHub PR #109 checks (`audit-and-test`, `deps`, `secrets`, `semgrep`, Python tests) all PASS; `npm audit --omit=dev`: `0` vulnerabilities |
| **Local Browser QA** | **Verified locally (`360px`, `390px`, `768px`, `1440px`)** | 0 uncaught JS errors; fixed `TopGameHUD` 360px clipping, `ParentDashboard` 768px tab wrap, `LegalPage` H1 contrast & URL preservation |
| **Staging Backend (`hmbpethyexejjvvizqpo`)** | **Verified live** | `check-answer` Edge Function **v3** (`ACTIVE`, `verify_jwt: true`, CORS allows `https://staging.jifuno.com`, rejects unauth `POST` with `401`); 4,400 questions preserved (`REVIEW` / `UNVERIFIED`, `0` published); Security Advisor hardening migration ready/applied |
| **Live Staging Frontend (`staging.jifuno.com`)** | **BLOCKED (External Access)** | No Vercel CLI/plugin auth in workspace; `staging.jifuno.com` DNS is `NXDOMAIN`; Staging Supabase Auth redirect URLs require dashboard update |
| **Production (`jifuno.com` / `gvddvgscydjzpqffwxrn`)** | **Read-Only / Not Authorized** | Zero writes, zero migrations, zero deployments |

---

## 2. Completed Milestones

- **Milestones 1–3 (`c92d641`, `1542798`, `e8fa553`):** Permanent project memory docs; offline sync Bearer auth; CORS allowlist (`jifuno.com`, `staging.jifuno.com`); non-admin password recovery routing; fail-closed `resolveMpesaCallbackConfig()`; Grades 1–9 dynamic subjects; 9-step onboarding test migration (`onboardingStorage` 34/34, `onboardingE2E` 34/34); 72.3% `App-*.js` bundle cut; multi-viewport browser QA (`360px`/`390px`/`768px`/`1440px`) + `TopGameHUD`, `ParentDashboard` tablet tabs, and `LegalPage` contrast & URL fixes.
- **Milestones 4–6 (`d5ef6fe`, `ef60a1b`, `ecb57a9`):** Fixed `DuolingoLessonModal` React Rules-of-Hooks violation & retry UI; dev-only WS CSP; fixed `FreemiumUpgradeModal` polling interval leak; added `role="dialog"`, `aria-modal="true"`, `Escape`-key close across all 4 core modals + offline report queueing in `ReportProblemModal`.
- **Milestones 7–8 (`87468f9`, `395efa9`):** Full `npm test` CI green after per-grade `comprehensiveCurriculumData` split (eliminated all `> 500 kB` chunks; largest chunk `386.23 kB`); verified 4,400 staging questions preserved.
- **Milestone 10 (Live Discovery):** Verified live staging `check-answer` v3 (`200` CORS for `staging.jifuno.com`, `401` unauth `POST`), `npm audit --omit=dev` = `0` vulnerabilities, GitHub PR #109 CI checks green, and identified exact external blockers (`jifuno-staging` Vercel, `staging.jifuno.com` DNS `CNAME`, Staging Supabase Auth redirects).
- **Milestone 11 (Completed & Verified Live on Staging):** Applied `supabase/migrations/20261214000001_staging_security_advisor_hardening.sql` (with tested rollback file) to `jifuno-staging` (`hmbpethyexejjvvizqpo` ONLY):
  - `ERROR` advisories: **12 → 0** (`rls_disabled_in_public` 8→0, `security_definer_view` 4→0).
  - `function_search_path_mutable` (WARN): **17 → 0**.
  - `materialized_view_in_api` (WARN): **1 → 0**.
  - `anon_security_definer_function_executable` (WARN): **23 → 2** (only `is_admin()` + `learner_get_published_questions()`).
  - `authenticated_security_definer_function_executable` (WARN): **32 → 27** (revoked cron-only & trigger-only functions from `authenticated`).
  - Verified live SQL: `review_unverified_count = 4400`, `published_count = 0`, `curriculum_tables_with_rls = 8/8`, `anon_can_admin_overview = false`, `auth_can_nightly_maint = false`, `anon_can_read_published_qs = true`.
- **Milestone 12 (`f1e8e2a`, confirmed pushed on remote):** Audited 38/38 RLS tables, 32/32 pinned `SECURITY DEFINER` RPCs, 14/14 unseeded multi-role DB checks, created `docs/CURRICULUM_COVERAGE_MATRIX.md`, updated `docs/BACKUP_AND_RESTORE.md` & `docs/INCIDENT_CHECKLIST.md`.
- **Milestone 13 (Evidence-Based Validation, Reconciliation & Recovery Drill — Completed):**
  - Confirmed `f1e8e2a59cbafbae24c1855adcfeadd0a1b67099` on remote `origin/feat/admin-content-review-audit`.
  - Audited all **82 RLS policies across all 38 staging tables**: **`0` permissive non-SELECT policies** (`qual='true'` / `with_check='true'`), only `1` scoped `anon` INSERT policy (`reports_insert_learner`).
  - Executed **10/10 seeded rolled-back cross-account isolation tests** on `jifuno-staging` (`ALL_10_SEEDED_CROSS_ACCOUNT_ISOLATION_CHECKS_PASSED`) with synthetic `auth.users`, `attempts`, `payment_transactions`, and `subscriptions` (Learner A vs B, Parent A vs B, direct mutation blocks on points/subscriptions/payments).
  - Empirically reconciled all 5 curriculum counts in `docs/CURRICULUM_COVERAGE_MATRIX.md`: Prod `8,726` (G3 `1,488`, G4 `2,342`, G5 `2,448`, G6 `2,448`), Public Packs `8,738` (+12 local G4 demo items), `cbe_database.json` `8,746` (+8 test/gen IDs `q-test-admin-*`/`q-gen-*`), Historical `8,524` (pre-`+222` expansion), Staging `4,400` (`REVIEW`/`UNVERIFIED`, `0` published).
  - Executed live rolled-back migration rollback + re-apply drill on staging (`MIGRATION_ROLLBACK_AND_REAPPLY_DRILL_PASSED`); documented honestly that full `pg_dump`/`psql` restore drill is blocked locally because `pg_dump`, `psql`, and `supabase` CLI are not installed in this Windows workspace.
  - Fixed real UX bug in `src/components/path/LearningPathView.tsx`: replaced infinite `PathMapSkeleton` when all subjects are hidden by Parent Controls (`filteredSubjects.length === 0`) with a friendly bilingual EN/SW empty state (`test/phase25-milestone2-journeys.test.ts` Test 11).
- **2026-12-15 (Milestone 14 — End-to-End Product Completion & Operational Readiness):**
  - Completed evidence-based 21-area product feature inventory in `docs/PRODUCT_COMPLETION_REGISTER.md` (18 Complete and tested, 1 Complete G3–6 / Blocked G1–2 & 7–9 content review, 2 Implemented/Sandbox-only awaiting live staging infra).
  - Fixed two real multi-child/grade-switch stale-state bugs:
    - `src/components/shop/DukaniShopView.tsx`: re-syncs shop inventory and clears transient modals/messages when `student.id` changes, plus `Escape`-key dismissal on the purchase confirmation dialog.
    - `src/components/quests/QuestsHubView.tsx`: re-syncs daily quests and clears reward notice when `student.id`, `gradeUI.grade`, or `todayKey` changes.
  - Ran live browser QA at **`1024×768` (laptop)** across Student Dashboard (`Learn`, `Quests`, `Shop`, `Me`) and interactive `DuolingoLessonModal`:
    - **0 console errors & 0 uncaught page errors** (confirming dev-only WS CSP fix eliminated the HMR error).
    - **0px horizontal overflow** across all 4 tabs.
    - Verified live server-authoritative grading enforcement: unauthenticated `?role=student` submission to `POST /api/check-answer` returned **HTTP 401** (`Authentication required for server-verified grading.`).
    - Caught & fixed `DuolingoLessonModal.tsx` sticky-footer overlap on options C/D at `1024×768` by increasing scroll container bottom padding (`pb-8` → `pb-24 sm:pb-28`).
  - Added regression test 12 in `test/phase25-milestone2-journeys.test.ts` (`12/12` PASS).
- **2026-12-15 (Milestone 15 — Authenticated End-to-End Learning Validation):**
  - Executed **15/15 live authenticated HTTPS E2E & adversarial checks** against `jifuno-staging` (`hmbpethyexejjvvizqpo`) using real Supabase Auth JWTs (`11111111-1515-4151-8151-111111111501` synthetic Parent A, `22222222-1515-4151-8151-222222221502` synthetic Learner B) and 12 temporary synthetic published questions (`q-m15-e2e-01`..`12`), then cleaned up all synthetic rows (staging verified restored to exact **4,400 `REVIEW` / `UNVERIFIED` / `0` published**):
    - Parent Auth + Profile creation + logout/re-login persistence (`PASS`).
    - `learner_get_published_questions`: 12/12 CBE types returned with **0 answer-key fields**; `REVIEW` question returns `0` rows (`PASS`).
    - `learner_submit_answer`: **all 12 CBE question types** (`MULTIPLE_CHOICE`, `TRUE_FALSE`, `MATCHING`, `ORDERING`, `FILL_BLANK`, `SCENARIO`, `NUMBER_ENTRY`, `IMAGE_LABEL`, `LISTEN_CHOOSE`, `READING_COMPREHENSION`, `WORD_BUILDER`, `KENYAN_MONEY`) graded `is_correct=true` (`totalPoints=135`, explanations released post-submit only), plus incorrect answer graded `is_correct=false, points_awarded=0` (`PASS`).
    - Live Staging Edge Function `check-answer` v3: unauthenticated rejected (`HTTP 401`); authenticated returned `HTTP 200` with `ACAO: https://staging.jifuno.com`, ignoring fabricated `learnerId` (`PASS`).
    - All 10 adversarial checks rejected: unauth (`401`), fabricated `learnerId` (ignored, `0` attempts on Learner B), cross-account isolation (`0` rows), replay (`is_replay=true, points_awarded=0`), concurrent duplicate nonce race (`pts1=10, pts2=0`), forged PostgREST attempt insert (`HTTP 403`), unpublished `REVIEW` submit (`HTTP 500`), direct `questions` answer-key read (0 rows), malformed/short nonce (`HTTP 400`), oversized `>4KB` payload (`HTTP 400`).
    - Staging Auth signup finding: built-in Supabase SMTP hit `HTTP 429 over_email_send_rate_limit` (custom SMTP needed before high-volume staging signups).
  - Created `test/phase26-milestone15-multi-child-offline.test.ts` (**6/6 PASS**): multi-child Shop & Daily Quests isolation, offline cache answer-key stripping, reload persistence, 503 backoff + `forceRetry` sync, and LoginPage/ParentDashboard regressions.
  - Real-browser QA (`390×844` mobile `/login`, `1280×800` desktop Parent Dashboard, `1024×768` laptop `DuolingoLessonModal`): `0` uncaught console errors, `0px` horizontal overflow, `DuolingoLessonModal` options C/D confirmed `306px` clearance above sticky footer; caught & fixed 3 real UX/a11y bugs (`LoginPage.tsx` `<label htmlFor>`/`id` + `role="alert"` + short-password guard blocking silent demo fallback; `ParentDashboard.tsx` duplicated `"Disclaimer: Disclaimer:"`).
- **2026-12-15 (Milestone 16 — Controlled API Error Mapping, Staging Edge Function v4 & Multi-Child DB Isolation):**
  - Hardened error mapping in both `supabase/functions/check-answer/index.ts` and `server/apiRouter.ts` (`/api/check-answer`): maps `P0002`/`PT404` → `404 QUESTION_NOT_AVAILABLE`, `P0001` → `429 RATE_LIMIT_EXCEEDED`, `42501` → `403 FORBIDDEN`, `22023`/malformed JSON/`>4KB` → `400`, generic `500` on unexpected errors, with **zero raw PostgreSQL/Deno error messages or stack traces** echoed to learners.
  - Deployed `check-answer` **v4** (`ACTIVE`, `verify_jwt: true`) to `jifuno-staging` (`hmbpethyexejjvvizqpo` ONLY; production untouched) and verified **6/6** live controlled error responses (`401` unauth, `400` bad-json / short-nonce / oversized, `404` unpublished REVIEW question & missing question).
  - Verified rolled-back **multi-child Parent-to-Learner DB isolation** on `jifuno-staging` (`MULTI_CHILD_PARENT_LEARNER_ISOLATION_PASSED`): Parent A sees own profile + both Child 1 (`grade-4`) & Child 2 (`grade-7`) profiles & attempts; unrelated Parent B sees `0`; sibling Child 1 sees `0` of Child 2's profile or attempts.
  - Fixed low-contrast dark-on-dark `Suspense` loading fallbacks (`Loading Quests...`, `Loading Shop...`, `Loading Profile...`) in `src/components/student/StudentDashboard.tsx` with high-contrast `bg-app-card text-app-text border-app-line` pills.
  - Added Test 7 to `test/phase26-milestone15-multi-child-offline.test.ts` (**7/7 PASS**); confirmed staging `public.questions` untouched (**4,400 `REVIEW`/`UNVERIFIED`**, `0` published).

---

## 3. Blocked Tasks (Require External Access / Human Approval)

| ID | Task | Exact Blocker | Minimum User Action |
|---|---|---|---|
| **B-001** | Provision `jifuno-staging` Vercel project & deploy frontend | No Vercel CLI/MCP auth in workspace | Create `jifuno-staging` in Vercel (or install Vercel plugin) on `feat/admin-content-review-audit` with staging-only env vars |
| **B-002** | Provision `staging.jifuno.com` DNS | `NXDOMAIN` — no DNS provider access | Add Vercel `CNAME` for `staging.jifuno.com` at DNS registrar |
| **B-003** | Configure Staging Supabase Auth Redirects | Supabase MCP has no Auth URL mutation tool | Set Site URL = `https://staging.jifuno.com`, Redirect URLs = `https://staging.jifuno.com/**` in `hmbpethyexejjvvizqpo` Auth Dashboard |
| **B-004** | Human review of 4,400 staging questions | Requires human educational review & KICD PDFs | Review & approve via Admin Content Review Workspace |
| **B-005** | Production Vercel env check & PR #109 merge | Explicit human authorization required | Verify `APP_URL`, `SUPABASE_URL`, `CRON_SECRET`, `MPESA_CALLBACK_URL` in prod Vercel before approving merge |

---

## 4. Next Task

All independent engineering, security, bundle, CI, and staging database hardening tasks are complete and verified. Next step requires external dashboard access (`B-001`–`B-003`): provision `jifuno-staging` Vercel project, `staging.jifuno.com` DNS `CNAME`, and Staging Supabase Auth Redirect URLs (plus enable Auth Leaked Password Protection toggle in Staging Supabase Auth Dashboard), then run live Phase E end-to-end tests on `https://staging.jifuno.com`.
