# Jifuno — Implementation Plan

Version 1.0 · 11 Oct 2026
(Doc 6 of 6. Read last, with the other five.)

What gets built, in what order, and how we know each step is done. Each phase ends with a **"Done means"** checklist. Do not start a phase until the previous one is done, except where noted.

Phases map to PRD fixes (R1–R9 in `01-PRD.md` §8).

---

## Overview

| Phase | Goal | Fixes | Rough size |
|---|---|---|---|
| 0 | Separate and stabilise: make Jifuno the thing that runs | R2, R7, R8, R6 | 1–2 days |
| 1 | Real accounts and a real database | R3, R4, R9 | 1–2 weeks |
| 2 | Server-authoritative game engine, all 12 question types | R1, R5 | 1 week |
| 3 | Learner experience redesign (Duolingo-style) | – | 2 weeks |
| 4 | Content depth for the first subjects | – | ongoing, start in parallel from Phase 1 |
| 5 | Parent, teacher and admin | – | 1–2 weeks |
| 6 | Safety, privacy, testing, launch | – | 1–2 weeks |
| 7 | After launch: payments, WhatsApp, offline | – | later |

Sizes assume one developer working with an AI builder. Adjust to your real hours (you also study full-time).

## Working rules for every phase

1. Work on a branch, open a PR, Vercel preview must build.
2. `npm run lint`, `npm test`, `npm run build` pass before merge.
3. One phase = a few small PRs, not one giant one.
4. Update docs 01–06 in the same PR when a decision changes.
5. Never commit secrets. `.env` stays local; use Vercel/Supabase environment settings.
6. After each phase, test on a real Android phone on a slow connection.

---

## Phase 0 — Separate and stabilise

Why first: the repo currently boots the JARVIS assistant (`src/App.tsx`), and Jifuno's screens are not mounted.

| # | Task | Detail |
|---|---|---|
| 0.1 | Move Jarvis out | Create a new repo for Jarvis. Move `src/App.tsx` (Jarvis), `HUDHeader`, `ArcReactor`, `TimerHUD`, `TodayCard`, `ScheduleDrawer`, `ProjectsDrawer`, `MemoryDrawer`, `AccountabilityModal`, `SettingsDrawer`, `VisionModal`, `SummarizeModal`, `QuickActions`, `LiveTranscript`, `FocusSessionHUD`, `Celebration`, `GoogleSignInButton`, `src/services/google*.ts`, `src/types/jarvis.ts`, `src/utils/audio.ts`, Jarvis routes in `server.ts` and `api/index.ts`, and `data/{schedule,memories,projects,accountability,manager_memory}.json` |
| 0.2 | Delete clutter | `.backup_master_prompt`, `.backup_pre_audit`, `.backup_pre_voice_fix`, `metadata.json`, `firebase-applet-config.json`; drop `firebase`, `isomorphic-git`, `ws` from `package.json` if no longer used; move useful `scratch/` generators to `scripts/` |
| 0.3 | New app shell | Create `src/app/App.tsx` that mounts the Jifuno flow: Welcome → login → `StudentDashboard` / `ParentDashboard` / `TeacherDashboard` / `AdminDashboard`, plus the lesson modal (`DuolingoLessonModal`). Add `react-router-dom` with the route map from doc 03 |
| 0.4 | Slim server | Reduce `server.ts` to: Express, JSON body limit (lower than 25 MB), `apiRouter`, static/Vite middleware. Make `api/index.ts` the same Jifuno-only app |
| 0.5 | Env cleanup | Remove hardcoded Supabase URL/key fallbacks in `supabaseClient.ts`; update `.env.example` to the variables in doc 02; remove the AI Studio comments |
| 0.6 | Rename tokens | Replace Jarvis names in `src/index.css`; add the tokens from doc 04 |
| 0.7 | Purge test users | Remove the 171 test students/users from the seed so no fake learners appear |
| 0.8 | Docs | Put these six files in `/docs`; rewrite `README.md` to describe Jifuno only |
| 0.9 | Rotate keys | If any key was ever committed (Supabase key fallback, Firebase config, any Gemini key), rotate it in the provider dashboards |

