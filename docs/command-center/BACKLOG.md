# Jifuno Command Center — Engineering Backlog

**Branch:** `feat/command-center-phase1`  
**Definition of "Fully Developed":**
- Manifest V3 Chrome Side Panel extension (`extensions/command-center`) builds cleanly with zero TypeScript errors, zero warnings, strict CSP, least-privilege permissions (`sidePanel`, `storage`), and passes bundle secret scanning + `.zip` packaging.
- Every `/api/ops/*` endpoint enforces server-side Supabase JWT verification + `public.admin_roles` RBAC, rate limiting, PII minimization, and audit logging.
- Every operational panel works end-to-end with verified loading, empty, unavailable/not-connected, error, 401 session-expiry, 403 unauthorized, and slow-response states.
- All backend tests, extension unit/UI tests, Vercel serverless bundle build, and live smoke tests against `http://localhost:3000` pass.

---

## Completed Foundation (Phases 0–2)

- [x] **0.1 Architecture Audit & Proposed Schema** — `docs/command-center/ARCHITECTURE_AUDIT.md`, `supabase/migrations/20261123000001_command_center_ops_tables.sql`.
- [x] **1.1 Core `/api/ops/*` RBAC & Auth Foundation** — `server/ops/opsAuth.ts`, `opsRouter.ts`, `corsMiddleware.ts` (`ALLOWED_EXTENSION_IDS`).
- [x] **1.2 Human-in-the-Loop Approvals Engine** — `server/ops/opsApprovals.ts` (forbidden auto-actions, dual-control, rejected/expired immutability, safe allowlisted runbooks with dry-run).
- [x] **1.3 Manifest V3 Chrome Side Panel UI** — `extensions/command-center/` (8 initial views, deep navy + forest green + sunshine yellow theme).
- [x] **2.1 Incidents, Alert Acknowledgment, Audit Filtering, Auto-Refresh, CI & Packager** — `server/ops/opsIncidents.ts`, `.github/workflows/ci.yml`, `package_extension.mjs`, `verify_command_center_live.mjs`.

---

## Phase 3 Backlog (Dependency-Ordered)

