# Jifuno Command Center — Engineering Architecture Audit

**Date:** 2026-11-22  
**Scope:** Phase 0 Engineering Audit of the existing Jifuno Learning Platform (`GARDIS0N/jifuno`) and companion Admin Dashboard (`GARDIS0N/jifuno-admin`) prior to building the **Jifuno Command Center** Chrome Extension (Manifest V3).  
**Status:** Verified from repository source files. Clearly separates **Verified Existing Functionality** from **Proposed / Phase 1–2 Additions**.

---

## 1. Verified Existing Architecture

### 1.1 Repository Topology
Two existing repositories compose the Jifuno platform:
1. **`GARDIS0N/jifuno` (Primary Platform — Learner App + Express/Vercel API + Supabase Migrations)**
   - **Frontend Framework:** React `^19.3.1`, React DOM `^19.3.1`, TypeScript `^7.0.2`, Vite `^8.3.8`, Tailwind CSS `^4.0.0` (`@tailwindcss/vite` `^4.3.5`), `lucide-react`, `motion`.
   - **Package Manager:** `npm` (`package-lock.json`, `.npmrc`, `engines.node >= 22`, Vercel `installCommand: "npm install --legacy-peer-deps"`).
   - **Backend Runtime:** Express `^5.3.0` (`server.ts` for local dev with Vite middleware; `server/vercelApp.ts` bundled into `api/_vercelApp.cjs` via `scripts/prepare_vercel_server.ts` and served by Vercel serverless entry `api/index.ts`).
   - **Hosting & Cron:** Vercel (`vercel.json` rewrites `/api/(.*)` to `/api`, SPA fallback to `/index.html`, and 4 Vercel Cron jobs: `nightly-maintenance`, `ai-question-generation`, `weekly-summary`, `telegram-daily-quiz`).
2. **`GARDIS0N/jifuno-admin` (Companion Web Admin Dashboard — Phase 1)**
   - **Frontend Framework:** Next.js `^15.3.2` (App Router), React `^19.1.0`, TypeScript `^5.8.3`, Tailwind CSS `^4.1.6`, `@supabase/ssr` `^0.6.1`, `@supabase/supabase-js` `^2.49.4`.
   - **Security Model:** Frontend-only, uses only public anon key + authenticated session (RLS enforced), checks `is_admin()` and `has_admin_role(p_roles text[])` in `src/lib/auth/adminGuard.ts`, automatic 30-minute idle logout (`IdleLogoutWatcher.tsx`).
   - **Existing Admin Screens:** Overview, Users, Content, Reports, Audit Log.