**Done means:** `npm start` opens the Jifuno Welcome screen; you can play the guest quest and the demo learner flow end to end; `grep -ri jarvis src server api` returns nothing; `npm test` and `npm run build` pass; the repo has no `.backup_*` folders.

---

## Phase 1 — Real accounts and a real database

| # | Task | Detail |
|---|---|---|
| 1.1 | Supabase projects | Create `jifuno-dev` and `jifuno-prod`. Enable email auth with email verification. Configure site URL and redirect URLs for localhost, Vercel previews and production |
| 1.2 | Migrations | Implement doc 05: `0001_init.sql` (enums, tables), `0002_rls.sql` (policies, helpers, column grants), `0003_seed_reference.sql` (grades, badges, shop items, worlds) |
| 1.3 | Content import | `scripts/import-content.ts` per doc 05 §7. Run on dev; check counts against the seed (716 quests, 8,692 questions expected, minus anything rejected by the validator) |
| 1.4 | Server auth | `middleware/auth.ts` verifies the Supabase JWT, attaches `req.user` and role; remove the global `currentUserId`, `/auth/switch-role` (dev-only behind `NODE_ENV !== 'production'`), role-from-body in `/auth/register` |
| 1.5 | Role guards | `requireRole('PARENT')`, `requireRole('TEACHER')`, `requireRole('ADMIN')` on every dashboard and admin route. A student id in a request must belong to the caller |
| 1.6 | Repositories | Replace `cbeDb.ts` with `server/repositories/*` using the Supabase service client. Keep function names where practical so `gameEngine` changes are small |
| 1.7 | Client auth | `signUpWithEmail`, `signInWithEmail`, `signOut`, session restore (functions already exist in `supabaseClient.ts`). Add login/sign-up/forgot-password screens and the parent "Add child + consent" flow (doc 03 §1.3–1.5) |
| 1.8 | Types | Generate DB types; remove duplicated hand-written types; keep curriculum authoring types |
| 1.9 | Env and deploy | Set env vars on Vercel (preview → dev Supabase, production → prod Supabase). Deploy a preview |

**Done means:** a parent can sign up, verify email, add a child with consent, and the child's profile persists across refreshes and devices; another parent cannot read it (verified with two test accounts); `GET /api/game/mission/:id` contains no answer fields; `data/cbe_database.json` is no longer read at runtime; RLS tests pass.

---

## Phase 2 — Server-authoritative game engine

| # | Task | Detail |
|---|---|---|
| 2.1 | Grade all 12 types | Extend `evaluateQuestionAnswer`: NUMBER_ENTRY (value ± tolerance, unit), IMAGE_LABEL (hotspot id matches), LISTEN_CHOOSE (option id), READING_COMPREHENSION (option id or accepted text), WORD_BUILDER (sentence equality, normalised spacing and case), KENYAN_MONEY (numeric KES total or denomination multiset). Unknown type must **throw**, not return false |
| 2.2 | Tests first | One test per type (right, wrong, edge: whitespace, case, decimals, Kiswahili characters), plus level thresholds, streak (same day, next day, gap, freeze), failing reward, perfect bonus |
| 2.3 | Reward rules | Implement PRD §6 including replay reduction; add `is_first_pass` to attempts |
| 2.4 | Hearts | Computed refill (+1 per 15 min); allow 0 hearts; `OutOfHeartsModal` reachable; practice completion gives +1 heart once per window |
| 2.5 | Transactions | Submit-session writes attempt, answers, ledgers, mastery, badges in one DB transaction (Postgres function or Supabase RPC). Idempotency key per submission so retries don't double-reward |
| 2.6 | Mastery rule | First answer per question per attempt only; ignore rapid replays |
| 2.7 | Shop | Costs from `shop_items`; inventory and effects persisted (Hint Owl currently does nothing persistent); Streak Freeze consumed on use |
| 2.8 | Tutor hardening | Zod-validate input; length caps; topic guard; per-learner daily limit; log to `tutor_logs` only with consent |
| 2.9 | Anti-abuse | Rate limit submit-session and tutor; reject impossible answers (e.g. total time < 1 s per question) by flagging |

**Done means:** tests prove every one of the 12 types grades correctly from the server; replaying a quest 10 times does not farm XP; a failed submission retry never double-pays; a student can reach 0 hearts and see the Out-of-Hearts screen.

