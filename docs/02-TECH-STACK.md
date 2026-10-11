# Jifuno — Tech Stack

Version 1.0 · 11 Oct 2026
(Doc 2 of 6. Read with `01-PRD.md`.)

Rule for builders: **use only what is listed here.** Do not swap libraries, add a new framework, or change the database without updating this file first.

---

## 1. What is in the repo today (found 11 Oct 2026)

| Layer | Today | Status |
|---|---|---|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS 4 (`@tailwindcss/vite`) | Keep |
| Animation / icons | `motion` 12, `lucide-react`, `canvas-confetti` | Keep |
| Sound | Web Audio API synthesis (`src/utils/soundEffects.ts`) | Keep |
| Backend | Express 4 run with `tsx` (`server.ts`), routes in `server/apiRouter.ts` | Keep, restructure |
| Game rules | `server/gameEngine.ts` (XP, levels, streaks, grading) | Keep, fix |
| AI tutor | `@google/genai`, model `gemini-2.5-flash`, plus local rule-based fallback (`server/tutorEngine.ts`) | Keep |
| Database | JSON file `data/cbe_database.json` loaded by `server/cbeDb.ts` | **Replace** |
| Auth | Fake "current user" global on server | **Replace** |
| Supabase | `@supabase/supabase-js` installed, client in `src/services/supabaseClient.ts`, but no tables are used | **Adopt** |
| Firebase | `firebase` + `firebase-applet-config.json` (used by the Jarvis Google sign-in) | **Remove** from Jifuno |
| Hosting | Vercel (`vercel.json`; `api/index.ts` serverless entry; SPA rewrite) | Keep |
| Tests | `tsx test/e2eTestRunner.ts` (`npm test`), custom assertions | Keep, extend |
| Jarvis app | `src/App.tsx`, `HUDHeader`, `ArcReactor`, `server.ts` Jarvis routes, `api/index.ts` Jarvis routes, `.backup_*` folders, `data/{schedule,memories,projects,accountability,manager_memory}.json` | **Move to its own repo** |

## 2. Target stack

### Frontend
- **React 19 + Vite 8 + TypeScript + Tailwind CSS 4.** Mobile-first. Single-page app.
- **Routing:** add `react-router-dom` (the app currently switches views with state; real URLs are needed for deep links, back button and parent/teacher sharing).
- **State:** React state and context. Add `@tanstack/react-query` for server data (caching, retries on weak networks). No Redux.
- **Animation:** `motion`, GPU-only (`transform`, `opacity`), honour `prefers-reduced-motion` (`src/utils/motion.ts`).
- **Icons:** `lucide-react` plus emoji for world/subject icons (zero asset cost).
- **i18n:** keep the in-house `src/utils/i18n.ts` (en/sw, saved as `jifuno_preferred_lang`). Content is bilingual in the data (`LocalizedText {en, sw}`).
- **Fonts:** Nunito (variable, self-hosted subset, Latin) with the system stack as fallback. See doc 04.
- **Budget:** ≤ 150 KB gzipped JS for the first screen, ≤ 20 KB CSS, lazy-load dashboards (parent, teacher, admin) and the lesson engine.

### Backend
- **Express API** stays as the **only place that grades answers, awards XP/coins/hearts/streaks, spends coins, and calls Gemini.** The browser never decides these.
- Runs locally via `npm run dev` and on Vercel through `api/index.ts`.
- Validate every request body with **zod** (add dependency). Reject unknown fields.
- Auth middleware verifies the Supabase JWT on every route except `/api/guest/*` and `/api/health`.
- Rate-limit `/api/tutor/chat` and auth routes (`express-rate-limit`).

### Database and auth: Supabase (Postgres)
- **Supabase Auth** for parents, teachers and admins (email + password; Google optional later).
- **Learners:** child profiles owned by a parent (or enrolled by a teacher). Learner sign-in options are open question #3 in the PRD; the schema supports both.
- **Row Level Security (RLS) on every table.** Details in `05-BACKEND-SCHEMA.md`.
- **Content tables** (curriculum, lessons, questions) live in Postgres; correct answers live in a separate table that clients cannot read.
- Migrations are SQL files in `supabase/migrations/`, applied in order, never edited after merge.
- Region: choose the closest available to Kenya for latency.
- Environment variables only, no hardcoded keys:

| Variable | Where | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | browser | public |
| `VITE_SUPABASE_ANON_KEY` | browser | public (publishable) key, protected by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | never in `VITE_*`, never committed |
| `GEMINI_API_KEY` | server only | tutor |
| `APP_URL` | server | callbacks, CORS |

