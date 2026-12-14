# Jifuno Command Center — Deployment & Operations Runbook

This runbook covers safely deploying the **Jifuno Command Center** Operations API (`/api/ops/*`), applying the additive Supabase schema, onboarding team members with least-privilege roles, and loading/distributing the Chrome Extension.

---

## 1. Pre-Deployment Checklist

- [ ] Verify you have a recent Supabase database backup (see `docs/BACKUP_AND_RESTORE.md`).
- [ ] Confirm `npm run lint`, `npm run test:command-center`, and `npm run test:security-auth` pass.
- [ ] Confirm `npm run build:api` has regenerated `api/_vercelApp.cjs` with zero `import.meta` or inlined JWTs.
- [ ] Confirm `extensions/command-center` passes `npm run typecheck`, `npm test`, and `npm run build`.

---

## 2. Applying the Additive Supabase Schema

Review [supabase/migrations/20261123000001_command_center_ops_tables.sql](../../supabase/migrations/20261123000001_command_center_ops_tables.sql) before running it in the Supabase SQL Editor (staging first, then production):

- **Non-destructive:** Does not drop or alter existing learner tables or existing audit tables (`admin_audit_log`, `admin_audit_logs`).
- **What it adds:**
  1. Widens `public.admin_roles` CHECK constraint to `super_admin`, `admin`, `developer`, `support`, `content_editor`, `viewer`.
  2. Creates RLS-protected `public.ops_approval_proposals`, `public.ops_alerts`, and `public.ops_incidents`.
  3. Creates read-only `public.view_unified_admin_audit_logs` (`security_invoker = true`).

---

## 3. Onboarding Authorized Team Members (RBAC)

Only users present in `public.admin_roles` can access Jifuno Command Center. Regular learners, parents, and teachers are automatically rejected (`403 Forbidden`).

Run as **Super Admin** in Supabase SQL Editor:

```sql
-- Grant or update a team member's Command Center role
INSERT INTO public.admin_roles (user_id, role)
VALUES ('<USER_UUID_FROM_AUTH_USERS>', 'developer') -- super_admin | admin | developer | support | viewer
ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
```

### Role Capabilities Matrix

| Capability | Super Admin | Admin | Developer | Support | Viewer |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Overview, System Health, Alerts, Incidents (Read) | Yes | Yes | Yes | Yes | Yes |
| Acknowledge Alerts | Yes | Yes | Yes | Yes | No |
| Create / Update Incidents | Yes | Yes | Yes | No | No |
| Learner Lookup (Masked PII, Audit Logged) | Yes | Yes | No | Yes | No |
| View Audit Logs | Yes | Yes | Yes | No | No |
| Propose Operational Actions | Yes | Yes | Yes | Yes | No |
| Approve / Reject Low–High Risk Proposals | Yes | Yes | No | No | No |
| Approve Critical Risk Proposals (Dual Control) | Yes | No | No | No | No |
| Dry-Run & Execute Allowlisted Safe Runbooks | Yes | Yes | No | No | No |

---

## 4. Configuring Vercel Production CORS

1. Load the built extension (`extensions/command-center/dist`) in Chrome (`chrome://extensions/`).
2. Copy the 32-character **Extension ID** (e.g. `abcdefghijklmnopabcdefghijklmnop`).
3. In Vercel → Project Settings → Environment Variables (Production & Preview), set:
   ```env
   ALLOWED_EXTENSION_IDS=abcdefghijklmnopabcdefghijklmnop
   ```
4. Redeploy the Vercel project so `server/corsMiddleware.ts` allows only your exact extension ID(s).

---

## 5. Building & Loading the Chrome Extension

```powershell
cd extensions/command-center
npm install
npm run build
```

1. Navigate to `chrome://extensions/` and enable **Developer mode**.
2. Click **Load unpacked** and select `extensions/command-center/dist`.
3. Click the **Jifuno Command Center** icon in Chrome's toolbar to open the Side Panel.
4. Click the gear icon on the login screen and enter:
   - **Jifuno Backend URL:** `https://jifuno.ke` (or `http://localhost:3000` for local dev)
   - **Supabase Project URL:** your project URL
   - **Supabase Public Anon Key:** your public anon key (**never** the `service_role` key)
5. Sign in with an authorized team email/password.

---

## 6. Security Invariants (Non-Negotiable)

- Never embed `SUPABASE_SERVICE_ROLE_KEY`, M-Pesa Daraja secrets, or GitHub tokens in the extension.
- Never bypass Row Level Security (RLS) for operator queries.
- Never allow automatic database modifications, payment operations, account deletion, or automatic deployments.
- Rejected and expired approval proposals can never be approved or executed.