---

## Phase 3 — Learner experience redesign (Duolingo-style)

Implements docs 03 and 04.

| # | Task | Detail |
|---|---|---|
| 3.1 | Design tokens and fonts | Tokens in `index.css`, Nunito self-hosted, light + dark themes |
| 3.2 | Shell | HUD + bottom tabs on mobile, sidebar on desktop, route-based tabs (`/learn`, `/practice`, `/dukani`, `/me`) |
| 3.3 | Learning path | Winding trail with node states (done / current / locked / boss), quest preview sheet, strand mastery rings |
| 3.4 | Lesson player | Teach cards phase, question phase with the shared feedback bar, result phase; exit confirmation; resume after reload |
| 3.5 | 12 question UIs | Bring all question components into one visual family (doc 04 §5); tap-alternative to drag for Ordering; numeric keypad for Number entry |
| 3.6 | Hearts, streak, coins | Cracked-heart, flame tiers, counters; calm refill timer; Out-of-Hearts modal |
| 3.7 | Dukani | Real inventory, confirm sheet, clear "can't afford" state |
| 3.8 | Welcome | Remove demo picker in production; fix marketing claims (WhatsApp, screen time) |
| 3.9 | Accessibility | Focus rings, `aria-live`, screen reader labels, reduced motion toggle, 200% zoom check, contrast check |
| 3.10 | Performance | Route-level code splitting; verify ≤ 150 KB gz JS first load; image lazy-loading; test on throttled 3G |

**Done means:** a new learner can sign in, find today's quest in one tap, finish it, see rewards and start the next one without help; all 12 question types render and work on a 360 px phone; Lighthouse mobile performance ≥ 85 and accessibility ≥ 95; sound/motion toggles work.

---

## Phase 4 — Content depth (start alongside Phase 1)

Content is the product. Do not wait for Phase 3 to start.

| # | Task | Detail |
|---|---|---|
| 4.1 | Extend validator | Enforce PRD §7: teach cards (3–5, bilingual, worked examples), ≥ 8 questions, ≥ 3 types, 3 difficulties, hints/explanations present, prerequisites resolve. Fail CI on violations |
| 4.2 | Audit existing content | Run the validator across Grades 3–6; produce a report of quests failing the bar (counts by subject) |
| 4.3 | First deep set | Pick the PRD open-question #4 subjects (suggested: Grade 4 Mathematics, English, Kiswahili, Science). Rewrite thin quests to the standard, using the existing generator scripts as a base |
| 4.4 | Add missing types | Write NUMBER_ENTRY and KENYAN_MONEY (Maths), LISTEN_CHOOSE (Kiswahili/English), READING_COMPREHENSION (English/Kiswahili), IMAGE_LABEL (Science), WORD_BUILDER (languages) |
| 4.5 | Human review | A teacher or Gardison reviews maths, language and cultural accuracy; set `reviewed_by`, then PUBLISHED. Check against official KICD designs and update `sourceStatus` |
| 4.6 | Kiswahili review | A native Kiswahili speaker reviews all `sw` text |
| 4.7 | Pipeline | Admin dashboard flow DRAFT → REVIEW → APPROVED → PUBLISHED |

**Done means:** every PUBLISHED quest passes the validator and has a recorded human review; the first four Grade-4 subjects are fully at standard.

---

## Phase 5 — Parent, teacher, admin

| # | Task | Detail |
|---|---|---|
| 5.1 | Parent dashboard | Real children list, strand mastery in plain words, recent sessions, weekly minutes, inactivity alert, child detail |
| 5.2 | Parent controls | Class-join permission, export child data (JSON/CSV), delete child data with typed confirmation, revoke consent |
| 5.3 | Teacher dashboard | Create class with code, roster, assign quest (with due date), class strand heat-map, student drill-down |
| 5.4 | Class join | Learner enters code, consent check, appears in roster |
| 5.5 | Admin dashboard | Question table with filters, editor, status workflow, review stamps, audit log, red flags for substandard quests |
| 5.6 | Remove or build | Decide WhatsApp and screen time: build later (Phase 7) or keep out of the UI |

