# Jifuno Security Register

**Application:** Jifuno — Kenyan Competency-Based Education (CBE) Gamified Learning Platform (Grades 3–6)  
**Repository:** `GARDIS0N/jifuno`  
**Security Authority:** Lead Cybersecurity Analyst  
**Last Updated:** 2026-10-29  

---

## 1. Security Findings Summary Table

| ID | Title | Component | Severity | Discovered | Status | Verified Date |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **SEC-001** | Admin Privilege Escalation via User Metadata | `public.is_admin()`, `server/auth.ts` | **P0 Critical** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-002** | Anonymous Progress Merge Authorization Bypass | `merge_anonymous_progress`, `onboardingStorage.ts` | **P0 Critical** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-003** | Insecure Privileged Server Credential Fallback | `server/postgresStore.ts`, Edge Functions | **P0 Critical** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-004** | `SECURITY DEFINER` Search Path & Public Grants | Supabase PostgreSQL Migrations | **P1 High** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-005** | Strict Legal Identity Release Gate Bypass | `scripts/check_legal_config.ts` | **P1 High** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-006** | Android Asset Links False Production Readiness | `scripts/verify_assetlinks.ts` | **P1 High** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-007** | Child Data & PII Exposure in Observability Streams | Sentry & PostHog SDKs, Express handlers | **P1 High** | 2026-10-28 | **RESOLVED** | 2026-10-29 |
| **SEC-008** | Content Security Policy Blocking Observability | `vercel.json`, `server/securityHeaders.ts` | **P2 Medium** | 2026-10-29 | **RESOLVED** | 2026-10-29 |
| **SEC-009** | Unauthenticated Scheduled Cron Invocation | `/api/jobs/*`, `server/apiRouter.ts` | **P2 Medium** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-010** | Sibling Profile Leak on Shared Household Devices | `MeProfileView.tsx`, `onboardingStorage.ts` | **P2 Medium** | 2026-10-27 | **RESOLVED** | 2026-10-29 |
| **SEC-011** | Unclassified API Routes & Missing Deny-by-Default Policy | `server/routePolicy.ts`, `server/apiRouter.ts` | **P1 High** | 2026-10-28 | **RESOLVED** | 2026-10-31 |
| **SEC-012** | Insecure Wildcard CORS Preview Regex & Blanket Table Privileges | `server/corsMiddleware.ts`, `20261028000001` migration | **P1 High** | 2026-10-28 | **RESOLVED** | 2026-10-31 |

---

## 2. Detailed Findings & Remediation Ledger

### SEC-001: Admin Privilege Escalation via User-Editable Metadata
- **Finding ID**: `SEC-001`
- **Discovery Date**: 2026-10-27
- **Severity**: **P0 — Critical**
- **Affected Component**: `public.is_admin()` in `supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`, `server/auth.ts`
- **Evidence & Reproduction**:
  1. An authenticated user issues `supabase.auth.updateUser({ data: { role: 'admin' } })`.
  2. The JWT issued contains `raw_user_meta_data->>'role' = 'admin'`.
  3. `public.is_admin()` previously evaluated `auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'` to `true`.
  4. The user gained administrative privileges over user accounts, RLS bypass, and question bank moderation.
- **Potential Impact**: Complete compromise of application access controls, unauthorized access to child records, and unapproved curriculum modifications.
- **Recommended Remediation**:
  - Removed reliance on `user_metadata` in `public.is_admin()`.
  - Re-anchored authorization exclusively to the server-managed `public.admin_roles` table, trusted `app_metadata` (`auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`), or service role (`auth.role() = 'service_role'`).
  - Added RLS policy preventing non-admins from modifying `admin_roles`.
