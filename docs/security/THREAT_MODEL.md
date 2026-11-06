# Jifuno Threat Model & Privacy Architecture

**Application:** Jifuno — Kenyan Competency-Based Education (CBE) Gamified Learning Platform (Grades 3–6)  
**Repository:** `GARDIS0N/jifuno`  
**Security Review Authority:** Lead Cybersecurity Analyst  
**Last Updated:** 2026-10-29  
**Framework:** STRIDE-aligned with Children's Online Privacy & Data Protection (COPPA & Kenya Data Protection Act 2019)  

---

## 1. System Overview & Trust Boundaries

Jifuno provides curriculum-grounded learning quests, gamified practice, Socratic AI guidance, and parental monitoring for Kenyan primary students. The application operates across four distinct trust zones:

```
[ Trust Zone 0: Untrusted Public Client ]
  - Android Trusted Web Activity (TWA) Shell (`ke.jifuno.app`)
  - Web Browser PWA (`https://jifuno.ke`)
  - Shared Household Devices / Sibling Contexts
         │
         ▼  (HTTPS / TLS 1.3 + Content-Security-Policy)
[ Trust Zone 1: Edge & Serverless API ]
  - Vercel Serverless Functions (`/api/*`)
  - Express API Router & Rate Limiters
  - Constant-Time Cron Job Authenticator
         │
         ├── (HTTPS + Encrypted Tokens) ──> [ Trust Zone 3: External Services ]
         │                                    - Safaricom Daraja M-Pesa API
         │                                    - Google Gemini 2.5 Flash API
         │                                    - Resend Transactional Email
         │                                    - Sentry & PostHog Telemetry
         ▼  (PostgreSQL TLS + Service-Role Key)
[ Trust Zone 2: Managed Database & Authorization ]
  - Supabase PostgreSQL Database
  - Row Level Security (RLS) Engine
  - `SECURITY DEFINER` Hardened Functions (`search_path = public, pg_temp`)
