# Email Links & Deep-Link Configuration (`APP_URL` / `VITE_APP_URL`)

All links generated in Jifuno emails, authentication flows, and share/referral links go through a single canonical URL helper:
- App & Node server: [`src/utils/appUrl.ts`](../src/utils/appUrl.ts) (`buildAppUrl`, `sanitizeReturnTo`)
- Supabase Edge Functions (Deno): [`supabase/functions/_shared/appUrl.ts`](../supabase/functions/_shared/appUrl.ts) (`buildAppUrl`)

## 1. Environment Variables to Set Manually

Replace `<your-canonical-domain>` with your live custom domain (e.g. `https://jifuno.com` or `https://jifuno.ke` — **never** `https://jifuno.vercel.app` in production):

| Where to Set | Variable | Example Value | Used By |
|---|---|---|---|
| **Vercel → Settings → Environment Variables (Production)** | `APP_URL` | `https://jifuno.com` | Express API (`/api/referrals/my-code`, server email renderers) |
| **Vercel → Settings → Environment Variables (Production)** | `VITE_APP_URL` | `https://jifuno.com` | Browser bundle (`signUpWithEmail`, `resetPasswordForEmail`, `sendPasswordResetCode`, referral share links) |
| **Vercel → Settings → Environment Variables (Preview)** | `APP_URL` / `VITE_APP_URL` | `https://staging.jifuno.com` *(or preview custom URL)* | Preview builds *(note: `.vercel.app` is rejected when `NODE_ENV=production`)* |
| **Supabase Dashboard → Edge Functions → Secrets** | `APP_URL` | `https://jifuno.com` | `send-welcome-email`, `send-weekly-summaries`, `weekly-summary` |

> **Fail-loud safety**: In production (`NODE_ENV=production` or inside Supabase Edge Functions), `buildAppUrl()` throws an explicit error if `APP_URL` is missing or points to `*.vercel.app` instead of silently sending `jifuno.vercel.app` links.

---

## 2. Supabase Auth Dashboard Settings (Manual)

In **Supabase Dashboard → Authentication → URL Configuration** (project `jifuno` / `gvddvgscydjzpqffwxrn`):

1. **Site URL**:
   ```text
   https://jifuno.com
   ```
   *(Or `https://jifuno.ke` if `.ke` is your primary domain. Do not leave this set to `https://jifuno.vercel.app`.)*

2. **Redirect URLs** (Allow-list):
   - `https://jifuno.com/**`
   - `https://jifuno.com/learn**`
   - `https://jifuno.com/parent/reports**`
   - `https://jifuno.com/admin/login?mode=reset-password`
   - `http://localhost:5173/**` *(optional, for local development only)*

3. **Redeploy Updated Edge Functions** (once `APP_URL` secret is set in Supabase):
   - `send-welcome-email` ([`supabase/functions/send-welcome-email/index.ts`](../supabase/functions/send-welcome-email/index.ts))
   - `send-weekly-summaries` ([`supabase/functions/send-weekly-summaries/index.ts`](../supabase/functions/send-weekly-summaries/index.ts))
   - `weekly-summary` ([`supabase/functions/weekly-summary/index.ts`](../supabase/functions/weekly-summary/index.ts))

---

## 3. Deep-Link Routes per Email Type

| Email Type | Generated Path & Query | Post-Login Behavior |
|---|---|---|
| **Welcome Email** | `/learn?source=welcome_email` | Opens learner home (`/learn`) after login |
| **Weekly Parent Summary** | `/parent/reports?learner=<id>&week=<YYYY-MM-DD>&source=weekly_summary` | Opens `ParentDashboard` on the **Reports** tab with that child selected |
| **Admin Weekly Health Report** | `/admin?tab=health&source=weekly_health_email` | Preserves `/admin?tab=health` across Admin sign-in |
| **Lesson / Daily Reminder** | `/lesson/<missionId>?source=daily_reminder` | Opens that exact `missionId` lesson modal after login |
| **Payment Receipt** | `/billing?receipt=<receiptNo>&source=payment_receipt` | Opens `ParentDashboard` on the **Billing** tab |
| **Signup Verification** | `/learn?verified=1` *(or `/parent/reports?verified=1` for parents)* | Lands directly on the role-appropriate screen |
| **Admin Password Reset** | `/admin/login?mode=reset-password` | Opens the Set New Password recovery form |
| **Referral Share Link** | `/learn?ref=<code>` | Preserves referral code for onboarding/signup |

All unauthenticated visits capture the destination via `sanitizeReturnTo()`, pass `?returnTo=<encoded>` to `/login` (or `/admin/login`), reject any external or protocol-relative URL (`https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:`), and restore the destination immediately after sign-in.
