# Jifuno Production Incident Checklist & Rollback Runbook

This runbook guides on-call engineers when handling production incidents, downtime, or payment processing anomalies on Jifuno.

---

## 1. Severity Levels

| Severity | Definition | Target Response | Target Resolution |
| :--- | :--- | :--- | :--- |
| **SEV-1 (Critical)** | Core app unavailable, database down, or M-Pesa STK push broken | < 15 minutes | < 2 hours |
| **SEV-2 (Major)** | Degradation in question answering, offline sync failures, slow API > 2s | < 1 hour | < 6 hours |
| **SEV-3 (Minor)** | Minor UI styling glitch, non-blocking copy error, report latency | < 12 hours | < 24 hours |

---

## 2. Emergency Response Steps

### Step 1: Confirm & Triage Incident
- Check system health endpoints: `https://jifuno.com/api/health` (production) and `https://staging.jifuno.com/api/health` (staging).
- Check Sentry error tracking dashboard for spikes in uncaught exceptions.
- Verify Vercel Function logs and error rates under Vercel Project Analytics.
- Check Supabase Database CPU, connection count, and replication health.

### Step 2: Immediate Mitigation
If an error spike follows a recent deployment:
- **Instant Vercel Rollback**:
  1. Open Vercel Dashboard -> **Deployments**.
  2. Locate the previous healthy deployment.
  3. Click the three dots menu `...` -> **Promote to Production**.
  4. Instant rollback takes effect in < 15 seconds without rebuilding.
- **Security Rollback Boundary (Non-Negotiable):** Never roll back to insecure client-trusted grading or the v1 `check-answer` Edge Function. Keep `check-answer` v3 (`verify_jwt: true`) and server-authoritative `learner_submit_answer` active; if grading fails, fail closed rather than weakening security controls.

### Step 3: M-Pesa Payment Failures
If parents report STK Push not appearing on phones:
1. Verify Daraja token generation: Check server logs for `Daraja OAuth token generation failed`.
2. Check Safaricom Daraja Portal service notices (scheduled Safaricom maintenance).
3. If Safaricom's API is temporarily degraded:
   - Ensure the client shows the user-friendly message: `"M-Pesa service is currently busy. Please retry in a few moments."`
   - All pending transactions will remain in `PENDING` state and reconcile automatically once the webhook is delivered.
4. Replay missed webhooks: Call `POST /api/payments/mpesa/callback` with transaction reference; the idempotent processor will safely activate the subscription without duplicate billing.

### Step 4: Database Incident & Data Loss
If database corruption or accidental deletion occurs:
1. Refer to `docs/BACKUP_AND_RESTORE.md`.
2. Locate the latest daily snapshot in Supabase Backups or `backups/jifuno_backup_*.json`.
3. Restore using Point-in-Time-Recovery (PITR) in Supabase or run the JSON restore script.
4. Verify table row counts and learner profiles.

---

## 3. Post-Mortem Template
Following resolution of any SEV-1 or SEV-2 incident, record:
1. **Summary**: Brief description of what happened.
2. **Timeline**: Time detected, time triaged, time mitigated, time resolved.
3. **Root Cause**: Underlying technical failure.
4. **Resolution**: How the issue was repaired.
5. **Action Items**: Preventative measures to ensure the failure mode cannot recur.
