# Security Checklist (settings that live outside the code)

Tick these off before launch and re-check monthly. Items marked **(launch)** should be done before 2 Nov 2026.

## Accounts
- [ ] **(launch)** 2FA on GitHub, Vercel, Supabase, Google Play Console, Google account, domain registrar
- [ ] **(launch)** 2FA on every Jifuno admin account (the `super_admin` in `admin_roles`)
- [ ] Use a password manager; no shared logins
- [ ] Review who has access to Vercel, Supabase and GitHub; remove anyone who does not need it
- [ ] Rotate / re-scope any access token that was pasted into a chat or tool

## Supabase (Dashboard)
- [ ] **(launch)** Auth > Providers > Email: confirm email confirmation is ON
- [ ] **(launch)** Auth > Password security: enable **Leaked password protection** and set a minimum length of 8+
- [ ] **(launch)** Auth > URL configuration: Site URL and Redirect URLs list only your real domains
- [ ] **(launch)** Database > Backups: daily backups on; enable Point-in-Time Recovery if your plan allows; practise one restore (`docs/BACKUP_AND_RESTORE.md`)
- [ ] Auth > Rate limits: keep sign-up / sign-in limits at defaults or tighter
- [ ] Settings > API: the `service_role` key is used only by server code, never in the browser or a `VITE_` variable

## Vercel (Dashboard)
- [ ] **(launch)** Environment variables: `ALLOW_DEMO_ACCOUNTS` and `ENABLE_JARVIS` are NOT set in Production
- [ ] **(launch)** `MPESA_CALLBACK_SECRET`, `CRON_SECRET`, `TELEGRAM_WEBHOOK_SECRET` are set (32+ random characters)
- [ ] **(launch)** `VERCEL_TEAM_SLUG` set if preview deployments must call the API
- [ ] Firewall: add rate-limit rules on `/api/auth/*`, `/api/payments/*` and `/api/tutor/*`; know where "Attack Challenge Mode" is
- [ ] Deployment Protection: preview deployments require Vercel login
- [ ] Spend alerts on Vercel and on the Gemini API key (set a monthly cap)

## GitHub
- [ ] Settings > Code security: enable Dependabot alerts, Dependabot security updates and **secret scanning / push protection** where your plan offers it
- [ ] Branch protection on `main` needs GitHub Pro for private repos. Until then: merge only through pull requests with green CI, and never push straight to `main`
- [ ] Do not store secrets in GitHub Actions logs; the only Actions secret is `ANTHROPIC_API_KEY` (optional)

## Payments (M-Pesa)
- [ ] Production Daraja credentials only in Vercel Production env; sandbox credentials in Preview
- [ ] After go-live, rotate `MPESA_CALLBACK_SECRET` (it appears in the callback URL and can end up in logs)
- [ ] Reconcile payments weekly against the Daraja portal statement

## Android / Play Store
- [ ] **(launch)** Enrol in Play App Signing; back up the upload key and its password in two offline places
- [ ] Put the Play App Signing SHA-256 fingerprint in `ANDROID_SHA256_FINGERPRINT` so `/.well-known/assetlinks.json` verifies

## Children's data (Kenya Data Protection Act, 2019)
- [ ] Register with the Office of the Data Protection Commissioner (ODPC) as a data controller/processor
- [ ] Complete a short Data Protection Impact Assessment (children's data is higher risk)
- [ ] Keep the privacy policy and parental-consent text accurate to what the app actually collects
- [ ] Have a written breach plan: contain, assess, notify the ODPC within 72 hours, notify affected parents
- [ ] Never send names, schools or other personal details to the AI tutor provider

## Monitoring
- [ ] Set `ALERT_WEBHOOK_URL` to a chat you read daily
- [ ] Weekly: check Supabase Security Advisor, GitHub Actions "Security Scans", and Dependabot pull requests
- [ ] Test the incident steps in `docs/INCIDENT_CHECKLIST.md` once before launch