### [x] 3.1 Payments & Subscriptions Telemetry (`GET /api/ops/payments` + `PaymentsView`)
- **Acceptance Criteria:**
  - `GET /api/ops/payments` requires verified `super_admin`, `admin`, or `support` role (`401` unauthenticated, `403` for `viewer`/`developer`/learners).
  - Read-only telemetry only (NEVER initiates payments, refunds, or exposes `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, or `MPESA_CALLBACK_SECRET`).
  - Masks payer phone numbers (e.g., `2547***678`) before returning JSON.
  - Returns explicit `availability: 'unavailable'` with `null` metrics when Supabase is not connected (zero fabricated numbers).
  - Extension adds **Payments** navigation item + `PaymentsView.tsx` with revenue/subscription KPIs, masked recent M-Pesa transactions, failed-payment callouts, and `AccessDeniedCard` for unauthorized roles.
  - Backend + extension tests verify RBAC, phone masking, zero secret exposure, and unavailable state.

### [x] 3.2 Content Health & Problem Report Triage (`GET /api/ops/content`, `PATCH /api/ops/reports/:id` + `ContentView`)
- **Acceptance Criteria:**
  - `GET /api/ops/content` requires any verified team role (`viewer`+); returns hardest questions (`get_admin_question_failure_rates`), lesson completion rates (`get_admin_lesson_completion_rates`), and open problem reports (`get_admin_open_reports`), or honest `unavailable` state.
  - `PATCH /api/ops/reports/:id` requires `super_admin`, `admin`, `developer`, or `support`; validates status (`OPEN` | `INVESTIGATING` | `RESOLVED` | `DISMISSED`), updates under caller RLS, and writes an audit log entry.
  - Extension adds **Content** navigation item + `ContentView.tsx` with hardest-questions list, lesson completion metrics, and interactive report status triage controls.
  - Backend + extension tests verify role enforcement, input validation, and UI states.

### [x] 3.3 Health & Drift Monitor Integration (`GET /api/ops/health-monitor` + `SystemHealthView` upgrade)
- **Acceptance Criteria:**
  - `GET /api/ops/health-monitor` requires any verified team role (`viewer`+); reads `public.system_health` RPC (if connected) and repository `scripts/health_known_gaps.json` / `health-report.md` safely (read-only, sanitized).
  - Never exposes private GitHub tokens or service-role keys.
  - `SystemHealthView.tsx` displays Health & Drift Monitor status alongside API/DB/Auth diagnostics.

### [x] 3.4 Extension Resilience: Error Boundary, PII-Free Logger, Slow-Response Banner & Persisted Auto-Refresh
- **Acceptance Criteria:**
  - Root `ErrorBoundary` component catches unexpected React errors and offers a clean recovery button without white-screening.
  - `src/lib/logger.ts` records bounded, PII-free diagnostic events (endpoint path, status code, latency ms, timestamp — strips tokens/emails/passwords) viewable & exportable in `SettingsView.tsx`.
  - `autoRefreshSec` preference persists in `chrome.storage.local` / `localStorage` via `src/lib/storage.ts`.
  - Slow-response indicator appears when an `/api/ops/*` request takes longer than 2.5 seconds.
  - Unit tests verify `ErrorBoundary`, logger scrubbing, and `autoRefreshSec` persistence.

### [x] 3.5 Full Verification, Vercel Serverless Bundle Rebuild & Clean Extension Package
- **Acceptance Criteria:**
  - `scripts/verify_command_center_live.mjs` updated to check all `/api/ops/*` endpoints (including `/payments`, `/content`, `/health-monitor`).
  - `npm run lint`, `npm run test:command-center`, `npm run build:api`, `npm run test:security-auth` all pass.
  - Extension clean build (`rm -rf dist && npm run typecheck && npm test && npm run package`) passes with 0 errors and 0 warnings.
  - Live smoke test passes against `http://localhost:3000`.

### [x] 3.6 Final Handoff Documentation (`docs/command-center/HANDOFF.md`)
- **Acceptance Criteria:**
  - Covers architecture summary, every implemented endpoint & UI view, install & test commands, env vars needed, known limitations, and `NEEDS-HUMAN` items.

### [x] 4.1 Control Plane Module (`GET /api/ops/control-plane` + `ControlPlaneView.tsx`) & Live Staging Verification
- **Acceptance Criteria:**
  - `GET /api/ops/control-plane` exposes active capabilities, enforced production guardrails, pending approvals count, executed runbooks, active incidents, and auditable recent execution ledger under server-side RBAC.
  - `ControlPlaneView.tsx` integrated into Chrome Side Panel navigation (11 views total).
  - `command_center_ops_tables` applied and verified on `jifuno-staging` (`hmbpethyexejjvvizqpo`) with 0 Supabase security advisor warnings and live `localhost:3000` DB connectivity.
  - Feature branch `feat/command-center-phase1` pushed to GitHub and Pull Request #107 opened.

### [x] 4.2 Autonomous Execution Engine, Self-Healing, Emergency STOP & Phase D Production DB Audit
- **Acceptance Criteria:**
  - Persistent file-backed task queue (`server/ops/opsExecutionEngine.ts`, survives backend restarts) with strict lifecycle (`PENDING -> PLANNING -> EXECUTING -> VERIFYING -> COMPLETED`), priority scheduling, deduplication, bounded retries, failure classification, timeouts, checkpoints, audit trails, and Emergency STOP / Super Admin Resume.
  - Side Panel `ControlPlaneView.tsx` exposes live agent status, Emergency STOP / Resume, active task, queue/failed counts, and recovery controls.
  - Scheduled 24/7 non-destructive daily audit workflow added at `.github/workflows/ops-autonomous-audit.yml` (honest GitHub Actions cadence; does not claim local 24/7 autonomy).
  - Read-only Production vs. Staging DB Audit (`docs/command-center/PRODUCTION_DB_AUDIT.md`) and Dependency-Aware PR Queue (`docs/command-center/PR_EXECUTION_QUEUE.md`) published.
  - Comprehensive engine test suite (`test/command-center-execution-engine.test.ts`) + extension tests (14/14) pass.

---

## NEEDS-HUMAN Items (External / Production Actions)
- **[NEEDS-HUMAN]** Populate `.env.local` in `C:\Users\Aranza\.antigravity-ide\jifuno` with `SUPABASE_URL` and `SUPABASE_ANON_KEY` (and test with a real `public.admin_roles` account) for live authenticated local testing.
- **[NEEDS-HUMAN]** Review and apply `supabase/migrations/20261123000001_command_center_ops_tables.sql` in Supabase SQL Editor (staging first, then production).
- **[NEEDS-HUMAN]** Set `ALLOWED_EXTENSION_IDS` in Vercel environment variables after loading the unpacked extension in Chrome and copying its 32-character Extension ID.
- **[NEEDS-HUMAN]** Open Chrome (`chrome://extensions/` → Load unpacked → `extensions/command-center/dist`) to visually inspect the live Side Panel with a real Supabase admin session.
- **[NEEDS-HUMAN]** Push `feat/command-center-phase1` to GitHub and open a Pull Request when ready to deploy.
