# Jifuno Phase H.4 — Grade 7 Mathematics Learner Experience Report

- **Date**: 2026-11-27
- **Branch**: `feat/phase-h1-grade-7-maths-pilot` (based on commit `2b89335`)
- **Target Environment**: Isolated Staging ONLY — `jifuno-staging` (`hmbpethyexejjvvizqpo`)

---

## 1. Features Implemented

- **Grade 7 Mathematics Discovery & Lesson Catalogue (`src/components/student/Grade7MathHub.tsx`)**:
  - Mounted directly in `StudentDashboard.tsx` for `grade-7` learners.
  - Fetches strictly `PUBLISHED` Grade 7 Mathematics lessons (`GET /api/curriculum/lessons?gradeId=grade-7&learningArea=Mathematics`) and the authenticated learner's own progress (`GET /api/curriculum/published-progress?gradeId=grade-7`).
  - Displays progress bar (`completed / published`), total stars earned, strand filter pills, loading skeleton, error state with retry, and an honest empty state when lessons are still in administrator review (zero fake/placeholder lessons or draft leaks).
- **Interactive Grade 7 Lesson Player (`Grade7MathHub.tsx`)**:
  - **Step 1 (Learn)**: Learning objectives, Kenyan real-life context, readable mathematical explanation, step-by-step worked examples, interactive activity card with mobile-friendly tip, and navigation back to the learning path.
  - **Step 2 (Practice)**: Question-by-question practice with progress bar, difficulty badge (`FOUNDATION`/`CORE`/`CHALLENGE`), accessible 48px+ option buttons, server-validated answer submission (`POST /api/curriculum/published-lesson/:id/check-answer`), and immediate correct/incorrect feedback with step-by-step explanations.
  - **Step 3 (Completion)**: Server-side re-grading and progress persistence (`POST /api/curriculum/published-lesson/:id/complete`), score %, stars (1–3), XP award, per-question review, and profile sync.
- **Server-Authoritative Answer Validation & Learner-Isolated Progress (`server/learnerPublishedContentService.ts`, `server/publishedLessonProgressService.ts`, `server/apiRouter.ts`)**:
  - `toLearnerLesson()` strips `correctAnswer` and `explanation` from `practiceQuestions` in learner DTOs so answer keys cannot be inspected prior to submission.
  - `POST /api/curriculum/published-lesson/:id/check-answer` and `/complete` strictly enforce the `PUBLISHED`-only gate (`404` for pending/rejected/approved-unpublished/draft/archived) and ignore all client-supplied answer keys, flags, or scores.
  - `GET /api/curriculum/published-progress` and `POST /api/curriculum/published-lesson/:id/complete` require authentication (`401`), reject cross-learner reads/writes (`403`), and persist to PostgreSQL `public.lesson_progress` when PostgreSQL mode is active.

---

## 2. Important Files Changed

- `server/learnerPublishedContentService.ts` — Extended learner-safe published lesson DTO (answer keys stripped) + server-authoritative `evaluatePublishedLessonAnswer` and `gradePublishedLessonSubmission`.
- `server/publishedLessonProgressService.ts` *(new)* — Learner-isolated progress persistence (`public.lesson_progress` in PostgreSQL + isolated per-learner memory fallback for tests).
- `server/apiRouter.ts` — Added `learningArea` filter and Junior School legacy exclusion on `/curriculum/lessons`; added `/curriculum/published-lesson/:id/check-answer`, `/curriculum/published-lesson/:id/complete`, and `/curriculum/published-progress` with strict `401`/`403` learner isolation.
- `src/services/cbeApi.ts` — Added typed client methods `getPublishedLessons`, `getPublishedLessonProgress`, `checkPublishedLessonAnswer`, and `completePublishedLesson`.
- `src/components/student/Grade7MathHub.tsx` *(new)* — Complete mobile-friendly Grade 7 Mathematics learner hub and 3-step interactive lesson player.
- `src/components/student/StudentDashboard.tsx` — Mounted `Grade7MathHub` for `grade-7` learners.
- `test/phase-h4-grade7-learner-experience.test.ts` *(new)* & `package.json` (`test:phase-h4`).

---

## 3. Learner Journey Exercised

Verified end-to-end via automated HTTP integration tests (`test:phase-h4`) using isolated fixtures loaded from the real 18-lesson Grade 7 Mathematics pilot dataset:
1. Authenticated Grade 7 learner fetches `/api/curriculum/lessons?gradeId=grade-7&learningArea=Mathematics` → receives only `PUBLISHED` lessons (pending and rejected fixtures excluded; `correctAnswer` and `explanation` stripped from questions).
2. Direct access to pending or rejected lessons returns `404` on lesson detail, check-answer, and complete endpoints.
3. Learner submits wrong answer with tampered client fields (`isCorrect: true`, `correctAnswer: wrongOption`) → server ignores tampered fields and returns `isCorrect: false` with canonical `correctAnswer` and explanation.
4. Learner submits correct answer → server returns `isCorrect: true`.
5. Learner A completes lesson (attempting to spoof `scorePercentage: 100`, `xpEarned: 9999`) → server re-grades 2/3 (`67%`, `2` stars, `+30 XP`) and persists progress strictly under Learner A.
6. Learner B sees `0` progress records, receives `403` when attempting to read or write Learner A's progress, and unauthenticated requests receive `401`.

---

## 4. Test & Build Results

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **PASS** (`0` errors) |
| `npm run build` (legal check + 8,746 question audit + Vite production build) | **PASS** (`0` mismatches) |
| `npm run test:phase-h4` | **6/6 PASS** |
| `npm run test:phase-h3` | **14/14 PASS** |
| `npm run test:content-review` | **11/11 PASS** |
| `npm run test:learner-delivery` | **5/5 PASS** |
| `npm run test:phase-g-staging` | **5/5 PASS** |
| `npm run test:phase-f-audit` | **5/5 PASS** |
| `npm run test:staging-roundtrip` | **6/6 PASS** |

---

## 5. Remaining Genuine Blockers

- **Human Curriculum Review & Publication (Expected Governance Gate)**: All 18 real Grade 7 Mathematics lessons on staging `hmbpethyexejjvvizqpo` are intentionally still `PENDING_ADMIN_REVIEW` until `hello@jifuno.com` (`content_admin`) approves them and `gardisonkirui11@gmail.com` (`super_admin`) publishes them. Until at least one lesson is published by a human administrator, Grade 7 learners on staging will see the honest `"Grade 7 Mathematics Lessons Are Under Review"` empty state.

---

## 6. Safety & Integrity Confirmations

- **Current Staging Content Counts (`hmbpethyexejjvvizqpo`)**: `18` `PENDING_ADMIN_REVIEW`, `0` `APPROVED`, `0` `REJECTED`, `0` `PUBLISHED`, `0` anonymous learner visibility, `2` `admin_roles` unchanged.
- **Production (`gvddvgscydjzpqffwxrn`)**: Strictly untouched.
- **Seven Pricing Working-Tree Files**: Preserved completely untouched (`server/cbeDb.ts`, `server/postgresStore.ts`, `src/services/entitlementService.ts`, `src/types/subscription.ts`, plus the 3 untracked pricing migration/rollback/test files).
- **Git State**: Nothing committed, merged, pushed, or deployed.
