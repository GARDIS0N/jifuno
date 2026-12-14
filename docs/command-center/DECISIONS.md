# Jifuno Command Center — Architecture & Engineering Decisions Log

This document records autonomous engineering decisions made while implementing Phases 0–3 of the Jifuno Command Center.

---

## DEC-001: Dedicated Extension Workspace (`extensions/command-center/`)
- **Decision:** Keep the Chrome Extension in an isolated workspace `extensions/command-center/` with its own `package.json`, `tsconfig.json`, `vite.config.ts`, and `dist/` inside the `jifuno` repository.
- **Rationale:** Guarantees zero risk to the learner app's Vite build, dependencies, or Vercel static output, while allowing shared CI and atomic PRs alongside `server/ops/*`.

## DEC-002: Strictly Read-Only Payments Telemetry (`GET /api/ops/payments`)
- **Decision:** Expose M-Pesa payment and subscription health strictly as read-only telemetry gated to `super_admin`, `admin`, and `support`, with phone numbers masked (`2547***678`) and zero Daraja write/refund capabilities.
- **Rationale:** Satisfies the non-negotiable security requirement: "Never expose payment credentials" and "No automatic payment operations."

## DEC-003: Non-Destructive Additive Migration Only
- **Decision:** Place all new ops tables (`ops_approval_proposals`, `ops_alerts`, `ops_incidents`) and the `admin_roles` constraint widening in a single idempotent migration file `supabase/migrations/20261123000001_command_center_ops_tables.sql` without running it against production.
- **Rationale:** Preserves human review and backup verification before any database schema change. Until applied, `/api/ops/*` endpoints transparently report `availability: 'partial' | 'unavailable'` or `persistence: 'memory_ephemeral'` instead of crashing or mocking production data.

## DEC-004: Safe Allowlisted Runbooks Only for Approval Execution
- **Decision:** `POST /api/ops/approvals/:id/execute` only executes explicitly allowlisted, non-destructive diagnostic actions (`refresh_health_probe`, `verify_curriculum_integrity`) and only when `approvalStatus === 'approved'` and `expiresAt > now`. All other approved actions return `422 MANUAL_EXECUTION_REQUIRED`.
- **Rationale:** Enforces human-in-the-loop control and prevents any path toward automatic DB modifications, account deletions, payment operations, or deployments.

## DEC-005: Local Health & Drift Monitor Adapter (No Embedded GitHub Tokens)
- **Decision:** `GET /api/ops/health-monitor` reads `public.system_health` via caller-scoped Supabase RPC plus repository-local `scripts/health_known_gaps.json` and `health-report.md` (if present). No GitHub API tokens are embedded or required.
- **Rationale:** Provides immediate drift and health-monitor visibility while keeping zero private tokens in the extension or backend defaults.

## DEC-006: PII-Free Extension Diagnostics Logger
- **Decision:** Implement a bounded in-memory diagnostic ring buffer (`extensions/command-center/src/lib/logger.ts`, max 100 entries) that logs only endpoint paths, HTTP status codes, latency, and error codes—explicitly scrubbing Bearer tokens, emails, and secrets.
- **Rationale:** Gives operators actionable debugging telemetry in the Side Panel Settings drawer without risking credential or child PII leakage.

## DEC-007: `origin/main` Merge Resolution & Migration Timestamp De-Confliction
- **Decision:** Resolved conflicts in `package.json` and `server/apiRouter.ts` additively (preserving all Grades 1–9 curriculum, content review, and generation orchestrator routes/tests from `origin/main` alongside `/api/ops/*` and Command Centre tests). Renamed `supabase/migrations/20261123000001_command_center_ops_tables.sql` to `supabase/migrations/20261206000010_command_center_ops_tables.sql` to avoid timestamp collision with `origin/main`'s `20261123000001_grades_1_9_curriculum_core.sql`.
- **Rationale:** Keeps Supabase migration version prefixes strictly unique while preserving every feature from both branches.

## DEC-008: Stable MV3 Extension Key (`manifest.json` `"key"`)
- **Decision:** Generated a dedicated 2048-bit RSA key pair using Node `crypto.generateKeyPairSync`. Stored the private key outside the repository at `C:\Users\Aranza\.antigravity-ide\jifuno-extension-keys\command-center-private.pem` (never committed, never printed) and embedded only the DER base64 public key in `extensions/command-center/public/manifest.json` (`"key"`).
- **Rationale:** Guarantees a deterministic 32-character Chrome Extension ID across developer machines and folder paths so Vercel's `ALLOWED_EXTENSION_IDS` CORS allowlist never breaks on reload.

## DEC-009: Production-Safe Migration Variant (`20261206000011_command_center_ops_tables_prod.sql`)
- **Decision:** Kept `20261206000010_command_center_ops_tables.sql` for staging parity and created `20261206000011_command_center_ops_tables_prod.sql` with:
  1. Explicit prerequisite guard verifying `public.is_admin()` and `public.has_admin_role(text[])` exist before DDL runs.
  2. Exact CHECK constraint lookup on `public.admin_roles` matching `'super_admin'`, aborting if 0 or >1 constraints match.
  3. Removal of `view_unified_admin_audit_logs` (verified `GET /api/ops/audit-logs` falls back cleanly to `public.admin_audit_log` with automated test coverage).
  4. `BEFORE UPDATE` trigger `trg_ops_approval_proposals_guard` enforcing column immutability (`proposed_action`, `reason`, `affected_service`, `risk_level`, `initiating_user_id`, `created_at`) and DB-level dual-control (blocking `approving_user_id = initiating_user_id` for `high`/`critical` risk).
  5. Split `ops_incidents` RLS policies (`SELECT`, `INSERT`, `UPDATE` only — no `DELETE` policy) and explicit `REVOKE ALL ... FROM anon` on all three `ops_*` tables.
- **Rationale:** Provides defense-in-depth at the database layer before production promotion while keeping staging verified first.
