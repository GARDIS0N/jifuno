# Jifuno Command Center — Engineering Handoff

**Repository:** `C:\Users\Aranza\.antigravity-ide\jifuno`  
**Branch:** `feat/command-center-phase1`  
**Status:** Phases 0, 1, 2, and 3 complete, verified, packaged, and committed locally. Existing Jifuno learner app builds and passes regression tests with zero disruption.

---

## 1. What Was Built

### 1.1 Chrome Extension (`extensions/command-center/`)
- **Manifest V3** (`public/manifest.json`) with least-privilege permissions (`["sidePanel", "storage"]`), scoped `host_permissions`, strict CSP (`script-src 'self'; object-src 'self'; frame-ancestors 'none';`), and toolbar-click Side Panel activation (`src/background/serviceWorker.ts`).
- **11 Complete Operational Views:**
  1. **Overview** (`OverviewView.tsx`) — Platform status, DAU/WAU/MAU, registered learners, 5m API error stats, API reliability & learner stickiness bars, Auth/DB status, pending approvals count.
  2. **Control Plane** (`ControlPlaneView.tsx`) — Connected capabilities, enforced production guardrails, allowlisted safe runbooks, pending approval counts, and auditable execution history.
  3. **System Health** (`SystemHealthView.tsx`) — API/DB/Auth diagnostics, runtime uptime & heap memory, plus Health & Drift Monitor snapshot.
  3. **Learners** (`LearnersView.tsx`) — Role-gated (`super_admin`, `admin`, `support`) audit-logged learner lookup with masked email PII.
  4. **Payments** (`PaymentsView.tsx`) — Strictly read-only M-Pesa & subscription telemetry (`super_admin`, `admin`, `support`) with masked phone numbers (`2547***678`) and zero payment/credential exposure.
  5. **Content** (`ContentView.tsx`) — Highest-failure questions, lesson completion bars, and interactive problem-report triage (`OPEN` → `INVESTIGATING` → `RESOLVED` → `DISMISSED`).
  6. **Alerts** (`AlertsView.tsx`) — Runtime error-spike alerts + open reports with role-gated alert acknowledgment.
  7. **Incidents** (`IncidentsView.tsx`) — Role-gated incident logging and status progression (`investigating` → `identified` → `monitoring` → `resolved`).
  8. **Approvals** (`ApprovalsView.tsx`) — Human-in-the-loop approval queue with proposal creation, Approve/Reject controls, dual-control enforcement on high/critical risk, Dry-Run Preview, and Safe Runbook Execution for explicitly approved non-expired proposals only.
  9. **Audit Logs** (`AuditLogsView.tsx`) — Immutable administrative action trail (`super_admin`, `admin`, `developer`) with instant action/entity/actor filtering.
  10. **Settings** (`SettingsView.tsx`) — Endpoint configuration, server-verified capability matrix, persisted auto-refresh polling (`Off`, `15s`, `30s`, `60s`), and collapsible PII-free Client Diagnostics drawer.
- **Resilience & Security:**
  - Root `ErrorBoundary` (`src/components/ErrorBoundary.tsx`).
  - PII-free diagnostic ring buffer (`src/lib/logger.ts`, strips Bearer tokens, JWTs, emails).
  - Slow-response banner (`> 2.5s`), automatic `401` session-expiry logout, immediate `403` sign-out for non-team accounts, and honest `Not connected` / `Unavailable` banners whenever telemetry is disconnected.

### 1.2 Backend Operations API (`server/ops/`)
Mounted at `/api/ops` in `server/apiRouter.ts` and freshly bundled into `api/_vercelApp.cjs` via `npm run build:api`:
- `GET /api/ops/session`
- `GET /api/ops/overview`
- `GET /api/ops/health`
- `GET /api/ops/health-monitor`
- `GET /api/ops/alerts` & `POST /api/ops/alerts/:id/acknowledge`
- `GET /api/ops/incidents`, `POST /api/ops/incidents`, `PATCH /api/ops/incidents/:id`
- `GET /api/ops/learners`
- `GET /api/ops/payments`
- `GET /api/ops/content` & `PATCH /api/ops/reports/:id`
- `GET /api/ops/audit-logs`
- `GET /api/ops/approvals`, `POST /api/ops/approvals`, `POST /api/ops/approvals/:id/decision`, `POST /api/ops/approvals/:id/execute`

