# Jifuno Release Readiness & Definition of Done

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit` (PR #109 — DRAFT)  
**Staging Deployment Gate:** **NO-GO** (pending external Vercel/DNS/Auth provisioning)  
**Production Deployment Gate:** **NO-GO** (requires staging verification + explicit human approval)

## Definition of Done Checklist

| Gate | Requirement | Status | Verification Evidence |
|---|---|---|---|
| G1 | Zero answer-key leaks in browser bundle | **PASS** | `node scripts/scan_dist_for_answer_keys.mjs --strict`: 96 files, 0 source maps, 0 sensitive literal hits |
| G2 | Server-authoritative grading & replay protection | **PASS** | `learner_submit_answer` RPC + Edge Function v3 on staging + Phase 17/18/19 tests |
| G3 | Admin RBAC, immutable audit log & publication gate | **PASS** | Phase 14 adversarial DB + browser audit |
| G4 | Cron fail-closed server-only policy | **PASS** | Phase 22/23: 24/24 tests (15-case adversarial matrix + all 4 routes) |
| G5 | Environment isolation & fail-closed M-Pesa callback guard | **PASS** | `verify_env_isolation.mjs --self-test` 7/7 PASS; `resolveMpesaCallbackConfig` fail-closed across staging/prod/local |
| G6 | TypeScript lint (`tsc --noEmit`), Vite build & bundle budgets | **PASS** | `npm run lint` (0 errors); `App-*.js` 141.40 kB (37.26 kB gzip, -72.3%); `curriculum-data-*.js` 21.56 kB (7.36 kB gzip); **0 chunks > 500 kB** (largest 386.23 kB / 66.77 kB gzip); `audit:questions` (8,746 Qs, 0 mismatches) |
| G7 | Full automated test suite (84/84 repo test files + Phase 24 & 25) | **PASS** | `npm test` exit 0; `onboardingStorage` 34/34; `onboardingE2E` 34/34; `phase24` 7/7; `phase25` 6/6 |
| G8 | Multi-viewport browser E2E verification (`360px`/`390px`/`768px`/`1440px`) | **PASS** | Verified on `http://localhost:3000` (0 uncaught JS errors); fixed `TopGameHUD` 360px clipping, `ParentDashboard` 768px tab clipping, and `LegalPage` H1 contrast |
| G9 | Isolated `jifuno-staging` Vercel + `staging.jifuno.com` + Supabase Auth | **BLOCKED (Manual)** | Requires Vercel dashboard, DNS `CNAME`, and Staging Supabase Auth redirect config |
| G10 | Live production Vercel cron env compatibility check | **BLOCKED (Manual)** | Verify `APP_URL`, `SUPABASE_URL`, `CRON_SECRET` in production Vercel before merging PR #109 |
| G11 | Human educational review of 4,400 staging questions | **BLOCKED (Human)** | All 4,400 remain `REVIEW` / `UNVERIFIED` / `0` published |

## Rollback Policy
- Never roll back to insecure client-trusted grading or the v1 `check-answer` Edge Function.
- Every staging DB migration has a tested rollback SQL script in `supabase/migrations/`.
- Staging frontend rollback: redeploy prior verified secure commit on `jifuno-staging` while preserving all DB attempts and review events.
