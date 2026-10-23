# Jifuno Final Production Launch Checklist

This checklist must be audited and verified before public launch and marketing push in Kenya.

---

## 1. Security & Compliance (Kenya Data Protection Act, 2019)
- [x] **Zero Hardcoded Secrets**: Scanned repository; zero API keys, database credentials, or secret tokens tracked in git.
- [x] **Row-Level Security (RLS)**: Enforced on all Supabase tables (`profiles`, `learning_attempts`, `subscriptions`, etc.).
- [x] **Child Privacy Protection**: No collection of child phone numbers, real names, national IDs, or physical addresses.
- [x] **Parental Consent Gate**: Consent captured before permanent learner account registration.
- [x] **Data Deletion API**: Working endpoint `POST /api/parent/delete-child-data` verified to purge all learner data.
- [x] **Security Headers**: Helmet middleware enabled with CSP, HSTS, X-Frame-Options, and X-Content-Type-Options.
- [x] **Rate Limiting**: Sliding-window IP rate limiter active on authentication and payment endpoints (429 Too Many Requests).

---

## 2. Payments & Monetization (Safaricom Daraja M-Pesa)
- [x] **Sandbox Verification**: STK Push tested with Daraja test credentials, simulating successful, cancelled, and timed-out pushes.
- [x] **Live Daraja Credentials**:
  - [ ] Switch `MPESA_ENVIRONMENT` to `production` in Vercel.
  - [ ] Update `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_CONSUMER_KEY`, and `MPESA_CONSUMER_SECRET` with live Safaricom credentials.
  - [ ] Verify production callback URL (`https://jifuno.vercel.app/api/payments/mpesa/callback`).
- [x] **Idempotency**: Webhook callback engine ignores replay attacks and duplicate deliveries.
- [x] **Client Non-Trust**: Payment verification strictly polls server backend; never accepts client assertions.
- [x] **Grace Period**: 48-hour grace period active upon subscription expiration.

---

## 3. Reliability & Offline Operation
- [x] **PWA & Offline Lesson Caching**: Lessons and questions cached locally for offline play on patchy data connections.
- [x] **Offline Queue Sync**: Attempts queued in IndexedDB/LocalStorage sync automatically when connectivity returns.
- [x] **Error Boundaries**: React ErrorBoundary wrappers around all major screen components to prevent white-screen crashes.
- [x] **Uptime & Health Endpoint**: `/api/health` returns status 200 with memory, uptime, and database ping.

---

## 4. Monitoring & Operations
- [x] **Automated Nightly Jobs**: Scheduled cron job handles streak evaluations, daily reminders, and subscription grace transitions.
- [x] **Error Telemetry**: Sentry error reporting configured with local fallback structured JSON logging.
- [x] **Automated Database Backups**: Supabase daily automated snapshots enabled with documented restore runbook (`docs/BACKUP_AND_RESTORE.md`).
- [x] **Executive Analytics**: DAU, retention (D1, D7), onboarding funnel, and revenue visible on `/admin`.

---

## 5. Rollback & Disaster Recovery
- [x] **Instant Rollback**: Vercel one-click deployment promotion tested and ready (< 15 second rollback).
- [x] **Database Restore**: Verified JSON database backup snapshot can be restored cleanly.
- [x] **Incident Checklist**: On-call runbook documented in `docs/INCIDENT_CHECKLIST.md`.