### 1.3 Database Migration, CI & Tooling
- **Production-Safe Additive Migration (Not Applied to Production):** `supabase/migrations/20261206000011_command_center_ops_tables_prod.sql` (verified on `jifuno-staging` with 0 security/health advisor warnings on `ops_*` objects; `20261206000010_command_center_ops_tables.sql` retained for staging).
- **Stable Chrome Extension ID:** `cfcjnbjpjdicoggomehlfacofccgpnoa` (deterministic via `"key"` in `extensions/command-center/public/manifest.json`; private key stored outside the repository at `C:\Users\Aranza\.antigravity-ide\jifuno-extension-keys\command-center-private.pem`).
- **CI Workflow:** `.github/workflows/ci.yml` (`command-center-extension` job + `test:command-center` in `test:all`) & `.github/workflows/ops-autonomous-audit.yml` (daily 06:00 UTC).
- **Packager & Secret Gate:** `extensions/command-center/scripts/package_extension.mjs` (`npm run package` → `jifuno-command-center-v1.0.0.zip`)
- **Live Smoke Test CLI:** `scripts/verify_command_center_live.mjs`
- **Documentation:** `docs/command-center/ARCHITECTURE_AUDIT.md`, `BACKLOG.md`, `DECISIONS.md`, `DEPLOYMENT_AND_OPERATIONS.md`, `PRODUCTION_DB_AUDIT.md`, `PR_EXECUTION_QUEUE.md`, `HANDOFF.md`.

---

## 2. How to Install, Build & Test

### Backend & Verification
```powershell
cd C:\Users\Aranza\.antigravity-ide\jifuno
npm run lint
npm run test:command-center
npm run test:security-auth
npm run build:api
npm run dev
# In a second terminal:
node scripts/verify_command_center_live.mjs http://localhost:3000 abcdefghijklmnopabcdefghijklmnop
```

### Chrome Extension
```powershell
cd C:\Users\Aranza\.antigravity-ide\jifuno\extensions\command-center
npm run typecheck
npm test
npm run package
```

### Load Unpacked in Chrome
1. Open `chrome://extensions/` and enable **Developer mode**.
2. Click **Load unpacked** and select `C:\Users\Aranza\.antigravity-ide\jifuno\extensions\command-center\dist`.
3. Pin **Jifuno Command Center** and click its icon to open the Side Panel.
4. Click the gear icon to set **Jifuno Backend URL**, **Supabase Project URL**, and **Supabase Public Anon Key**, then sign in with an authorized team account.

---

## 3. Environment Variables Needed

| Variable | Where | Purpose |
| :--- | :--- | :--- |
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | `.env.local` & Vercel | Supabase project URL for server JWT verification & extension auth |
| `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` | `.env.local` & Vercel | Public anon key used to build user-scoped RLS Supabase clients |
| `ALLOWED_EXTENSION_IDS` | Vercel (Production/Preview) | Set to `cfcjnbjpjdicoggomehlfacofccgpnoa` (stable 32-char Chrome Extension ID) |

*(Never place `SUPABASE_SERVICE_ROLE_KEY`, M-Pesa secrets, or GitHub tokens in extension config.)*

---

## 4. Known Limitations
- Until `supabase/migrations/20261123000001_command_center_ops_tables.sql` is applied to Supabase, new approval proposals, logged incidents, and alert acknowledgments fall back to an explicitly disclosed ephemeral in-memory store (`persistence: 'memory_ephemeral'`).
- Without `.env.local` configured locally, authenticated Supabase sign-in against `http://localhost:3000` returns `503 AUTH_NOT_CONFIGURED` until `SUPABASE_URL` and `SUPABASE_ANON_KEY` are added.

