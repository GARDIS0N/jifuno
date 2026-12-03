# Jifuno — Blocked Items Requiring Owner Action (`BLOCKED.md`)

**Last Updated:** 2026-12-03

| # | Item | Why Blocked | Owner Action Needed |
|---|---|---|---|
| 1 | **Live M-Pesa Daraja Payments** | Production Safaricom Daraja credentials (`MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`, `MPESA_CALLBACK_URL`) are not provisioned in this environment; never invent credentials or send real payments. | Provision live Daraja credentials in Vercel Production, set `MPESA_ENV=production` and `ALLOW_MPESA_SIMULATION=false`, and run a small-amount smoke test after production migrations are applied. |
| 2 | **Live Resend Transactional & Weekly Emails** | `RESEND_API_KEY` and verified sending domain (`hello@jifuno.com`) are not available; must not send real emails. | Configure `RESEND_API_KEY` in Supabase Edge Function secrets and verify DNS/SPF/DKIM for `jifuno.com`. |
| 3 | **Live Google Gemini AI Tutor & Telegram Bot** | `GEMINI_API_KEY` and `TELEGRAM_BOT_TOKEN` are not provisioned (local Socratic fallback works offline without cost). | Optionally configure `GEMINI_API_KEY` (`ENABLE_AI_TUTOR_LLM=true`) and `TELEGRAM_BOT_TOKEN` / `TELEGRAM_WEBHOOK_SECRET` when ready. |
| 4 | **Production Supabase Migration Application (`gvddvgscydjzpqffwxrn`)** | Production database is strictly READ SCHEMA ONLY during autonomous engineering. | Review `HANDOVER.md`, take a production backup, and apply the numbered migrations in exact order during an approved maintenance window. |
| 5 | **Publishing New Curriculum Content (Grades 1–2, 7–9 & Waves 1–10)** | Never publish unverified lesson content; KICD commercial-reuse clearance and human SME admin review are required. | Complete KICD verification and admin review in staging before promoting any governed lessons to `PUBLISHED`. |
| 6 | **Live Staging Migration Execution on `jifuno-staging` (`hmbpethyexejjvvizqpo`)** | `jifuno-staging` is currently `INACTIVE` (paused) and `restore_project` returned `ForbiddenException`: org `GARDIS0N` has reached the Supabase Free 2-active-project limit (currently used by `jifuno` production and `foleni`). We will NOT pause `foleni` or upgrade billing. | Pause an unused project (or upgrade plan), unpause `jifuno-staging`, then apply `supabase/migrations/20261203000001_harden_anon_insert_rls.sql` and run the RLS verification SQL script included in this PR. |