### AI tutor
- Gemini `gemini-2.5-flash` via `@google/genai`, called only from the server.
- System prompt stays in `server/tutorEngine.ts`. Add: topic guard (curriculum only), no personal data requests, max reply length, Kiswahili/English follow the learner's language setting.
- Fallback to the local Socratic engine on error or when no key is set.
- Log token use per day; set a daily cap per learner.

### Hosting and delivery
- **Vercel** for web + serverless API. Production, preview (per PR) and local environments with separate Supabase projects (`jifuno-dev`, `jifuno-prod`).
- **Domain/DNS and TLS:** managed on Vercel.
- **Monitoring:** Vercel logs and runtime errors first; add Sentry (free tier) before launch. Product analytics: Supabase `analytics_events` table, no third-party trackers on child screens.
- **CI:** GitHub Actions: `npm ci`, `npm run lint` (`tsc --noEmit`), `npm test`, `npm run build` on every PR.

### Later (not now)
- M-Pesa Daraja STK Push for premium (Phase 7), via a server route and a `payments` table.
- WhatsApp weekly report via a Business API provider (e.g. Africa's Talking or Meta Cloud API) (Phase 7).
- PWA / offline lesson packs.

## 3. Repo layout (target)

```
jifuno/
  docs/                      ← these six documents
  src/
    app/                     ← routes, providers, shell (replaces Jarvis App.tsx)
    components/              ← existing folders kept
    data/curriculum/         ← typed source content (single source of truth, see doc 05)
    services/                ← cbeApi.ts, supabaseClient.ts (env only)
    types/                   ← cbe.ts merged with curriculum types
    utils/                   ← i18n, motion, soundEffects, avatars
  server/
    apiRouter.ts  gameEngine.ts  tutorEngine.ts
    middleware/auth.ts  middleware/validate.ts
    repositories/            ← replaces cbeDb.ts (Supabase queries)
  api/index.ts               ← Vercel entry (Jifuno routes only)
  supabase/
    migrations/  seed/       ← SQL + generated content seed
  test/                      ← e2e + unit tests
```

Delete from this repo: `.backup_master_prompt`, `.backup_pre_audit`, `.backup_pre_voice_fix`, `firebase-applet-config.json`, `metadata.json` (Jarvis), `scratch/` (one-off generators; move any still-useful ones to `scripts/`), `data/*.json` except content seeds that are re-imported to Postgres, and all Jarvis routes in `server.ts` and `api/index.ts`.

## 4. Coding conventions

- TypeScript strict. No `any` in new code (existing `selectedAnswer: any` becomes a discriminated union per question type).
- One component per file, props typed, files < 300 lines (split big ones; `server.ts` is 3,500 lines today because of Jarvis).
- Tailwind utility classes using tokens from doc 04; no hardcoded hex in components.
- Every learner-facing string goes through i18n or `LocalizedText`.
- Accessibility: buttons are `<button>`, 48 px minimum touch targets, visible focus ring, `aria-live` for feedback, colour is never the only signal.
- Errors shown to children are friendly and in their language; technical detail goes to logs.
- Commit messages: imperative, one change each.

## 5. Testing

| Layer | Tool | What |
|---|---|---|
| Unit | `tsx` test runner (extend `test/e2eTestRunner.ts` or add Vitest later) | Grading for **all 12 question types**, level thresholds, streak edge cases, shop purchases, reward caps |
| Content | `validator.ts` run in CI | Teach cards present, bilingual, ≥ 8 questions, hints/explanations non-empty, prerequisites resolve |
| API | Request tests against local server | Auth required, role checks, a student cannot read another student, answers never leak in `GET /game/mission/:id` |
| RLS | SQL tests (`supabase test db` or scripted) | Parent sees only own children; teacher sees only own classes; anon sees nothing private |
| E2E | Playwright (add in Phase 6) | Guest quest, sign-up, finish a quest, shop purchase, parent view |
| Manual | Real Android phone, 3G throttling | Every release |

## 6. Decisions and reasons

| Decision | Reason |
|---|---|
| Supabase over staying on JSON/Firebase | Relational data (grade → quest → question), RLS for child safety, free tier to start, already in `package.json` |
| Keep Express instead of rewriting to Edge Functions | Working code, shared TypeScript with the client, one deploy on Vercel |
| Server-authoritative grading | Prevents cheating and keeps correct answers out of the browser |
| Keep Gemini | Already integrated with a safe local fallback |
| Remove Firebase | Only used by Jarvis; two auth systems would confuse learners' accounts |
| Keep the app web-first | Fastest to ship; wrap in a native shell later if needed |