- **Owner**: Lead Backend / Security Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/blocking-security-corrections.test.ts` (Task 1 regression assertions pass).
- **Residual Risk**: Low. Direct database role assignment to `public.admin_roles` requires Supabase service-role or SQL access.
- **Verification Date**: 2026-10-29

---

### SEC-002: Anonymous Progress Merge Authorization Bypass
- **Finding ID**: `SEC-002`
- **Discovery Date**: 2026-10-27
- **Severity**: **P0 — Critical**
- **Affected Component**: `public.merge_anonymous_progress` in `supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql`, `src/services/onboardingStorage.ts`
- **Evidence & Reproduction**:
  1. An attacker identified an existing learner's UUID (`anon_learner_id`).
  2. The attacker authenticated to their own new account and called `public.merge_anonymous_progress(anon_learner_id, my_authenticated_learner_id)`.
  3. The RPC previously verified destination ownership only, immediately transferring attempts, mastery, and review records from the victim to the attacker.
- **Potential Impact**: Progress theft, unauthorized access to student learning history, and corruption of CBE mastery profiles.
- **Recommended Remediation**:
  - Implemented client-side cryptographic proof generation (256-bit unguessable token via `crypto.getRandomValues`).
  - Stored only a SHA-256 hash in `public.anonymous_sessions` via `public.register_anonymous_session()`.
  - Updated `public.merge_anonymous_progress()` to require the unhashed raw token proof, validating that `session_hash = digest(proof, 'sha256')`, checking expiry, enforcing an atomic one-time claim, and marking the session claimed.
  - Replayed, guessed, or expired tokens are rejected.
- **Owner**: Lead Security Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/guest-session-security-flow.test.ts` (14/14 tests passing) & `test/blocking-security-corrections.test.ts`.
- **Residual Risk**: Low. Legacy guest sessions without cryptographic tokens fail closed rather than risk insecure transfer.
- **Verification Date**: 2026-10-29

---

### SEC-003: Insecure Privileged Server Credential Fallback
- **Finding ID**: `SEC-003`
- **Discovery Date**: 2026-10-27
- **Severity**: **P0 — Critical**
- **Affected Component**: `server/postgresStore.ts`, `supabase/functions/weekly-summary/index.ts`
- **Evidence & Reproduction**:
  1. In staging or self-hosted deployments where `SUPABASE_SERVICE_ROLE_KEY` was omitted, the server client initialized using `SUPABASE_ANON_KEY` or `VITE_SUPABASE_ANON_KEY`.
  2. Server attempts to write privileged logs or system summaries silently failed against RLS or operated under degraded permissions without warning.
- **Potential Impact**: Silent data loss, incomplete backups, and unexpected security downgrades on server-to-database connections.
- **Recommended Remediation**:
  - Removed `SUPABASE_ANON_KEY` and `VITE_SUPABASE_ANON_KEY` fallbacks for server persistence.
  - Required `SUPABASE_SERVICE_ROLE_KEY` for server-side PostgreSQL persistence.
  - Fails closed safely with clear configuration diagnostics while preventing secret leaks.
- **Owner**: Lead Infrastructure Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/blocking-security-corrections.test.ts` (Task 1 & 5 assertions).
- **Residual Risk**: None. Safe in-memory fallback is used during local dev/tests when service-role key is unconfigured.
- **Verification Date**: 2026-10-29

---

### SEC-004: `SECURITY DEFINER` Search Path & Privilege Audit
- **Finding ID**: `SEC-004`
- **Discovery Date**: 2026-10-27
- **Severity**: **P1 — High**
- **Affected Component**: PostgreSQL RPC functions in Supabase migrations (`20261027000001` & `20261027000002`)
- **Evidence & Reproduction**:
  1. `SECURITY DEFINER` functions execute with the privileges of the function owner (superuser/postgres).
  2. Functions without an explicit `SET search_path` could be tricked into executing malicious objects placed in the `public` schema.
  3. Sensitive functions (`publish_ai_candidate_question`, `acquire_ai_generation_lock`) had default `PUBLIC` execution grants.
- **Potential Impact**: Privilege escalation, SQL injection via schema search order manipulation, and unauthorized trigger of AI batch operations.
- **Recommended Remediation**:
  - Explicitly configured `SET search_path = public, pg_temp;` on all 22 `SECURITY DEFINER` functions.
  - Revoked `PUBLIC` execution on administrative functions, granting execution only to `authenticated` or `service_role` under strict RLS.
- **Owner**: Lead Database / Security Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/blocking-security-corrections.test.ts` (Task 5 audit).
- **Residual Risk**: Low. Migration file updates verified in `combined_all_migrations.sql`.
- **Verification Date**: 2026-10-29

---

