# Jifuno UX and security audit

Date: 2026-11-09. Branch: `audit/ux-security-cleanup`.

## How this audit was done

- Static review of the repository (server, client, migrations, config).
- Read-only review of the live Supabase project: RLS policies, triggers, function bodies, security advisors.
- Automated tests: full `npm run test:all` (all passing) plus the admin-login suite and the new `test/audit-hardening.test.ts` (31 assertions).
- Production build (`npm run build`) and a scan of the built JavaScript.
- Not done: no browser, phone or device testing was possible. Every visual, mobile, payment-flow and click-through item is marked NOT TESTED.

## Status summary

| Area | Status | Notes |
|---|---|---|
| Admin accounts cannot be registered publicly | PASS | No admin option in any public form. Server now rejects `ADMIN` on sign-up (fixed, tested). |
| Role in `user_metadata` never grants admin or teacher | PASS | Found correct. Existing tests cover it. |
| Admin API routes authorised on the server | PASS | Role comes from `profiles` / `admin_roles`. 21 lockdown tests pass. |
| Database blocks self-promotion | PASS | `admin_roles` writes limited to super admins. Trigger blocks role changes and non-learner/parent inserts. Admin functions check the caller. Read from live policies, not exercised with a real non-admin token. |
| `POST /api/auth/register` accepted any role | FAIL, fixed | Allow-list is now `STUDENT` and `PARENT` (`TEACHER` in demo mode only). |
| `POST /api/teacher/assign` had no authentication | FAIL, fixed | Now requires teacher or admin. |
| Raw error text returned in 24 API 500 responses, and M-Pesa provider errors | FAIL, fixed | Logged on the server, generic message to the user. |
| Version, flag emoji and database wording on public admin login | FAIL, fixed | Removed. Required restricted-access message added. |
| Admin login revealed valid-but-not-admin credentials | FAIL, fixed | Single neutral message for every failure. |
| Provider name and demo emails shown on learner login | FAIL, fixed | Neutral messages. Demo shortcuts only in demo mode. |
| Sign-up could confirm an email already has an account | FAIL, fixed | Neutral message via `src/utils/authMessages.ts`. |
| "Demo Accounts" tab with an Admin button visible to everyone | FAIL, fixed | Demo mode only. |
| Teacher sign-up option silently created a learner account | FAIL, fixed | Hidden outside demo mode. |
| Copyright year | PASS | 2026. |
| Fake testimonials, logo walls, user statistics, "Edit with" badges | PASS | None found by search. |
| Server-side rate limiting on auth | PASS | Present, friendly wait message. Not load tested. |
| Password reset lets the user set a new password | NOT TESTED | Code covered by existing tests only, not run against a live project. |
| Mobile layouts, forms, games, assessments, payments, admin responsiveness | NOT TESTED | Needs a real Android device or browser. |
| Every button, tab and link works | NOT TESTED | Needs a browser. |

## Changes made

Components modified: `server/apiRouter.ts`, `api/_vercelApp.cjs` (regenerated with `npm run build:api`), `AdminLoginPage`, `LoginPage`, `AuthModal`, new `src/utils/authMessages.ts`, `package.json` (new `test:audit` script), `test/admin-login-and-authorization.test.ts` (updated to the new notice wording), new `test/audit-hardening.test.ts`.

Visual: decorative emoji on the three auth screens replaced with lucide icons, gradient buttons made solid, blur removed, the "100% Kid Safe" claim replaced with "Parent-gated settings". Counts across `src`: gradients 95 to 89, blur 25 to 22, emoji 675 to 624.

## Outstanding issues

1. Sample users in `adminService.ts` are returned when the live query yields nothing usable. This is fake data presented as real. Gate it behind demo mode.
2. Demo identities (`Kibet Kemboi`, `CBE Admin Wanjala`, demo emails) are still inside the production JavaScript. They are gated at runtime by `DEMO_MODE_ENABLED`, but the bundler cannot remove them because the flag reads `process.env`. Make the flag build-time only.
3. Typography: Plus Jakarta Sans is loaded in `index.html` but the body uses the system font stack. Needs a visual check before switching.
4. Two design languages: the admin login follows the brand (forest green, sunshine yellow, cream), the learner app is dark emerald (`#06140F`, `#10B981`). Needs a decision, then a token pass.
5. Remaining visual debt: 89 gradients, 91 purple-family classes, 624 emoji across 61 files. Largest: `AdminDashboard`, `ParentDashboard`, `MeProfileView`, `App.tsx`, `DuolingoLessonModal`, `OnboardingFlow`. Mascot and avatar emoji are intentional and should stay.
6. CSS tokens still carry old `--color-jarvis-*` names.
7. `style-src` and `script-src` in the CSP allow `'unsafe-inline'`.

## Items requiring manual action

1. Merge this PR and redeploy. The server fixes only ship once `api/_vercelApp.cjs` is deployed.
2. Add `SUPABASE_SERVICE_ROLE_KEY` to the Vercel project (server currently falls back to the anon key).
3. Turn on leaked-password protection in Supabase Auth settings (advisor warning).
4. Optional: revoke `anon` execute on `is_admin`, `has_admin_role`, `is_parent_of`, `is_parent_of_learner`. They return false for anonymous callers, so this is tidiness, not an open hole.
5. Test on a real small Android phone: login, sign-up, a lesson, an assessment, an M-Pesa payment, the admin dashboard.
