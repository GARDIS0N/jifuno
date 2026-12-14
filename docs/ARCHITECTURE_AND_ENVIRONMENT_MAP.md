# Jifuno Architecture & Environment Map

**Last Updated:** 2026-12-14  
**Zero Secret Values Policy:** This document lists variable names and architecture boundaries only—never secret values.

## 1. Application Architecture

| Layer | Technology | Entrypoints / Key Files |
|---|---|---|
| **Frontend SPA** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion | `src/App.tsx`, `src/components/student/*`, `src/components/parent/*`, `src/components/admin/*`, `src/components/session/DuolingoLessonModal.tsx` |
| **Build-Time Answer-Key Stripper** | Custom Vite plugin | `viteStripAnswerKeysPlugin.ts` (strips answer keys/explanations from browser chunks; verified by `scripts/scan_dist_for_answer_keys.mjs --strict`) |
| **Backend API** | Express 5 (serverless via Vercel + local `server.ts`) | `server/apiRouter.ts`, `server/contentReviewRouter.ts`, `server/generationOrchestratorRouter.ts`, `server/authMiddleware.ts`, `server/corsMiddleware.ts`, `server/darajaService.ts` |
| **Supabase Database & RPCs** | PostgreSQL + RLS + `SECURITY DEFINER` RPCs | `supabase/migrations/*`, `learner_get_published_questions`, `learner_submit_answer` (60/min rate limit + 4KB guard + replay nonce), `admin_get_overview`, `admin_set_question_status`, `log_admin_action` |
| **Supabase Edge Functions** | Deno | `supabase/functions/check-answer/index.ts` (v3 on staging, `verify_jwt: true`), `nightly-maintenance`, `send-weekly-summaries`, `send-welcome-email`, `weekly-summary` |
| **Offline Layer** | Service Worker + IndexedDB v2 + `localStorage` | `public/sw.js`, `src/services/offlineSync.ts` (stores sanitized questions + raw learner responses; purges v1 answer-bearing caches) |
| **Payments** | Safaricom Daraja M-Pesa Express (STK Push) | `server/darajaService.ts`, `src/components/parent/ParentBillingSection.tsx` (sandbox-only in staging; fail-closed in production) |

## 2. Authoritative Learner Grading Path

```
Learner UI (DuolingoLessonModal / LearningSessionModal)
  → cbeApi.checkAnswer (authenticated JWT + sessionId + attemptNonce)
    → Supabase RPC learner_submit_answer (or hardened /api/check-answer / Edge Function v3)
      → Verifies auth.uid(), PUBLISHED status, rate limit (60/min), payload <= 4KB, unique replay nonce
      → Grades privately on server, computes points, records attempt
      → Returns correctness, points, and post-submission explanation ONLY
```

## 3. Environment Separation

| Attribute | Staging (`jifuno-staging`) | Production (`jifuno`) |
|---|---|---|
| **Supabase Project Ref** | `hmbpethyexejjvvizqpo` | `gvddvgscydjzpqffwxrn` (READ-ONLY) |
| **App Origin** | `https://staging.jifuno.com` (proposed) | `https://jifuno.com` / `https://www.jifuno.com` |
| **Git Branch** | `feat/admin-content-review-audit` | `main` |
| **Cron Jobs** | Disabled by default (`403 STAGING_CRONS_DISABLED`) | Enabled with `NODE_ENV=production` + canonical `APP_URL` + `SUPABASE_URL` + `CRON_SECRET` |
| **M-Pesa** | Sandbox only (never `production`) | Live Daraja (fail-closed if creds missing) |
| **Pre-deploy Guard** | `DEPLOY_TARGET=staging node scripts/verify_env_isolation.mjs` | `DEPLOY_TARGET=production node scripts/verify_env_isolation.mjs` |