### SEC-005: Strict Legal Identity Release Gate Bypass
- **Finding ID**: `SEC-005`
- **Discovery Date**: 2026-10-27
- **Severity**: **P1 — High**
- **Affected Component**: `scripts/check_legal_config.ts`, `package.json`
- **Evidence & Reproduction**:
  1. Development legal configuration permitted transparent placeholder values (e.g., `ODPC/CR/PENDING`, `Registration in progress`).
  2. Standard builds (`npm run build`) warned on missing values but did not block the build process.
- **Potential Impact**: Launching to production with placeholder or unverified company registration numbers, violating Kenya Data Protection Act 2019 statutory disclosure requirements.
- **Recommended Remediation**:
  - Created `--strict-release` flag (`npm run check:legal:strict` and `npm run build:release`).
  - Strict mode fails closed with non-zero exit code 1 if required legal identity variables are pending.
- **Owner**: Compliance / Security Lead
- **Status**: **RESOLVED** (Gate operational and failing closed as required).
- **Regression-Test Evidence**: `test/blocking-security-corrections.test.ts` (Task 3 assertions).
- **Residual Risk**: Production release blocked until verified owner credentials are provided.
- **Verification Date**: 2026-10-29

---

### SEC-006: Android Digital Asset Links False Production Readiness
- **Finding ID**: `SEC-006`
- **Discovery Date**: 2026-10-27
- **Severity**: **P1 — High**
- **Affected Component**: `scripts/verify_assetlinks.ts`, `public/.well-known/assetlinks.json`
- **Evidence & Reproduction**:
  1. `verify:assetlinks` output a warning when `TODO_SET_PLAY_STORE_SHA256_FINGERPRINT...` was present, but exited with code 0 because `errors.length === 0`.
  2. CI or deployment pipelines could misinterpret exit code 0 as production-ready.
- **Potential Impact**: Releasing an Android TWA where Digital Asset Links verification fails, forcing Chromium to render the browser URL address bar and breaking app immersion.
- **Recommended Remediation**:
  - Updated `scripts/verify_assetlinks.ts` to exit non-zero (code 1) when `productionReady === false`.
- **Owner**: Mobile Security Engineer
- **Status**: **RESOLVED** (Gate operational and failing closed as required).
- **Regression-Test Evidence**: `test/blocking-security-corrections.test.ts` (Task 4 assertions).
- **Residual Risk**: Blocked until Google Play App Signing SHA-256 fingerprint is provided.
- **Verification Date**: 2026-10-29

---

### SEC-007: Child Data & PII Exposure in Observability Streams
- **Finding ID**: `SEC-007`
- **Discovery Date**: 2026-10-28
- **Severity**: **P1 — High**
- **Affected Component**: Sentry React/Node SDKs, PostHog SDK, Express error handlers
- **Evidence & Reproduction**:
  1. Standard session replay tools capture full-text inputs, potentially recording learner answers, parent phone numbers, and credentials.
  2. Unhandled server errors could send raw request headers (cookies, authorization tokens, cron secrets) to external logging services.
- **Potential Impact**: Violation of COPPA and Kenya Data Protection Act 2019 (Section 30 child data processing rules).
- **Recommended Remediation**:
  - Enforced `maskAllText: true`, `maskAllInputs: true` on Sentry Replay.
  - Implemented recursive PII scrubbing (`sanitizeData`) for phone numbers, parent PINs, passwords, learner full names, and tokens.
  - Sanitized server request headers (`sanitizeServerData`) stripping `authorization`, `cookie`, and `x-cron-secret`.
  - Filtered learner prompts in `server/aiTutor.ts` (`redactPersonalDetails`).
- **Owner**: Privacy & Observability Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/sentry-logging.test.ts` (15/15) & `test/posthog-analytics.test.ts` (9/9).
- **Residual Risk**: Low. Safe dormancy prevents network egress when DSNs are unconfigured.
- **Verification Date**: 2026-10-29

---

### SEC-008: Content Security Policy Blocking Observability Telemetry
- **Finding ID**: `SEC-008`
- **Discovery Date**: 2026-10-29
- **Severity**: **P2 — Medium**
- **Affected Component**: `vercel.json`, `server/securityHeaders.ts`
- **Evidence & Reproduction**:
  1. The production CSP `connect-src` directive allowed Supabase, Gemini, and Safaricom domains, but omitted Sentry and PostHog.
  2. In production browsers, error reports to `*.ingest.sentry.io` and analytics to `*.posthog.com` were blocked by the browser CSP.
- **Potential Impact**: Silent failure of error telemetry in production browsers, obscuring frontend crashes and learner UX issues.
- **Recommended Remediation**:
  - Added `https://*.sentry.io https://*.ingest.sentry.io https://*.posthog.com https://us.i.posthog.com` to `connect-src` in both `vercel.json` and `server/securityHeaders.ts`.