### 1.2 Authentication & Authorization (Verified Existing)
- **Supabase Auth:** Configured via `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (client) and `SUPABASE_URL` + `SUPABASE_ANON_KEY` + `SUPABASE_SERVICE_ROLE_KEY` (server-only).
- **Express Auth Middleware (`server/authMiddleware.ts`):**
  - Parses `Authorization: Bearer <token>`.
  - Handles Parent PIN HMAC-SHA256 tokens (`server/parentSession.ts`) separately from Supabase JWTs.
  - For Supabase tokens, creates a **user-scoped Supabase client** (`createScopedSupabaseClient(token)`) and calls `client.auth.getUser(token)`.
  - Queries `public.profiles` and `public.admin_roles` under the caller's JWT (honoring RLS).
  - Never trusts `user_metadata.role` for `ADMIN` or `TEACHER` (`resolveTrustedRole` / `resolveTrustedAppRole`).
  - Attaches `req.user`, `req.resolvedRole`, `req.supabaseUser`.
- **Database Role Model (Verified in `supabase/migrations/20261105000001_baseline_live_schema_gaps.sql`):**
  - `public.profiles.role`: `CHECK (role IN ('learner', 'parent', 'teacher', 'admin'))`.
  - `public.admin_roles`: `user_id uuid PRIMARY KEY`, `role text CHECK (role = any (array['super_admin','content_editor','support']))`, RLS enabled (self-read or `super_admin` read/write).
  - RPC helpers: `public.is_admin()`, `public.has_admin_role(p_roles text[])`, `public.is_parent_of(uuid)`.
  - Note: `server/authMiddleware.ts` lists `ACCEPTED_ADMIN_ROLES = ['admin', 'super_admin', 'content_editor', 'support', 'finance', 'analyst']`, which is broader than the current `public.admin_roles` CHECK constraint (`super_admin`, `content_editor`, `support`).

### 1.3 PostgreSQL / Supabase Schema & RLS (Verified Existing)
All core tables have Row Level Security (RLS) enabled and hardened anon table grants (`20261028000001_harden_anon_table_grants.sql`):
- **Core Learning Tables:** `profiles`, `questions`, `attempts`, `reports`, `problem_reports`, `skill_mastery`, `lesson_progress`, `review_queue`, `learner_stats`, `badges`, `game_settings`.
- **Admin & Ops Tables:** `admin_roles`, `admin_audit_log` (bigint PK, `super_admin` select), `admin_audit_logs` (UUID PK, `is_admin()` select/insert), `system_health`, `notification_campaigns`.
- **Payments & Subscriptions:** `subscriptions`, `server_subscriptions`, `mpesa_payments`, `payment_transactions`, `daily_lesson_usage`, `api_rate_limits` (service_role only).
- **Parent & Bot Tables:** `parent_link_codes`, `parent_link_failures`, `parent_controls`, `family_rewards`, `telegram_subscribers`, `telegram_polls`.
- **Verified Admin RPCs:**
  - `admin_get_overview()` — learners, parents, DAU/WAU/MAU, active/trialing subscriptions, 30d revenue (KES), 7d failed payments, open reports, questions in review, D1/D7 retention.
  - `admin_search_users(p_query, p_limit)` — requires `support` role, min 3 chars, auto-writes to `admin_audit_log`.
  - `admin_set_question_status(p_question_id, p_status)` — requires `content_editor` role, auto-writes to `admin_audit_log`.
  - `get_system_health()` — requires `is_admin()`, reads `public.system_health`.
  - `get_admin_open_reports()`, `get_admin_question_failure_rates()`, `get_admin_lesson_completion_rates()`, `get_admin_daily_active_learners()`.

### 1.4 Existing API Routes, Monitoring, Error Handling & Integrations
- **API Routes (`server/apiRouter.ts`):** ~65 routes covering `/auth/*`, `/curriculum/*`, `/game/*`, `/learning/*`, `/tutor/chat`, `/parent/*`, `/teacher/*`, `/admin/*`, `/jobs/*`, `/payments/mpesa/*`, `/subscriptions/*`, `/telegram`, and `/health`.
- **Rate Limiting (`server/rateLimiter.ts`):** Dual-mode rate limiter backed by Postgres (`public.api_rate_limits`) when active, with in-memory fallback (`authRateLimiter`: 10/min, `tutorChatLimiter`: 20/min, `answerCheckLimiter`: 60/min, `generalApiLimiter`: 120/min).
- **Monitoring (`server/monitoring.ts` & `server/alertWebhook.ts`):**
  - `MonitoringService` tracks in-memory request counts (`2xx`, `4xx`, `5xx`), 5-minute sliding window latency and error rate, heap/RSS memory, and triggers `sendSystemAlert()` when `>= 5` 5xx errors occur within 5 minutes (with 15-minute cooldown per `dedupeKey`).
  - `alertWebhook.ts` posts formatted alerts to `ALERT_WEBHOOK_URL` (Slack/Discord/WhatsApp gateway).
- **Error Tracking (`src/utils/errorTracking.ts`):** Sentry (`@sentry/react`) configured in learner frontend with strict child-privacy scrubbing (no PII, no cookies, no headers, no session replay, `tracesSampleRate: 0`).
- **Payments (`server/darajaService.ts`):** Safaricom Daraja M-Pesa STK Push with timing-safe callback secret verification (`MPESA_CALLBACK_SECRET`), durable idempotency, and fail-closed production simulation flag (`ALLOW_MPESA_SIMULATION=false`).
- **Email:** No dedicated transactional email SDK (Resend/SendGrid/SMTP) is installed in `package.json`; email auth relies on Supabase Auth (`supabase/templates/recovery-otp.html`), and `/api/admin/email-logs` currently returns an empty stub array.
- **Testing Framework:** Custom isolated test runner (`scripts/run_tests_isolated.ts`) executing 50+ `tsx` test suites in `test/*.test.ts`.
- **GitHub Workflows (`.github/workflows/`):**
  - `ci.yml`: Content integrity audit, `tsc --noEmit`, full `npm test`, `npm run build`.
  - `security.yml`: `gitleaks` full-history secret scan, `npm audit --omit=dev --audit-level=high`, `semgrep`.
  - `health-monitor.yml`: Runs `node scripts/health_check.mjs --live` every 5 minutes, opening/closing GitHub issues with label `health-alert`.
  - `auto-fix.yml`: Automated workflow present in `.github/workflows/`.

---

## 2. Integration Opportunities (Safe Reuse)

| Existing Asset | Reuse Strategy for Jifuno Command Center |
| :--- | :--- |
| **Supabase Auth + `authMiddleware.ts`** | Reuse existing Supabase Auth email/password login and `createScopedSupabaseClient(token)` JWT verification. No duplicate auth system. |
| **`public.admin_roles` + `is_admin()` / `has_admin_role()`** | Reuse as the authoritative server-side team membership and role store. Extend cleanly (additively) to support `admin`, `developer`, and `viewer` alongside `super_admin` and `support`. |
| **`admin_get_overview()` & `get_system_health()` RPCs** | Call via user-scoped Supabase client inside `GET /api/ops/overview` and `GET /api/ops/health` so RLS and `is_admin()` remain enforced end-to-end. |
| **`admin_search_users()` RPC** | Call inside `GET /api/ops/learners` (gated to `super_admin`, `admin`, `support`) with automatic audit logging and PII minimization. |
| **`admin_audit_logs` / `admin_audit_log`** | Reuse for `GET /api/ops/audit-logs` and recording Command Center actions (approval proposals, decisions). |
| **`MonitoringService` (`server/monitoring.ts`)** | Expose real-time request/error/latency metrics in `GET /api/ops/overview` and `GET /api/ops/health`. |
| **`createRateLimiter()` (`server/rateLimiter.ts`)** | Reuse to create a dedicated `opsRateLimiter` (60 req/min per authenticated operator) on `/api/ops/*`. |
| **Express + Vercel API (`server/apiRouter.ts` + `api/index.ts`)** | Mount `opsRouter` at `/api/ops` so local Express and Vercel serverless serve the exact same operations API. |

---

## 3. Verified Security Risks & Architectural Gaps

1. **CORS Blocks Chrome Extension Origins (`server/corsMiddleware.ts`):**
   - Currently allows `jifuno.ke`, `*.vercel.app`, and `localhost`. Requests from `chrome-extension://<id>` are rejected.
   - **Mitigation:** Support explicit, operator-configured extension IDs via `ALLOWED_EXTENSION_IDS` (or explicit `chrome-extension://<id>` entries in `ALLOWED_ORIGINS`) — never wildcard `chrome-extension://*` in production.
2. **Vercel Serverless Missing `monitoringMiddleware` (`server/vercelApp.ts`):**
   - `server.ts` mounts `monitoringMiddleware`, but `server/vercelApp.ts` does not. Additionally, `vercelApp.ts` defines a minimal `/api/health` route before `apiRouter`, shadowing `apiRouter`'s richer `/health` check.
   - **Mitigation:** Mount `monitoringMiddleware` in `server/vercelApp.ts`. Keep `/api/ops/health` separate under `opsRouter` so existing `/health` uptime monitors are unaffected.
3. **Hardcoded Fallback Data in Existing `/api/admin/system-health`:**
   - `server/apiRouter.ts:2064` returns hardcoded metrics (`total_attempts: 142`, `active_learners_count: 24`) when Supabase is unavailable.
   - **Mitigation:** All `/api/ops/*` endpoints must strictly return real live data or an explicit `availability: 'unavailable'` / `not_connected` state — never fabricated statistics.
4. **Role Taxonomy Alignment (`public.admin_roles` vs. Command Center 5 Roles):**
   - Live `admin_roles` CHECK constraint allows `('super_admin', 'content_editor', 'support')`. Command Center requires `super_admin`, `admin`, `developer`, `support`, `viewer`.
   - **Mitigation:** Map existing roles safely in server-side `opsAuth.ts` (preserving `super_admin` and `support`, mapping `content_editor` -> `developer` and `analyst`/`finance` -> `viewer` if present) and provide an additive, non-destructive SQL migration (`docs/command-center/proposed_ops_schema.sql`) to widen the CHECK constraint when ready.
5. **Dual Audit Log Tables:**
   - Both `public.admin_audit_log` (bigint PK, `super_admin` SELECT) and `public.admin_audit_logs` (UUID PK, `is_admin()` SELECT/INSERT) exist across migrations.
   - **Mitigation:** `GET /api/ops/audit-logs` queries `admin_audit_logs` first and falls back to `admin_audit_log` if empty/missing, documenting the consolidation recommendation for Phase 2.
6. **Legacy `user_metadata` Check in Migration `20261011_04`:**
   - Early migration `20261011_04_privacy_and_roles_rls.sql` included `auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'` in `public.is_admin()`. While `server/authMiddleware.ts` properly ignores `user_metadata` for admin roles, verify in live Supabase that `public.is_admin()` checks `public.admin_roles` only and never `user_metadata`.
7. **Demo Mode Bypass Must Never Apply to `/api/ops/*`:**
   - Existing `apiRouter.ts` has `requireRoleOrDemo` which bypasses auth when `isDemoAuthEnabled()` is true.
   - **Mitigation:** `/api/ops/*` MUST NEVER bypass authentication or role checks in demo mode.

---

## 4. Missing Capabilities (Gap Analysis)

| Capability | Current Status | Phase 1 Foundation | Phase 2 Target |
| :--- | :--- | :--- | :--- |
| Dedicated `/api/ops/*` Operations API | Not present | Implemented in `server/ops/` | Expand with metrics history & webhooks |
| Human-in-the-Loop Approval System | Not present | Implemented (`opsApprovals.ts` + UI + schema proposal) | Persist to `ops_approval_proposals` table + Slack/WhatsApp approval notifications |
| Persistent Alerts & Incidents Store | Ephemeral webhook / GitHub issue only | Live alert synthesis from monitoring + open reports; honest `not_connected` state for `ops_incidents` | Provision `ops_alerts` & `ops_incidents` tables + PagerDuty/GitHub sync |
| Chrome Extension Side Panel UI | Not present | Built in `extensions/command-center/` (MV3, React, TS, Vite, Tailwind) | Chrome Web Store private/unlisted packaging + live polling/SSE |
| 5-Role Granular RBAC Matrix | 3 DB roles (`super_admin`, `content_editor`, `support`) | Server-side 5-role policy engine (`super_admin`, `admin`, `developer`, `support`, `viewer`) | Apply additive `admin_roles` constraint update in Supabase |

---

## 5. Recommended Extension Architecture (Proposed & Phase 1 Implemented)

- **Workspace Location:** `extensions/command-center/` inside `GARDIS0N/jifuno` (completely isolated `package.json`, `tsconfig.json`, `vite.config.ts`, `dist/` — zero impact on the learner app build).
- **Manifest V3 Configuration:**
  - `sidePanel` + `storage` permissions ONLY (least privilege).
  - Scoped `host_permissions` for Jifuno API (`https://jifuno.ke/*`, `https://*.jifuno.ke/*`, `https://*.supabase.co/*`, `http://localhost:3000/*`).
  - Background service worker (`src/background/serviceWorker.ts`) opens the Side Panel on extension action click.
- **Authentication Flow:**
  1. Operator signs in via Supabase Auth (`signInWithPassword`) using ONLY the public anon key.
  2. Extension immediately calls `GET /api/ops/session` with `Authorization: Bearer <access_token>`.
  3. Server verifies JWT via Supabase, checks `public.admin_roles`, resolves the 5-tier Command Center role, and returns verified permissions.
  4. If the user is a regular learner/parent/teacher or not in `admin_roles`, the server returns `403`, and the extension immediately signs out and displays an Unauthorized Access screen.
  5. On `401` (expired session), the extension clears the active session and prompts re-authentication.

---

## 6. Proposed Backend Endpoints (`/api/ops/*`)

All endpoints require:
- `opsRateLimiter` (60 req/min per operator/IP)
- Server-side Bearer JWT verification + `admin_roles` membership check (no demo-mode bypass)
- Strict role authorization per endpoint

| Method & Path | Minimum / Allowed Roles | Data Source & Behavior |
| :--- | :--- | :--- |
| `GET /api/ops/session` | Any verified team role (`viewer`+) | Verifies session & returns `{ user, role, permissions }` |
| `GET /api/ops/overview` | `viewer`+ | `admin_get_overview()` RPC + `monitoringService` + DB ping + pending approvals count; honest `unavailable` states |
| `GET /api/ops/health` | `viewer`+ | Live API metrics, DB latency probe, Auth reachability, `get_system_health()` RPC |
| `GET /api/ops/alerts` | `viewer`+ | Active monitoring error-spike alerts + open `problem_reports`/`reports` + `ops_alerts` (if table exists) |
| `GET /api/ops/incidents` | `viewer`+ | Queries `ops_incidents` if provisioned; otherwise returns honest `not_connected` state |
| `GET /api/ops/learners` | `super_admin`, `admin`, `support` | Searches via `admin_search_users` RPC (3+ chars), masks PII, records audit trail |
| `GET /api/ops/audit-logs` | `super_admin`, `admin`, `developer` | Queries `admin_audit_logs` / `admin_audit_log` under caller RLS |
| `GET /api/ops/approvals` | `viewer`+ | Lists proposals, auto-expiring overdue items; never executes rejected/expired items |
| `POST /api/ops/approvals` | `super_admin`, `admin`, `developer`, `support` | Creates a validated proposal; blocks forbidden auto-actions (`drop_database`, `delete_account`, `execute_payment`, `auto_deploy`) |
| `POST /api/ops/approvals/:id/decision` | `super_admin`, `admin` | Explicit human `approve` or `reject`; enforces non-expired, non-decided state, dual-control on critical risk, writes audit log |

---

## 7. Proposed Database Additions (Additive, Non-Destructive)

See `docs/command-center/proposed_ops_schema.sql` for the complete, idempotent SQL migration draft (NOT auto-applied to production):
1. Widen `public.admin_roles` CHECK constraint to include `('super_admin', 'admin', 'developer', 'support', 'content_editor', 'viewer')`.
2. Add `public.ops_approval_proposals` with RLS (team members can read/insert proposals; only `super_admin`/`admin` can update approval status; immutable once `rejected` or `expired`).
3. Add `public.ops_alerts` and `public.ops_incidents` with RLS restricted to verified team members (`is_admin()`).

---

## 8. Implementation Priorities

- **Phase 0 (Complete):** Repository audit, security risk identification, schema & endpoint specification.
- **Phase 1 (Current):**
  1. Backend `/api/ops/*` foundation (`server/ops/opsAuth.ts`, `opsApprovals.ts`, `opsRouter.ts`), CORS extension allowlist, Vercel monitoring hook.
  2. Chrome Extension MV3 workspace (`extensions/command-center/`) with Side Panel UI, 8-section navigation, Auth + Session verification, Overview/Health/Learners/Alerts/Incidents/Approvals/Audit Logs/Settings views.
  3. Comprehensive backend + extension security & UI tests.
- **Phase 2 (Next):**
  1. Review and apply `docs/command-center/proposed_ops_schema.sql` to staging/production Supabase.
  2. Connect GitHub Actions `health-monitor` issues and Sentry issue webhooks into `ops_alerts` / `ops_incidents`.
  3. Consolidate `admin_audit_log` and `admin_audit_logs` into a single canonical audit table.
  4. Add real-time auto-refresh controls and approved-action execution hooks (with dry-run previews and rollback plans).