---

## 5. NEEDS-HUMAN Checklist
1. **[NEEDS-HUMAN]** Create `.env.local` in `C:\Users\Aranza\.antigravity-ide\jifuno` with `SUPABASE_URL` and `SUPABASE_ANON_KEY` for live authenticated local testing.
2. **[NEEDS-HUMAN]** Review and apply `supabase/migrations/20261206000011_command_center_ops_tables_prod.sql` to production `jifuno` (`gvddvgscydjzpqffwxrn`) using the pre-flight checklist below.
3. **[NEEDS-HUMAN]** Load `extensions/command-center/dist` in Chrome (`chrome://extensions/`), verify live login with a real `public.admin_roles` account, and set `ALLOWED_EXTENSION_IDS=cfcjnbjpjdicoggomehlfacofccgpnoa` in Vercel.
4. **[NEEDS-HUMAN]** Review and merge PR #107 (`feat/command-center-phase1`) when ready to deploy.

---

## 6. Production Pre-Flight Queries & Apply Order (`20261206000011_command_center_ops_tables_prod.sql`)

### Step A — Read-Only Pre-Flight Queries (Run in Production Supabase SQL Editor First)
```sql
-- 1. Confirm prerequisite functions exist (must return 2 rows)
SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('is_admin', 'has_admin_role')
ORDER BY p.proname;

-- 2. Confirm exactly 1 CHECK constraint containing 'super_admin' exists on public.admin_roles
SELECT conname, pg_get_constraintdef(oid) AS def
FROM pg_constraint
WHERE conrelid = 'public.admin_roles'::regclass
  AND contype = 'c'
  AND pg_get_constraintdef(oid) LIKE '%super_admin%';

-- 3. Confirm every existing role in public.admin_roles is inside the allowed superset (must return 0 rows)
SELECT DISTINCT role
FROM public.admin_roles
WHERE role NOT IN (
  'super_admin', 'admin', 'content_admin', 'read_only_admin',
  'developer', 'content_editor', 'support', 'finance', 'analyst', 'viewer'
);

-- 4. Confirm none of the three new ops_* tables already exist with conflicting schemas
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('ops_approval_proposals', 'ops_alerts', 'ops_incidents');
```

### Step B — Exact Production Remediation & Apply Order
- [ ] **1. Backup:** Create a manual backup / verify PITR snapshot on production Supabase (`gvddvgscydjzpqffwxrn`).
- [ ] **2. Run Pre-Flight Queries (Step A):** Confirm (1) returns `is_admin()` + `has_admin_role(text[])`, (2) returns **exactly 1** constraint row, (3) returns **0 unexpected roles**, and (4) returns 0 conflicting tables.
- [ ] **3. Apply Migration:** Run `supabase/migrations/20261206000011_command_center_ops_tables_prod.sql` in production Supabase SQL Editor (wrapped in its implicit transaction; aborts cleanly if any guard fails).
- [ ] **4. Post-Apply Verification (Read-Only):**
  ```sql
  -- Verify RLS enabled on all 3 tables
  SELECT tablename, rowsecurity FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename IN ('ops_approval_proposals', 'ops_alerts', 'ops_incidents');

  -- Verify trigger attached
  SELECT tgname FROM pg_trigger
  WHERE tgrelid = 'public.ops_approval_proposals'::regclass AND NOT tgisinternal;

  -- Verify ops_incidents has SELECT, INSERT, UPDATE only (no DELETE)
  SELECT policyname, cmd FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'ops_incidents' ORDER BY cmd;
  ```
- [ ] **5. Run Supabase Advisors:** Open Security & Health Advisors in Supabase Dashboard and confirm 0 warnings on `ops_*` objects.
- [ ] **6. Configure Vercel & Deploy:** Set `ALLOWED_EXTENSION_IDS=cfcjnbjpjdicoggomehlfacofccgpnoa` in Vercel, then merge PR #107 to deploy `/api/ops/*`.
