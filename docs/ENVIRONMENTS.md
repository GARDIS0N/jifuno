# Jifuno Environments & Operations Guide

This document describes the environment separation, deployment lifecycle, configuration management, and monitoring for Jifuno.

---

## 1. Environment Topology

| Environment | Purpose | URL / Host | Branch | Database |
| :--- | :--- | :--- | :--- | :--- |
| **Development** | Local testing & coding | `http://localhost:3000` | Any local branch | Local fallback / Supabase Dev |
| **Preview** | Automated PR verification | `https://jifuno-git-<branch>.vercel.app` | Feature PRs (`feature/*`) | Supabase Staging |
| **Production** | Live learner application | `https://jifuno.vercel.app` (or custom domain) | `main` | Supabase Production |

---

## 2. CI/CD Lifecycle (GitHub Actions + Vercel)

1. **Pull Request Workflow**:
   - Every push to a feature branch with an open PR triggers the `.github/workflows/ci.yml` pipeline.
   - Pipeline steps:
     1. `npm run audit:questions` (verifies 8,700+ CBE question keys and positional balance).
     2. `npm run lint` (`tsc --noEmit` strict type check).
     3. `npm test` (all unit, integration, and e2e suites).
     4. `npm run build` (production Vite bundle build).
   - If any step fails, merge is blocked.
   - Concurrently, Vercel creates an isolated **Preview Deployment** linked in the PR comments for manual QA.

2. **Production Deployment**:
   - Merging an approved PR into `main` automatically triggers Vercel Production Deployment.
   - Build command: `npm run build`
   - Output directory: `dist/`
   - Serverless functions: `api/index.ts` handles all `/api/*` requests.

---

## 3. Environment Variables Reference

| Variable | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Browser (`VITE_`) | Yes | Supabase API endpoint for browser client |
| `VITE_SUPABASE_ANON_KEY` | Browser (`VITE_`) | Yes | Supabase anonymous public key under RLS |
| `SUPABASE_URL` | Server (`/api/*`) | Yes | Supabase endpoint for server operations |
| `SUPABASE_SERVICE_ROLE_KEY` | Server (`/api/*`) | Yes (Prod) | Privileged service key for persistent PostgreSQL storage, migrations, and cron operations (NEVER expose to client; no anon fallback) |
| `GEMINI_API_KEY` | Server (`/api/*`) | Yes | Google Gemini key for Socratic AI Tutor & Question Generation |
| `CRON_SECRET` | Server (`/api/*`) | Yes (Prod) | Secret token in `Authorization: Bearer <token>` to authenticate scheduled cron jobs |
| `ALERT_WEBHOOK_URL` | Server (`/api/*`) | Recommended | Webhook for error rate spikes and uptime alerts (WhatsApp/Slack/Discord) |
| `ALLOWED_ORIGINS` | Server (`/api/*`) | Recommended | Comma-separated allowlist of CORS origins |
| `APP_URL` | Server & Browser | No | Canonical production URL (default: `https://jifuno.vercel.app`) |
| `VITE_SENTRY_DSN` | Browser (`VITE_`) | Recommended | Sentry React DSN with automatic child text/input masking |
| `SENTRY_DSN` | Server (`/api/*`) | Recommended | Sentry Node DSN with sensitive header sanitization |
| `SENTRY_ORG` | Server / CI | Optional | Sentry organization slug (`jifuno`) |
| `VITE_POSTHOG_KEY` | Browser (`VITE_`) | Optional | PostHog project API key for privacy-safe product analytics |
| `VITE_POSTHOG_HOST` | Browser (`VITE_`) | Optional | PostHog host URL (default: `https://us.i.posthog.com`) |
| `VITE_LEGAL_ENTITY_NAME` | Browser / Build | Release Gate | Verified registered business entity name |
| `VITE_LEGAL_CONTACT_EMAIL` | Browser / Build | Release Gate | Verified legal & privacy contact email |
| `VITE_LEGAL_ADDRESS` | Browser / Build | Release Gate | Verified physical registered business address |
| `VITE_ODPC_REGISTRATION_NUMBER`| Browser / Build | Release Gate | Office of the Data Protection Commissioner certificate/registration number |
| `PLAY_STORE_FINGERPRINT` | Build / AssetLinks| Release Gate | 32-byte colon-separated SHA-256 fingerprint from Google Play Console |

---

## 4. Setting Environment Variables in Vercel

1. Open **Vercel Dashboard** > Select Project `jifuno`.
2. Go to **Settings** > **Environment Variables**.
3. Add variables and specify environments:
   - Check **Production** for production values.
   - Check **Preview** for preview PR test keys.
   - Check **Development** for pulling via `vercel env pull`.
