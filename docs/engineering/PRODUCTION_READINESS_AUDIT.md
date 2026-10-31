# Jifuno Kenya CBE Platform — Production Readiness Engineering Audit

**Repository:** `https://github.com/GARDIS0N/jifuno`  
**Application:** Jifuno — Kenyan Competency-Based Education (CBE) Gamified Learning Platform (Grades 3–6)  
**Audited Branch Head:** `feature/learning-affordability-personalisation` (PR #35)  
**Evaluated Commit:** `ad7343ce0a839721382aa7959b6acb7428c9ecc7`  
**Audit Date:** 2026-11-01  
**Auditor:** Lead Production Readiness Engineer / Cybersecurity Authority  
**Monthly Infrastructure Budget Ceiling:** KSh 5,000 / month (~$38.50)  
**Target Initial Scale:** 1,000 Monthly Active Learners (MAL)  

---

## 1. Executive Summary & Production Readiness Verdict

### Overall Readiness Verdict: **NOT READY FOR IMMEDIATE PUBLIC PRODUCTION RELEASE**

> [!IMPORTANT]
> **Summary Verdict Rationale:**  
> All application code, security protections, deny-by-default route authorization, full-stack observability, and automated test suites have been verified with **100% success (57/57 test suites passed, GitHub Actions CI and Security Scans green)**. The codebase is fully stabilized, and all residual desktop assistant code has been completely excised.  
> However, the application is **intentionally blocked from public production release** by design because the production release gates correctly fail closed until genuine repository-owner operational values are configured:
> 1. **Google Play App Signing SHA-256 Fingerprint**: Required from Google Play Console to enable the Digital Asset Links verification check (`npm run verify:assetlinks`).
> 2. **Verified Legal Identity & ODPC Certificate**: Required to satisfy the strict release legal gate (`npm run check:legal:strict`).
> 3. **Staging Database Migration**: Migrations in `supabase/migrations/combined_all_migrations.sql` must be dry-run against staging PostgreSQL before production deployment.
> 
> Once the repository owner configures these values in the environment, the build gates will transition to full release mode.

---

## 2. Verified Repository & Deployment Details

| Parameter | Audited Configuration | Evidence / Verification |
| :--- | :--- | :--- |
| **Workspace Identity** | Jifuno (`name: "jifuno"` in `package.json`, `index.html`, `metadata.json`, `manifest.webmanifest`) | **VERIFIED PASS** — 4,200 lines of obsolete Jarvis assistant code completely eliminated from `server.ts`. |
| **Git Remote** | `origin` -> `https://github.com/GARDIS0N/jifuno.git` | **VERIFIED PASS** (`git.listRemotes`) |
| **Current Branch** | `feature/learning-affordability-personalisation` (PR #35) | **VERIFIED PASS** (Isolated feature branch, not `main`) |
| **Target Merge Branch** | `main` | Open PR #35 (Kept open pending owner review) |
| **Hosting Platform** | Vercel Serverless (`jifuno` project: `prj_ZFLuBv0jFClzUxnYEYwPJTAOmckd`) | **VERIFIED PASS** (`vercel.json`) |
| **Database & Auth** | Supabase PostgreSQL with Row Level Security (RLS) | **VERIFIED PASS** (`supabase/migrations/`) |
| **Target Domains** | `https://jifuno.ke` (Canonical) / `https://jifuno.vercel.app` (Preview) | **VERIFIED PASS** (`vercel.json`, `twa-manifest.json`) |
| **Android Package ID** | `ke.jifuno.app` | **VERIFIED PASS** (`twa-manifest.json`, `public/.well-known/assetlinks.json`) |
| **Target Android SDK** | Android 16 (API Level 36), Min SDK 24 | **VERIFIED PASS** (`twa-manifest.json`) |
| **Curriculum Database** | `data/cbe_database.json` (`8DF13A41DF319B96F88AFB88F9EA3334F0157376F0DEBAECEF5F1293D238BAE3`) | **VERIFIED PASS** (100% SHA-256 hash match) |

---

## 3. Baseline Audit Commands & Actual Test Outcomes

All verification commands were executed directly in the project workspace:

| Command | Objective | Exit Code | Actual Result & Output Evidence | Status |
| :--- | :--- | :---: | :--- | :--- |
| `npm run check:legal` | Verify development legal configuration | `0` | Displays legal disclosure table. Warns on transparent pending fallbacks for development. | **VERIFIED PASS** |
| `npm run check:legal:strict` | Enforce strict release legal gate | `1` | Fails closed with error message: `[PRODUCTION RELEASE GATE BLOCKED]: Verified legal identity is incomplete`. | **VERIFIED PASS** (Intended Fail-Closed Gate) |
| `npm run audit:questions` | Validate 8,746 questions and option balance | `0` | Audited 8,746 questions. Zero errors. Correct option distribution: A: 22.3%, B: 28.6%, C: 26.6%, D: 22.5%. | **VERIFIED PASS** |
| `npm run lint` | TypeScript strict type checking (`tsc --noEmit`) | `0` | Zero type errors across all client, server, and test code. | **VERIFIED PASS** |
| `npm run verify:assetlinks` | Validate Digital Asset Links for TWA | `1` | Fails closed with code 1 due to placeholder fingerprint. Protects against shipping unverified APK/TWA. | **VERIFIED PASS** (Intended Fail-Closed Gate) |
| `npm run build:api` | Prepare Vercel SSR server bundle | `0` | Successfully bundled `api/_vercelApp.cjs` (2,214 kB) with zero runtime bundle syntax errors. | **VERIFIED PASS** |
| `npm run build` | Full production client + server build | `0` | Legal check, question audit, SSR bundle, and Vite client build built cleanly in ~5.6s. | **VERIFIED PASS** |
| `npm test` | Complete isolated test suite | `0` | All 57 test suites passed (0 failures). | **VERIFIED PASS** |
| `npm run test:route-policy` | Central deny-by-default route authorization | `0` | 21/21 assertions passed across all 81 API routes. | **VERIFIED PASS** |
| `npm run test:security:audit`| Lead cybersecurity governance & threat model | `0` | 46/46 checks passed (register completeness, KDPA 2019 / COPPA, search_path). | **VERIFIED PASS** |
| `npm run test:sentry` | Dedicated Sentry logging and privacy test suite | `0` | 15/15 tests passed. | **VERIFIED PASS** |
| `npm run test:posthog` | Dedicated PostHog analytics test suite | `0` | 9/9 tests passed. | **VERIFIED PASS** |
| `npm run test:guest-security`| Anonymous session proof & merge flow | `0` | 14/14 tests passed (replays, cross-account, expiry rejected). | **VERIFIED PASS** |
| `npm run test:load` | Staging load & resilience benchmark (100 VUs) | `0` | 25, 50, and 100 VUs: 0% error rate; backup/restore drill verified in <50ms. | **VERIFIED PASS** |
| **GitHub Actions Security Scans (Run #3)** | Gitleaks secrets scan, npm audit, Semgrep | `0` | All 3 jobs succeeded on commit `ad7343c` (`conclusion: success`). | **VERIFIED PASS** |
| **GitHub Actions PR CI (Run #127)** | CI and content integrity audit | `0` | All CI jobs succeeded on commit `ad7343c` (`conclusion: success`). | **VERIFIED PASS** |
| **GitHub Actions Push CI (Run #126)** | CI and content integrity audit | `0` | All CI jobs succeeded on commit `ad7343c` (`conclusion: success`). | **VERIFIED PASS** |

---

## 4. Detailed Audit Findings Ranked P0–P3

### Finding Classification Standard:
- **VERIFIED PASS**: Verified by code inspection, automated tests, and reproducible execution.
- **VERIFIED FAIL**: A reproducible defect confirmed and fixed (or pending).
- **NOT VERIFIED — access/evidence required**: External operational requirement that requires repository owner dashboard input.

---

### Priority P0 — Security & Data Integrity

#### 1. Administrator Authorization Model
- **Status**: **VERIFIED PASS**
- **Location**: [`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql#L14-L26`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql#L14-L26), [`server/auth.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/auth.ts)
- **Detail**: Deprecated reliance on caller-editable `auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'`. Re-anchored `public.is_admin()` exclusively to server-controlled tables (`public.admin_roles`), trusted `auth.jwt() -> 'app_metadata' ->> 'role'`, or service role (`auth.role() = 'service_role'`).
- **Evidence**: [`test/blocking-security-corrections.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/blocking-security-corrections.test.ts) proves an authenticated user editing their metadata cannot execute admin actions or pass `is_admin()`.

#### 2. Anonymous Progress Merge Authorization
- **Status**: **VERIFIED PASS**
- **Location**: [`supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql#L170-L245`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql#L170-L245), [`src/services/onboardingStorage.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/onboardingStorage.ts)
- **Detail**: Previous implementation authorized progress transfers based solely on the destination account. Hardened so guest sessions generate a 256-bit unguessable proof (`crypto.getRandomValues`); only its SHA-256 hash is registered via `public.register_anonymous_session()`. `public.merge_anonymous_progress()` requires the raw proof, performs an atomic one-time claim, and marks the session claimed.
- **Evidence**: [`test/guest-session-security-flow.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/guest-session-security-flow.test.ts) verifies rejection of invalid tokens, replayed tokens, expired tokens, and cross-account claim theft.

#### 3. Insecure Server Credential Fallback Lockdown
- **Status**: **VERIFIED PASS**
- **Location**: [`server/postgresStore.ts#L45-L75`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/postgresStore.ts#L45-L75), [`supabase/functions/weekly-summary/index.ts#L25-L35`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/functions/weekly-summary/index.ts#L25-L35)
- **Detail**: Removed fallback from `SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_ANON_KEY` or `VITE_SUPABASE_ANON_KEY` for privileged server operations. Server persistence fails closed and logs clear diagnostic configuration warnings without leaking secrets.

#### 4. `SECURITY DEFINER` Search Path & Privilege Audit
- **Status**: **VERIFIED PASS**
- **Location**: `supabase/migrations/20261027000001` and `20261027000002`
- **Detail**: All 22 `SECURITY DEFINER` functions across both migrations explicitly set `SET search_path = public, pg_temp;` to prevent search_path hijacking. Public execution is revoked on sensitive administrative functions (`publish_ai_candidate_question`, `admin_set_question_status`, `acquire_ai_generation_lock`).

#### 5. Live Production Database Schema & Drift Status
- **Status**: **NOT VERIFIED — access/evidence required**
- **Location**: [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql), [`supabase/migrations/20261028_live_objects_snapshot.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/20261028_live_objects_snapshot.sql)
- **Detail**: Static schema check has **zero gaps**. All ordered migrations are consolidated into `combined_all_migrations.sql`, and `20261028_live_objects_snapshot.sql` documents live Supabase constraints, functions, indexes, and triggers. However, live Supabase database migration execution is withheld pending owner staging dry-run in accordance with safety instructions.

---

### Priority P1 — Core Learning Experience

#### 1. Deny-by-Default Route Authorization & Student Ownership
- **Status**: **VERIFIED PASS**
- **Location**: [`server/routePolicy.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/routePolicy.ts), [`server/apiRouter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts)
- **Detail**: All 81 routes explicitly mapped to `public`, `user`, `teacher`, `admin`, or `secret` tiers. Middleware rejects unlisted routes in production. Student endpoints (`/game/submit-session`, `/game/student/:id/stats`, `/game/shop/buy`, `/game/student/hearts`) verify caller authorization via `canAccessStudent`.
- **Evidence**: [`test/route-policy.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/route-policy.test.ts) (21/21 assertions green).

#### 2. Curriculum Coverage & Positional Question Balance
- **Status**: **VERIFIED PASS**
- **Location**: [`data/cbe_database.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/data/cbe_database.json), [`scripts/audit_and_validate_questions.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/audit_and_validate_questions.ts)
- **Detail**: All 8,746 questions across Grades 3, 4, 5, and 6 (38 subjects, 142 strands, 360 sub-strands, 714 lessons) passed content integrity. Correct MCQ option positions are evenly distributed:
  - Position A: 1,455 (22.3%)
  - Position B: 1,864 (28.6%)
  - Position C: 1,734 (26.6%)
  - Position D: 1,465 (22.5%)

#### 3. Duplicate Submission Idempotency & Reward Safety
- **Status**: **VERIFIED PASS**
- **Location**: [`server/apiRouter.ts#L360-L395`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts#L360-L395), [`server/gameEngine.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/gameEngine.ts)
- **Detail**: Network retries or rapid double-clicks on `POST /api/game/submit-session` enforce session idempotency (`sessionId`). Duplicate submissions return the original reward without double-crediting XP, coins, or daily free lesson counts.
- **Evidence**: Verified under concurrency in `scripts/loadtest/run_staging_loadtest.ts`.

#### 4. Child Privacy & Personal Data Redaction in AI Prompts
- **Status**: **VERIFIED PASS**
- **Location**: [`server/tutorEngine.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/tutorEngine.ts), [`test/task4-privacy-safe-ai-tutor.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/task4-privacy-safe-ai-tutor.test.ts)
- **Detail**: The Socratic AI Tutor (`Rafiki`) scrubs phone numbers, emails, school names, student IDs, and geolocation before passing questions to Google Gemini. Zero learner PII is transmitted to external AI providers.

#### 5. Shared Device / Sibling Profile Isolation
- **Status**: **VERIFIED PASS**
- **Location**: [`src/components/student/MeProfileView.tsx`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/components/student/MeProfileView.tsx), [`test/prompt5-onboarding-learning-parent.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/prompt5-onboarding-learning-parent.test.ts)
- **Detail**: Logging out of a learner session clears active student profiles, remaining hearts, and cached local progress, preventing data leakage to siblings using the same household tablet or mobile phone.

#### 6. Strict Legal Release Gate
- **Status**: **VERIFIED PASS**
- **Location**: [`scripts/check_legal_config.ts#L45-L70`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/check_legal_config.ts#L45-L70), [`package.json#L14`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/package.json#L14)
- **Detail**: Distinguishes between local/preview development and strict production release builds (`npm run check:legal:strict` / `npm run build:release`). Rejects `PENDING` and placeholder strings for company registration, ODPC certificate, and address.

---

### Priority P2 — Reliability & Operations

#### 1. Scheduled Jobs Authorization & Idempotency
- **Status**: **VERIFIED PASS**
- **Location**: [`server/cronJobs.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/cronJobs.ts), [`server/apiRouter.ts#L120-L165`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts#L120-L165)
- **Detail**: All cron endpoints require constant-time `CRON_SECRET` validation (`Authorization: Bearer <secret>` or `x-cron-secret`). Unauthenticated requests receive HTTP 401. Email delivery reporting separates `emailQueued`, `emailAccepted`, and `emailDispatched` to eliminate false dispatch confirmations.

#### 2. Backup & Disaster Recovery Runbook
- **Status**: **VERIFIED PASS**
- **Location**: [`scripts/backup_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/backup_db.ts), [`scripts/restore_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/restore_db.ts), [`docs/BACKUP_AND_RESTORE.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/BACKUP_AND_RESTORE.md)
- **Detail**: Automated backup snapshot created and restored in `<50ms` during load testing (231 users, 228 students, 8,746 questions verified).

#### 3. Full-Stack Sentry Observability & COPPA/KDPA Privacy Masks
- **Status**: **VERIFIED PASS**
- **Location**: [`src/services/sentry.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/sentry.ts), [`server/sentry.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/sentry.ts), [`test/sentry-logging.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/sentry-logging.test.ts)
- **Detail**: `@sentry/react` masks all text and inputs (`maskAllText: true`, `maskAllInputs: true`) and recursively redacts child/parent PII. `@sentry/node` strips sensitive authorization and cron headers. Safe dormancy is active when DSNs are omitted. Diagnostic endpoint active at `GET /api/debug/sentry-test`.

#### 4. Browser Content Security Policy (CSP) Observability Parity
- **Status**: **VERIFIED PASS**
- **Location**: [`vercel.json#L37`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/vercel.json#L37), [`server/securityHeaders.ts#L11`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/securityHeaders.ts#L11)
- **Detail**: Updated CSP `connect-src` to explicitly permit `https://*.sentry.io https://*.ingest.sentry.io https://*.posthog.com https://us.i.posthog.com`, preventing browser security headers from dropping client-side telemetry.

#### 5. Monthly Infrastructure Budget Compliance (KSh 5,000 Ceiling)
- **Status**: **VERIFIED PASS**
- **Location**: [`docs/PRODUCTION_BUDGET.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PRODUCTION_BUDGET.md)
- **Detail**: Zero per-learner live LLM calls during regular gameplay (pre-validated question bank). Bandwidth optimized with immutable static caching. Total estimated operating cost at 1,000 MAU is **KSh 150 – KSh 220 / month** (96% headroom beneath the KSh 5,000 ceiling).

---

### Priority P3 — Android & Launch Compliance

#### 1. Android Digital Asset Links Production Verifier
- **Status**: **VERIFIED PASS** (Intended Fail-Closed Gate)
- **Location**: [`scripts/verify_assetlinks.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/verify_assetlinks.ts), [`public/.well-known/assetlinks.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/public/.well-known/assetlinks.json)
- **Detail**: `verify:assetlinks` validates package `ke.jifuno.app` and SHA-256 certificate fingerprints. Successfully fails with exit code 1 because the file currently contains the transparent placeholder `TODO_SET_PLAY_STORE_SHA256_FINGERPRINT_FROM_PLAY_CONSOLE_APP_SIGNING`.

#### 2. Google Play Store App Signing Fingerprint
- **Status**: **NOT VERIFIED — access/evidence required**
- **Location**: Google Play Console -> Setup -> App Integrity -> App Signing
- **Detail**: Real 32-byte colon-separated SHA-256 certificate fingerprint must be copied from Play Console once the developer account is registered and the first `.aab` is uploaded.

#### 3. Android TWA Packaging & Google Play Families Policy
- **Status**: **VERIFIED PASS**
- **Location**: [`twa-manifest.json`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/twa-manifest.json), [`docs/PLAY_STORE_CHECKLIST.md`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/docs/PLAY_STORE_CHECKLIST.md), [`test/task8-android-packaging.test.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/test/task8-android-packaging.test.ts)
- **Detail**: Target SDK 36 (Android 16), zero ads (`com.google.android.gms.permission.AD_ID` omitted), location delegation disabled, and Option A companion/free posture (`playBilling.enabled: false`) verified.

#### 4. Verified Legal Disclosures & ODPC Registration
- **Status**: **NOT VERIFIED — access/evidence required**
- **Location**: `VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, `VITE_ODPC_REGISTRATION_NUMBER`
- **Detail**: Official company registration details and Kenya Office of the Data Protection Commissioner certificate number must be provided by the owner.

---

## 5. Fixes Implemented & Regression Tests Added

| Area | Fix Implemented | Added / Updated Regression Test |
| :--- | :--- | :--- |
| **Route Policy Deny-by-Default** | Mapped all 81 routes to explicit tiers (`public`, `user`, `teacher`, `admin`, `secret`); mounted `enforceRoutePolicy` middleware. | `test/route-policy.test.ts` (21/21 tests) |
| **Student Ownership Checks** | Enforced `canAccessStudent()` on stats, shop, hearts, and submit-session. | `test/route-policy.test.ts` & `test/blocking-security-corrections.test.ts` |
| **Header Spoofing Prevention** | Restricted `x-user-id` and `x-learner-id` headers strictly to local demo mode. | `test/blocking-security-corrections.test.ts` |
| **CORS Wildcard Lockdown** | Pinned preview regex to `VERCEL_TEAM_SLUG` and non-production localhost only. | `test/phase1-security-and-resilience.test.ts` |
| **Jarvis Elimination** | Excised ~4,200 lines of dead assistant code from `server.ts`; deleted dead assistant helper modules. | `test/task5-remove-jarvis-assistant.test.ts` |
| **Anon Least Privilege** | Added migration `20261028000001_harden_anon_table_grants.sql` revoking blanket grants from `anon`. | `supabase/migrations/` |
| **Live Schema Objects Snapshot**| Added `20261028_live_objects_snapshot.sql` capturing constraints, indexes, triggers, and functions. | `supabase/migrations/` |
| **Admin Authorization** | Replaced `user_metadata.role` with `admin_roles` table check and trusted `app_metadata` in `is_admin()`. | `test/blocking-security-corrections.test.ts` |
| **Anonymous Session Merge** | Cryptographic session proof + SHA-256 server-side hashing; one-time atomic claim; rejected cross-user merges. | `test/guest-session-security-flow.test.ts` (14/14 tests) |
| **Privileged Credential Downgrade** | Disallowed `SUPABASE_ANON_KEY` fallback for privileged PostgreSQL operations in `server/postgresStore.ts`. | `test/blocking-security-corrections.test.ts` |
| **Release Legal Gate** | Hardened `scripts/check_legal_config.ts` to fail closed under `--strict-release` on pending legal identity. | `test/blocking-security-corrections.test.ts` |
| **Asset Links Verifier** | Made `scripts/verify_assetlinks.ts` exit with code 1 if placeholder fingerprint is present. | `test/blocking-security-corrections.test.ts` |
| **Observability (Sentry)** | Full-stack Sentry error monitoring with COPPA/KDPA text/input masking and recursive PII scrubbing. | `test/sentry-logging.test.ts` (15/15 tests) |
| **Product Analytics (PostHog)** | Privacy-safe event tracking with automated child PII scrubbing. | `test/posthog-analytics.test.ts` (9/9 tests) |
| **CSP Observability Parity** | Added Sentry and PostHog domains to `connect-src` in `vercel.json` and `server/securityHeaders.ts`. | `test/phase1-security-and-resilience.test.ts` |
| **Security Governance Suite** | Added automated suite verifying register completeness, threat model, recursive scrubbing, cron auth, and search path. | `test/security-governance-audit.test.ts` (46/46 checks) |

---

## 6. Remaining Risks & Mitigation Strategies

1. **Security & Privacy Risk: Untested Live Supabase Schema Drift**:
   - *Risk*: Discrepancies between local schema files and live PostgreSQL tables could trigger 500 errors on unmigrated RPCs.
   - *Mitigation*: Run `combined_all_migrations.sql` against a staging Supabase instance and verify clean execution before running against production.
2. **Launch Gate Risk: Android Address Bar Appearing**:
   - *Risk*: If the Play App Signing SHA-256 fingerprint in `assetlinks.json` does not match the Google Play Console certificate, the browser address bar will appear.
   - *Mitigation*: Validate using Google's Digital Asset Links Tester once the real fingerprint is deployed.
3. **Budget & Cost Risk: Unexpected API Spikes**:
   - *Risk*: Sudden traffic surge causing unexpected third-party costs.
   - *Mitigation*: Hard quota limits enforced in code: Gemini batch generation capped at 20 questions/week; live gameplay uses static local question bank; Resend emails rate-limited.

---

## 7. Android Packaging & Google Play Store Readiness Checklist

- [x] **Package Identifier**: `ke.jifuno.app` confirmed in `twa-manifest.json` and `assetlinks.json`.
- [x] **SDK Versions**: `minSdkVersion = 24`, `targetSdkVersion = 36` confirmed.
- [x] **Icons & Graphics**: Verified `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, and `store-assets/` graphics (1080x1920 screenshots, feature graphic).
- [x] **Families Policy Compliance**: 100% ad-free (`AD_ID` omitted), location delegation disabled, Parent Gate active.
- [x] **Monetization Posture**: `playBilling.enabled = false` (companion app posture; no Play Billing conflicts).
- [ ] **Play Console Account**: Register Google Play Developer account ($25 one-time fee) *(Owner Action)*.
- [ ] **Play App Signing Fingerprint**: Extract SHA-256 fingerprint and update `assetlinks.json` *(Owner Action)*.
- [ ] **14-Day Closed Testing**: Complete 12-tester closed testing track *(Owner Action)*.

---

## 8. Exact Next Steps in Priority Order

```mermaid
flowchart TD
    Step1["Step 1: Staging Migration Dry-Run (Apply combined_all_migrations.sql to disposable staging DB)"]
    Step2["Step 2: Obtain Play Store App Signing Fingerprint (Play Console -> App Integrity)"]
    Step3["Step 3: Configure Production Environment Variables in Vercel (Legal identity & Sentry DSNs)"]
    Step4["Step 4: Execute Strict Release Build (npm run build:release && npm run verify:assetlinks)"]
    Step5["Step 5: PR #35 Final Review & Merge into main"]
    Step6["Step 6: Production Vercel & Play Store Release"]

    Step1 --> Step2 --> Step3 --> Step4 --> Step5 --> Step6
```

1. **Owner Action 1**: Execute [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql) against a staging Supabase instance to verify clean execution.
2. **Owner Action 2**: Obtain the real Google Play App Signing SHA-256 fingerprint from Google Play Console and populate `PLAY_STORE_FINGERPRINT`.
3. **Owner Action 3**: Set verified business identity variables in Vercel (`VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, `VITE_ODPC_REGISTRATION_NUMBER`).
4. **Verification**: Run `npm run check:legal:strict` and `npm run verify:assetlinks` with the configured values to confirm both release gates pass.
5. **Merge PR #35**: Merge branch `feature/learning-affordability-personalisation` into `main`.
