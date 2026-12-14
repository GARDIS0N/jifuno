# Jifuno — Prioritized Completion Plan (`PLAN.md`)

**Branch:** `antigravity/completion`  
**Work Loop per Task:** Implement -> lint, type check, tests & build -> verify screen/behavior -> commit -> update `PROGRESS.md` -> next task.

---

## Milestone 1: Priority 1 & Priority 2 — Auth, Onboarding, Security & Children's Data Protection

- [ ] **T1.1 — Lock Down Critical API IDORs, Replay Guard & Server-Canonical Grading**
  - Add `requireLearnerOwnerOrParent` in `server/apiRouter.ts`.
  - Protect `POST /api/privacy/delete-data`, `POST /api/game/submit-session` (+ idempotency/replay guard in `server/gameEngine.ts`), `POST /api/check-answer` (server-canonical lookup only), `POST /api/auth/merge-anonymous`, `GET /api/game/student/:id/stats`, `GET /api/learning/review-queue`, `POST /api/learning/process-review`, `POST /api/attempts/log`, `GET /api/parent/weekly-summary/:learnerId`.
  - Block direct client heart manipulation on `POST /api/game/student/hearts` (allow decrement-only or server-derived; never arbitrary refill/increase).
  - Add real HTTP regression suite `test/p0-security-and-grading-regression.test.ts`.
- [ ] **T1.2 — Harden Platform Security Controls (CORS, Cron Secret, Rate Limiter, Env Check)**
  - Replace wildcard CORS regex `/^https:\/\/jifuno.*\.vercel\.app$/` in `server/corsMiddleware.ts` with explicit origin allowlist (preserving `jifuno.com`, `www.jifuno.com`, localhost dev, and configured `APP_URL`/`CORS_ALLOWED_ORIGINS`).
  - Enforce fail-closed `CRON_SECRET` on `POST /api/cron/maintenance` in production.
  - Ensure `monitoringMiddleware` is mounted in `server/vercelApp.ts` and `server/envCheck.ts` checks `SUPABASE_SERVICE_ROLE_KEY`, `PARENT_SESSION_SECRET`, and `CRON_SECRET`.
- [ ] **T1.3 — Fix Signup Email Verification Bypass, Post-PIN Session Token, Plaintext PIN Removal & "Forgot PIN?"**
  - Stop entering dashboard when `supabase.auth.signUp()` returns `session === null` (`LoginPage.tsx`, `AuthModal.tsx`); show clear email-confirmation notice.
  - Issue a signed `pst.` session token from `POST /api/auth/register` for `PARENT`/`STUDENT` accounts so post-onboarding calls never hit `401`, and persist it in `cbeApi`.
  - Remove plaintext 4-digit parent PIN storage from `localStorage` (`OnboardingFlow.tsx`, `onboardingStorage.ts`, `parentGate.ts`).
  - Fix "Forgot PIN?" UX in `LoginPage.tsx` so it clearly guides recovery without broken synthetic email assumptions.
- [ ] **T1.4 — Supabase Staging RLS Hardening Migration + Rollback + Automated RLS Verification**
  - Create additive numbered migration `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` + matching rollback `supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql` closing the `auth.uid() IS NULL` arbitrary-`learner_id` insert holes on `attempts`, `lesson_progress`, `review_queue`, and `reports`.
  - Apply to **staging (`hmbpethyexejjvvizqpo`) ONLY** after confirming project ref.
  - Run automated RLS verification as `anon`, `child`, `parent`, and `admin` on staging and log in `SUPABASE_CHANGES.md`.

---

## Milestone 2: Priority 3 — Core Learning Loop (Lessons, Grading, Progress, XP, Coins, Hearts)

- [ ] **T2.1 — Fix All 5 Auto-Passing Question Types & Fail-Closed Validation**
  - Implement strict grading & answer-key checks for `READING_COMPREHENSION`, `WORD_BUILDER`, `SHORT_ANSWER`, `PROBLEM_SOLVING`, and `APPLICATION_REASONING` in `src/utils/answerValidation.ts` and `src/data/curriculum/contentAdapter.ts`.
  - Change unknown-type default from `return true;` to fail-closed `return false;`.
- [ ] **T2.2 — Wire Real Lesson Persistence, Practice-Mode Heart Protection & EAT Streaks**
  - Wire `DuolingoLessonModal.tsx` completion to `POST /api/game/submit-session` with `sessionNonce`; update `src/App.tsx` to apply authoritative server `StudentProfile`.
  - Ensure `isPracticeMode` never deducts hearts, and remove instant free 5-heart refill without practice.
  - Switch streak date calculation in `server/gameEngine.ts` to `Africa/Nairobi` (EAT).

---

## Milestone 3: Priority 4, 5, 6, 7 — Dashboards, Grades 1–9 Honesty, Performance & 360px Mobile Polish

- [ ] **T3.1 — Grades 1–9 Configurable Support & Honest Missing-Content States (Never Faked)**
  - Remove silent Grade 4 quest fallback for Grades 1, 2, 7, 8, and 9 in `src/data/curriculum/index.ts` and `PracticeHubView.tsx`; return honest empty/coming-soon curriculum status listing what is available vs. pending KICD verification.
  - Ensure `src/config/gradesConfig.ts` and `src/utils/themeManager.ts` support all Grades 1–9 configurably (distinct Lower Primary G1–3, Upper Primary G4–6, Junior Secondary G7–9 palettes/typography) with zero hardcoded grade checks.
- [ ] **T3.2 — Parent & Admin Dashboards: Clean Loading, Empty & Error States + Permission Checks**
  - Remove hardcoded mock `"Amina"` fallback in `ParentDashboard.tsx` when no real child exists; show a clear empty state ("Add your first child") and explicit error/retry states.
  - Verify `AdminDashboard.tsx` shows clean permission-denied, loading, empty, and error states.
- [ ] **T3.3 — Browser Screen Verification at 360px Width + Low-End Android Perf Check**
  - Start local dev server and verify real rendered screens at `360px` width (Landing, Login/Signup, Onboarding, Learner Path across Grades 1–9, Lesson Modal, Parent Dashboard, Admin Dashboard) via browser subagent.
  - Fix any horizontal overflow, clipped text, or tiny touch targets found.
- [ ] **T3.4 — Final Verification, Milestone PR & `HANDOVER.md`**
  - Run full lint, type check, all unit/integration/RLS tests, and production build.
  - Push `antigravity/completion` and open PR against `main` (do NOT merge or deploy to production).
  - Write comprehensive `HANDOVER.md` and stop.