**Done means:** a teacher can create a class, a learner joins with a code, the teacher assigns a quest, the learner completes it, and the teacher sees the result; a parent can view, export and delete their child's data; an admin can publish a reviewed quest and see it live.

---

## Phase 6 — Safety, privacy, testing, launch

| # | Task | Detail |
|---|---|---|
| 6.1 | Security review | Check every route for auth + role + ownership; try to read another child's data; try to fetch answers; try role escalation; confirm service role key never reaches the browser bundle (`grep` the build) |
| 6.2 | RLS tests | Automated tests for each policy in doc 05 §4 |
| 6.3 | Privacy | Privacy notice (English and Kiswahili), consent text and version, retention jobs (tutor logs 30 days, analytics 13 months), data export/delete verified |
| 6.4 | Legal | Kenyan lawyer review; Data Protection Act, 2019 registration with the ODPC as needed; terms of use |
| 6.5 | E2E tests | Playwright: guest quest, sign-up/consent, finish quest, shop purchase, hearts at zero, parent view, teacher assignment |
| 6.6 | Monitoring | Sentry, Vercel logs, uptime check, Supabase backups confirmed, alerting on errors and on Gemini quota |
| 6.7 | Cost guard | Gemini daily caps; Supabase plan limits checked; Vercel function limits checked |
| 6.8 | Device testing | At least 3 real Android phones (low, mid, high), Chrome and Samsung Internet; slow 3G; small screen 360 px |
| 6.9 | Pilot | 10–20 real learners from one school with teacher support for 2 weeks; collect feedback; fix top issues |
| 6.10 | Launch checklist | Production env vars set, prod Supabase seeded with PUBLISHED content only, domain/TLS, test users removed, README and support email ready |

**Done means:** all checklists above pass; pilot learners finish quests without help; no P1 bugs open; privacy and consent flows reviewed.

---

## Phase 7 — After launch

- **Payments:** M-Pesa Daraja STK Push, parent-only purchase with a parental gate, `payments` table, receipts. Define free vs premium first (PRD open question #2).
- **WhatsApp weekly reports** via a Business API provider; opt-in only.
- **Offline / PWA:** cache published lesson packs for the learner's grade; sync submissions when online.
- **More content:** Grades 1–2 and JSS; more subjects; more worlds.
- **Teacher tools:** CSV export, rubric reports aligned to KICD.
- **Native wrapper** (Capacitor) if needed for app stores.

---

## Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Content accuracy errors (maths, Kiswahili, KICD alignment) | High | High | Human review gate, `sourceStatus` honesty, teacher reviewers |
| Child data breach | Low | Very high | RLS everywhere, minimal data, no service key in browser, security review, no third-party trackers |
| AI tutor says something unsuitable | Medium | High | Topic guard, length caps, local fallback, flagged log review, daily caps |
| Data cost / slow loading | High | Medium | 150 KB budget, lazy-loading, skeletons, later offline packs |
| Gemini or Supabase cost spikes | Medium | Medium | Daily caps, monitoring, free-tier alerts |
| Scope creep (Jarvis mixed in again) | Medium | Medium | Separate repos; builders must read docs first |
| Builder (human or AI) swaps stack or edits answer logic on client | Medium | High | Doc 02 rules, server-only grading tests |
| Solo builder time (full-time studies) | High | Medium | Small PRs, phase gates, ship Phases 0–3 as the first public beta |

## Suggested first week

1. Day 1: Phase 0.1–0.2 (create Jarvis repo, delete clutter) and 0.3 (new shell). 
2. Day 2: 0.4–0.9, tag `v0.1-jifuno-only`.
3. Day 3–4: Supabase projects and `0001_init.sql`, import script on dev.
4. Day 5–7: Auth middleware, parent sign-up and child consent flow; start Phase 4.1 (validator) in parallel.

## Prompt to give your AI builder at the start of each session

> Read `/docs/01-PRD.md` to `/docs/06-IMPLEMENTATION-PLAN.md`. We are on **Phase N, task N.x**. Follow the stack in doc 02, the screens in doc 03, the tokens in doc 04 and the schema/RLS in doc 05. Do not change grading, rewards or auth on the client. Make the smallest change that satisfies the task's "Done means", add or update tests, and tell me which doc lines you changed.