- **Owner**: Lead Frontend / Security Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/phase1-security-and-resilience.test.ts`.
- **Residual Risk**: None.
- **Verification Date**: 2026-10-29

---

### SEC-009: Unauthenticated Scheduled Cron Invocation
- **Finding ID**: `SEC-009`
- **Discovery Date**: 2026-10-27
- **Severity**: **P2 — Medium**
- **Affected Component**: `/api/jobs/*`, `/api/cron/*` in `server/apiRouter.ts`, `server/cronJobs.ts`
- **Evidence & Reproduction**:
  1. Scheduled job endpoints could be invoked by unauthorized external HTTP requests if headers were not validated.
- **Potential Impact**: Resource exhaustion, unauthorized execution of maintenance tasks, and depletion of Gemini AI generation quotas.
- **Recommended Remediation**:
  - Enforced constant-time `verifyCronJobAuth` checking `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret` on all 5 scheduled routes.
- **Owner**: Lead Backend Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/step6-scheduled-jobs.test.ts` & `test/phase2-automation-and-operations.test.ts`.
- **Residual Risk**: None.
- **Verification Date**: 2026-10-29

---

### SEC-010: Sibling Profile Leak on Shared Household Devices
- **Finding ID**: `SEC-010`
- **Discovery Date**: 2026-10-27
- **Severity**: **P2 — Medium**
- **Affected Component**: `src/components/student/MeProfileView.tsx`, `src/services/onboardingStorage.ts`
- **Evidence & Reproduction**:
  1. In Kenyan primary households, multiple children frequently share a single mobile device.
  2. Logging out of a student session retained local storage items (cached student ID, remaining hearts, attempt queues).
- **Potential Impact**: Next learner session inherits previous sibling's hearts, progress, or diagnostic level check results.
- **Recommended Remediation**:
  - Created `purgeAllLocalLearnerData()` called on logout, wiping stored student profiles, hearts, and offline queues.
- **Owner**: Lead Frontend Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/prompt5-onboarding-learning-parent.test.ts`.
- **Residual Risk**: Low. Sibling sessions are strictly isolated.
- **Verification Date**: 2026-10-29

---

### SEC-011: Unclassified API Routes & Missing Deny-by-Default Authorization Policy
- **Finding ID**: `SEC-011`
- **Discovery Date**: 2026-10-28
- **Severity**: **P1 — High**
- **Affected Component**: `server/routePolicy.ts`, `server/apiRouter.ts`, `test/route-policy.test.ts`
- **Evidence & Reproduction**:
  1. Previously, Express routes lacked centralized declarative classification.
  2. Developers adding a new endpoint might omit authentication or role checks, allowing unauthenticated requests to slip through.
  3. `x-user-id` and `x-learner-id` headers could be spoofed outside demo mode if unauthenticated.
- **Potential Impact**: Unprotected administrative or learner endpoints exposed without authorization; privilege escalation via header spoofing.
- **Recommended Remediation**:
  - Implemented deny-by-default `server/routePolicy.ts` mapping all 81 API routes to explicit access tiers (`public`, `user`, `teacher`, `admin`, `secret`).
  - Mounted `enforceRoutePolicy` middleware on `apiRouter` to reject unclassified or unauthorized requests in production.
  - Added student ownership checks (`canAccessStudent`) on stats, shop, hearts, and submit-session.
  - Restricted identity headers (`x-user-id`, `x-learner-id`) strictly to demo mode.
- **Owner**: Lead Security / Backend Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/route-policy.test.ts` (all 21 assertions pass across 81 routes).
- **Residual Risk**: None. CI strictly prevents unclassified endpoints from shipping.
- **Verification Date**: 2026-10-31

---

### SEC-012: Insecure Wildcard CORS Preview Regex & Blanket Table Privileges for `anon` Role
- **Finding ID**: `SEC-012`
- **Discovery Date**: 2026-10-28
- **Severity**: **P1 — High**
- **Affected Component**: `server/corsMiddleware.ts`, `supabase/migrations/20261028000001_harden_anon_table_grants.sql`
- **Evidence & Reproduction**:
  1. A wildcard regex `/^https:\/\/jifuno.*\.vercel\.app$/` in CORS allowed any attacker-created Vercel deployment matching the prefix (e.g. `jifuno-malicious.vercel.app`) to make cross-origin requests.
  2. The database `anon` role held default blanket table grants on public relations.
- **Potential Impact**: Cross-origin data leakage from compromised preview subdomains; excessive table-level privileges for anonymous visitors.
- **Recommended Remediation**:
  - Pinned CORS preview origin matching strictly to `VERCEL_TEAM_SLUG` regex: `^https://jifuno(?:-[a-z0-9]+)*-${teamSlug}\\.vercel\\.app$`.
  - Restricted localhost origins to non-production environments only.
  - Created migration `20261028000001_harden_anon_table_grants.sql` revoking all table grants from `anon` and granting only necessary least-privilege SELECTs/INSERTs.
- **Owner**: Lead Security Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/phase1-security-and-resilience.test.ts` & `test/route-policy.test.ts`.
- **Residual Risk**: Low. Requires configuring `VERCEL_TEAM_SLUG` in Vercel project environment variables.
- **Verification Date**: 2026-10-31

---

### SEC-013: Admin AI Review Queue Missing Bearer Token & `super_admin` / `CRON_SECRET` Dual-Auth Separation
- **Finding ID**: `SEC-013`
- **Discovery Date**: 2026-11-03
- **Severity**: **P1 — High**
- **Affected Component**: `src/services/adminService.ts`, `server/authMiddleware.ts`, `server/apiRouter.ts`, `server/routePolicy.ts`
- **Evidence & Reproduction**:
  1. In `src/services/adminService.ts`, `triggerAIGeneration()`, `getAICandidates()`, `getContentGaps()`, `reviewAICandidate()`, and `publishAICandidate()` called `fetch(...)` without attaching `Authorization: Bearer <session.access_token>`, causing admin requests to arrive unauthenticated.
  2. In `server/authMiddleware.ts`, `toAppRole()` and `resolveTrustedAppRole()` checked `=== 'admin'` without accepting `'super_admin'` explicitly, and lacked a service-role fallback if RLS blocked profile/role reads.
  3. In `server/apiRouter.ts`, `verifyCronJobAuth()` in `production` mode only accepted `CRON_SECRET` and rejected authenticated `admin`/`super_admin` sessions on `/api/jobs/ai-question-generation`, returning an ambiguous 401 message instead of distinguishing 401 (missing/invalid credentials) from 403 (insufficient role).
- **Potential Impact**: Legitimate `super_admin` operators were blocked with 401 when triggering AI question runs or refreshing the AI Review Queue in production, while ambiguous status codes obscured whether failures were caused by missing tokens, invalid tokens, or insufficient privileges.
- **Recommended Remediation**:
  - Updated `AdminService` (`src/services/adminService.ts`) to attach `Authorization: Bearer <session.access_token>` on all 5 `/api/admin/ai-*` and `/api/jobs/ai-question-generation` requests without ever exposing `CRON_SECRET` in client code.
  - Updated `server/authMiddleware.ts` (`isAdminRole`, `resolveTrustedAppRole`, `resolveSpecificRoleName`) to accept both `admin` and `super_admin` roles verified via Supabase (`auth.getUser(token)` + `profiles` / `admin_roles` lookup with service-role fallback).
  - Updated `verifyAdminOrCronAuth` and `verifyAdminRouteAuth` (`server/apiRouter.ts`, `server/routePolicy.ts`) to preserve constant-time `CRON_SECRET` comparison (`Authorization: Bearer` or `x-cron-secret`) while accepting verified `admin`/`super_admin` tokens and returning distinct 401 vs 403 responses.
- **Owner**: Lead Security / Backend Engineer
- **Status**: **RESOLVED**
- **Regression-Test Evidence**: `test/ai-question-generation.test.ts`, `test/step6-scheduled-jobs.test.ts`, `test/route-policy.test.ts`, `test/blocking-security-corrections.test.ts`.
- **Residual Risk**: Low. Requires `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET` configured in Vercel.
- **Verification Date**: 2026-11-03


