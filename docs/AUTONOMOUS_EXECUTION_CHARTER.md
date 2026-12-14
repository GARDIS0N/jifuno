# Jifuno Autonomous Execution Charter (v1.0)

**Product:** Jifuno Learning Technologies — *Learn. Play. Grow.*  
**Curriculum:** Kenyan Competency-Based Curriculum / Education (CBC/CBE), Grades 1–9  
**Target Audience:** Parents and Learners (no school-management or teacher portals in initial product unless explicitly authorised)  
**Brand Identity:** Forest green (`#14532D`), Sunshine yellow (`#FACC15`), Cream (`#FFFDF2`), Mascot: Kasuku  
**Repository:** `GARDIS0N/jifuno`  
**Authorised Branch:** `feat/admin-content-review-audit` (PR #109 remains DRAFT)

## Non-Negotiable Environment Boundaries

| Environment | Identifier | Policy |
|---|---|---|
| **Production Supabase** | `gvddvgscydjzpqffwxrn` | **STRICTLY READ-ONLY.** Zero writes, zero migrations, zero schema changes, zero content publication, zero payment tests. |
| **Production Domain** | `jifuno.com` | Zero deployments, zero DNS changes, zero credential rotation. |
| **Staging Supabase** | `hmbpethyexejjvvizqpo` | Authorised for controlled testing, migrations (with rollback), and verification. Preserve all 4,400 `REVIEW` / `UNVERIFIED` questions. |
| **Staging Domain (Proposed)** | `staging.jifuno.com` | Separate `jifuno-staging` Vercel project; cron jobs disabled by default; zero production secrets. |

## Operating Loop

`INSPECT → PRIORITISE → IMPLEMENT → TEST → DEBUG → VERIFY → COMMIT → CONTINUE`

- Prioritise actual product completion over report generation.
- Never weaken security, RLS, grants, TypeScript lint, bundle scans, or tests to obtain a passing build.
- Every database migration must include a tested rollback script.
- Never expose credentials, tokens, service-role keys, or database URLs in docs, logs, or commits.

## Authority Boundaries

### Authorised Autonomous Work
- Fixing broken core journeys, auth flows, offline sync, CORS, payments hardening, and UI/UX defects.
- Refactoring components, improving accessibility, mobile responsiveness, loading/error/empty states, and performance.
- Adding and running unit, integration, security, and local browser E2E tests.
- Staging-only database testing (never modifying the 4,400 questions' review/publish status).

### Requires Explicit Human Approval
1. Production deployment or any production database/DNS/config change.
2. Financial, pricing, subscription coverage, or M-Pesa business configuration changes.
3. Approving, verifying, or publishing educational content (including the 4,400 staging questions).
4. Merging PR #109 into `main`.
5. Enabling staging cron jobs or connecting paid/external accounts.
6. Irreversible deletion of learner progress or historical attempts.
