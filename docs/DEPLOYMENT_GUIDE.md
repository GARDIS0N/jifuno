# Jifuno Deployment Guide

This guide details the deployment steps for launching and maintaining Jifuno on Vercel and Supabase.

---

## 1. Prerequisites
- GitHub Repository: `GARDIS0N/jifuno`
- Vercel Team/Personal Account connected to GitHub
- Supabase Project (PostgreSQL 15+)
- Safaricom Daraja Developer Account (for M-Pesa STK Push)

---

## 2. Vercel Configuration

### Project Settings
- **Framework Preset**: Vite
- **Root Directory**: `./`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### Required Environment Variables in Vercel
Navigate to **Project Settings > Environment Variables** and configure:

| Variable Name | Environment | Description | Example Value |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Production, Preview | Execution environment | `production` |
| `VITE_SUPABASE_URL` | All | Supabase project REST endpoint | `https://xyzcompany.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | All | Public anonymous client key | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Production | Server-side elevated database key | `eyJhbGciOi...` (NEVER prefix with VITE_) |
| `DATABASE_URL` | Production | Direct PostgreSQL connection string | `postgres://postgres:pwd@db...supabase.co:5432/postgres` |
| `MPESA_ENVIRONMENT` | Production | Daraja mode | `production` (or `sandbox` for testing) |
| `MPESA_CONSUMER_KEY` | Production | Daraja App Consumer Key | `7A8b...` |
| `MPESA_CONSUMER_SECRET` | Production | Daraja App Consumer Secret | `9F1c...` |
| `MPESA_PASSKEY` | Production | Lipa Na M-Pesa Online Passkey | `bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919` |
| `MPESA_SHORTCODE` | Production | Business Paybill or Till Number | `174379` (sandbox) or live Till/Paybill |
| `MPESA_CALLBACK_URL` | Production | Public webhook for Daraja callbacks | `https://jifuno.vercel.app/api/payments/mpesa/callback` |
| `VITE_SENTRY_DSN` | Production & Preview | Error monitoring telemetry | `https://key@sentry.io/123456` |
| `UPTIME_WEBHOOK_URL` | Production | Incident webhook (Discord / Slack / WhatsApp) | `https://discord.com/api/webhooks/...` |

---

## 3. Database Migration Execution (Production)
Run SQL migrations in the Supabase SQL Editor in the following order:
1. `supabase/migrations/20260401000001_cbe_schema_and_rls.sql` (Creates core schemas, RLS, and security policies)
2. `supabase/migrations/20260401000002_data_deletion_and_guest_merge.sql` (Adds child data deletion & anonymous merging)

Verify tables created:
- `profiles`, `student_profiles`, `parent_profiles`
- `learning_attempts`, `review_queue`, `skill_mastery`
- `subscriptions`, `payment_transactions`, `referral_records`

---

## 4. Continuous Deployment Pipeline
- Merging to branch `main` automatically triggers production deployment on Vercel.
- Feature branches (`feature/*`) receive automated preview deployments (`https://jifuno-git-<branch>.vercel.app`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) runs linting, question auditing, and automated tests on every PR prior to merge.