```

### Trust Boundary Definitions

1. **Boundary A (Client $\to$ Serverless API)**:
   - *Untrusted*: Browser DOM, user inputs, local storage, caller-supplied HTTP headers (`x-forwarded-for`, `x-learner-id`).
   - *Security Controls*: `authMiddleware` JWT verification, `createRateLimiter` sliding window, CORS origin allowlisting, request body schema validation.
2. **Boundary B (Serverless API $\to$ Supabase Database)**:
   - *Controlled*: Server processes with `SUPABASE_SERVICE_ROLE_KEY`.
   - *Security Controls*: Strict credential requirements (zero anonymous fallback), atomic database transactions, parameterized SQL queries, explicit `search_path`.
3. **Boundary C (Database Internal $\to$ RLS Enforcement)**:
   - *Protected*: Direct client connections using public anon key.
   - *Security Controls*: RLS policies bound to `auth.uid()`, server-managed `admin_roles` lookup, zero reliance on user-editable metadata.
4. **Boundary D (API $\to$ External Integrations)**:
   - *Third-Party*: Safaricom M-Pesa, Gemini AI, Resend, Sentry, PostHog.
   - *Security Controls*: Prompt PII scrubbers (`redactPersonalDetails`), session replay input/text masking, secret header stripping.

---

## 2. Core Assets & Classification

| Asset | Sensitivity | Classification | Storage Location | Protection Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **Learner Identity & Profiles** | High (Child Data) | Confidential | Supabase `profiles` / `student_profiles` | Pseudonymous IDs, minimal data (first name/alias only), RLS restricted to child & linked parent |
| **Learning Mastery & Attempts** | Medium | Confidential | `attempts`, `skill_mastery`, `reviews` | IndexedDB (offline) + Supabase RLS |
| **Adult Parent Accounts & PINs** | High | Confidential | `parent_profiles`, `auth.users` | Bcrypt hashing, Supabase Auth, Parent Gate math challenge |
| **M-Pesa Transaction Records** | High (Financial) | Confidential | `payment_transactions`, `mpesa_payments` | Masked MSISDN (`2547****1234`), idempotent checkout validation |
| **Curriculum Database** | High (IP / Integrity) | Integrity Critical | `data/cbe_database.json`, `curriculum_*` | Read-only client distribution, SHA-256 integrity checks, admin-only publish RPC |
| **AI Question Candidate Drafts** | Medium | Internal | `ai_question_candidates` | Staging queue, admin approval required prior to live release |
| **Privileged Credentials** | Critical | Secret | Environment Variables | Server-only scope, zero git check-in, excluded from browser bundles |

---

## 3. Threat Personas & Attack Scenarios

### Persona 1: The Curious / Malicious Learner
- **Profile**: A student seeking to inflate XP, climb leaderboard tiers, access unearned achievements, or bypass daily practice limits.
- **Attack Vectors**:
  - *Direct API Tampering*: Replaying `POST /api/game/submit-session` with arbitrary XP values.
    - *Mitigation*: Server-side score and XP recomputation; `sessionId` idempotency prevents duplicate rewards.
  - *Privilege Escalation*: Attempting to set `user_metadata.role = 'admin'`.
    - *Mitigation*: Deprecated `user_metadata` in `public.is_admin()`; authorization anchored to server-controlled `admin_roles`.

### Persona 2: The Sibling on a Shared Household Device
- **Profile**: A sibling using the same family smartphone or tablet after their brother or sister finishes practicing.
- **Attack Vectors**:
  - *Data Leakage / Session Hijacking*: Re-opening the browser to access the sibling's account or consume their remaining hearts.
    - *Mitigation*: `purgeAllLocalLearnerData()` wipes stored student IDs, active hearts, and attempt queues on logout.

### Persona 3: Rogue Authenticated User / Competitor
- **Profile**: An external attacker attempting to steal curriculum content, scrape question databases, or harvest child profiles.
- **Attack Vectors**:
  - *IDOR / Cross-Learner Progress Hijacking*: Guessing another learner's UUID and claiming their progress via `merge_anonymous_progress`.
    - *Mitigation*: Client cryptographic token generation; server registers only SHA-256 hash; merge requires unhashed proof with atomic one-time claim.
  - *Mass Scraping*: Hitting `/api/curriculum/*` in high volume.
    - *Mitigation*: IP sliding-window rate limiters; public curriculum served via immutable static caching.

### Persona 4: External Web Network Attacker
- **Profile**: Untrusted Internet bot scanning for open cron routes, API vulnerabilities, or misconfigured CORS.
- **Attack Vectors**:
  - *Public Cron Triggering*: Sending GET/POST requests to `/api/jobs/nightly-maintenance` or `/api/jobs/ai-question-generation`.
    - *Mitigation*: Constant-time `verifyCronJobAuth` checking `CRON_SECRET`.
  - *XSS / Clickjacking*: Embedding Jifuno inside an iframe to steal credentials.
    - *Mitigation*: `X-Frame-Options: DENY`, `frame-ancestors 'none'`, CSP restrictions.

---

## 4. Child Privacy & Statutory Compliance (COPPA & Kenya Data Protection Act 2019)

### Statutory Context: Kenya Data Protection Act (2019) Section 30
> *"A data controller or data processor shall not process personal data relating to a child unless—*  
> *(a) consent is given by the child's parent or guardian; and*  
> *(b) the processing is in such a manner that protects and advances the rights and best interests of the child."*

### Architectural Controls Enforcing Child Privacy:

1. **Zero Unnecessary Data Collection**:
   - Learners never provide email addresses, phone numbers, national IDs, or home addresses.
   - Display names are child-friendly aliases (e.g., "Amina K.", "Savanna Explorer").
2. **Adult Parent Gate**:
   - Account changes, billing, parent linking, and settings require solving a localized mathematical challenge (`Challenge (EN/SW)`) and entering a 4-digit adult PIN.
3. **AI Tutor Prompts Scrubbing**:
   - Socratic guidance requests sent to Gemini pass through `redactPersonalDetails()`. All names, contacts, and personal identifiers are replaced before network transmission.
4. **Session Replay Privacy**:
   - Client-side error monitoring (Sentry) enforces `maskAllText: true` and `maskAllInputs: true`. Every text node, question answer, and input field is replaced with asterisks before recording.
5. **No Third-Party Advertising Trackers**:
   - 100% ad-free. The Android manifest completely omits `com.google.android.gms.permission.AD_ID`. Location permissions are explicitly disabled (`locationDelegation.enabled: false`).
6. **24-Month Retention & Right to Erasure**:
   - Inactive learner accounts are anonymized after 24 months via nightly maintenance.
   - Parents can request permanent account deletion via in-app controls or public data deletion request endpoint (`/delete-account`).

---

## 5. Security Architecture Review & Rollback Strategy

| Area | Current Security Controls | Verification Mechanism | Rollback Strategy |
| :--- | :--- | :--- | :--- |
| **Authentication** | Supabase Auth (JWT), bcrypt hashing, session proof tokens | `test/supabase-auth.test.ts`, `test/guest-session-security-flow.test.ts` | Revert to previous auth middleware; session tokens fail closed to guest mode |
| **Database RLS** | Explicit policies on all 19 migrations; `SECURITY DEFINER search_path` | `test/blocking-security-corrections.test.ts` | Re-apply previous migration file from `supabase/migrations/` |
| **API Endpoints** | Rate limiting, constant-time `CRON_SECRET`, schema validation | `test/phase1-security-and-resilience.test.ts`, `test/step6-scheduled-jobs.test.ts` | Reset endpoint to maintenance mode; rate limiters fall back to safe memory defaults |
| **Observability** | Sentry with COPPA masks, PostHog with PII scrubbing, Express handlers | `test/sentry-logging.test.ts`, `test/posthog-analytics.test.ts` | Set DSNs to empty strings; loggers instantly become dormant with zero network egress |
| **Mobile TWA** | Android API 36, Digital Asset Links fail-closed, zero ad permissions | `scripts/verify_assetlinks.ts`, `test/task8-android-packaging.test.ts` | Revert `twa-manifest.json` to previous version code; Web PWA operates independently |
| **Guardian Multi-Learner & PIN Auth** | 1 Parent -> N `learner_profiles` (no child emails), salted `scrypt`/`pgcrypto` PIN hash, 5-attempt / 15-min lockout, guardian session required | `test/guardian-learner-auth-redesign.test.ts`, `test/route-policy.test.ts` | Revert `20261105000001_guardian_multi_learner_profiles.sql` and `/api/parent/learners*` routes |
| **Resend Transactional Emails & Edge Function** | Server-only `RESEND_API_KEY` & `EMAIL_FROM`, `escapeHtml` + `sanitizeEmailUrl`, JWT/secret auth on `send-email` Edge Function, `email_delivery_logs` RLS | `test/resend-email-integration.test.ts`, `test/weekly-summary-email-status.test.ts` | Revert `server/email/emailTemplates.ts`, `server/email/transactionalEmailService.ts`, and `supabase/functions/send-email` |
