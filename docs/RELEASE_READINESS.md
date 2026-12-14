# Jifuno Release Readiness & Definition of Done

**Last Updated:** 2026-12-14  
**Branch:** `feat/admin-content-review-audit` (PR #109 — DRAFT)  
**Staging Deployment Gate:** **NO-GO** (pending external Vercel/DNS/Auth provisioning)  
**Production Deployment Gate:** **NO-GO** (requires staging verification + explicit human approval)

## Definition of Done Checklist

| Gate | Requirement | Status | Verification Evidence |
|---|---|---|---|
| G1 | Zero answer-key leaks in browser bundle | **PASS** | `node scripts/scan_dist_for_answer_keys.mjs --strict`: 62 files, 0 source maps, 0 sensitive literal hits |
| G2 | Server-authoritative grading & replay protection | **PASS** | `learner_submit_answer` RPC + Edge Function v3 on staging + Phase 17/18/19 tests |
| G3 | Admin RBAC, immutable audit log & publication gate | **PASS** | Phase 14 adversarial DB + browser audit |
| G4 | Cron fail-closed server-only policy | **PASS** | Phase 22/23: 24/24 tests (15-case adversarial matrix + all 4 routes) |
| G5 | Environment isolation guard | **PASS** | `node scripts/verify_env_isolation.mjs --self-test`: 7/7 PASS |
| G6 | TypeScript lint (`tsc --noEmit`) & Vite build | **PASS** | `npm run lint` (0 errors), `npm run build` (8,746 Qs audited, 0 mismatches) |
| G7 | Full automated test suite (`npm test` / `test:all` + Phase 24) | **PASS** | `npm test` exit 0 (65+ suites + E2E 55/55); `phase24-product-completion-fixes.test.ts` 7/7 PASS |
| G8 | Local browser E2E verification (360px + 1440px) | **PASS** | 5/5 browser checks passed on `http://localhost:3000` (0 uncaught JS errors); fixed 360px `TopGameHUD` right-edge clipping |
| G9 | Isolated `jifuno-staging` Vercel + `staging.jifuno.com` + Supabase Auth | **BLOCKED (Manual)** | Requires Vercel dashboard, DNS `CNAME`, and Staging Supabase Auth redirect config |
| G10 | Live production Vercel cron env compatibility check | **BLOCKED (Manual)** | Verify `APP_URL`, `SUPABASE_URL`, `CRON_SECRET` in production Vercel before merging PR #109 |
| G11 | Human educational review of 4,400 staging questions | **BLOCKED (Human)** | All 4,400 remain `REVIEW` / `UNVERIFIED` / `0` published |

## Rollback Policy
- Never roll back to insecure client-trusted grading or the v1 `check-answer` Edge Function.
- Every staging DB migration has a tested rollback SQL script in `supabase/migrations/`.
- Staging frontend rollback: redeploy prior verified secure commit on `jifuno-staging` while preserving all DB attempts and review events.
