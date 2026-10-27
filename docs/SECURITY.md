# Jifuno Security Notes

Last audit: 2026-10-27 (pre-launch). Scope: Supabase `public` schema functions, RLS policies, and the Express `/api` privacy routes.

## Controls verified in the live Supabase project
- `profiles` has a trigger (`protect_profile_privileged_columns`) that stops users changing their own `role` or `parent_user_id`; only `redeem_parent_link_code` may set `parent_user_id`.
- All `admin_*`, `get_admin_*`, `get_system_health` and `resolve_problem_report` functions check `is_admin()` / `has_admin_role()` internally.
- `parent_get_*` functions only return data for children linked to the caller (`parent_user_id = auth.uid()` or `is_parent_of`).
- `redeem_parent_link_code` is rate-limited (5 failures / 10 min / user); link codes expire after 15 minutes.

## Fixed in branch `security/security-definer-hardening`
| Issue | Fix |
| --- | --- |
| `merge_anonymous_progress` never checked the source learner, so a signed-in user could pull another learner's progress into their account | Source must be an anonymous (guest) auth user or an unknown guest ID, never a registered account |
| `delete_learner_data` left 8 learner-keyed tables behind and silently deleted the caller's own profile when passed someone else's ID | Purges every learner-keyed table; allows self, linked parent, admin; refuses everyone else |
| `has_active_subscription(uuid)` let any signed-in user probe any parent's subscription | Limited to self or admin |
| `/api/privacy/delete-data` and `/api/auth/merge-anonymous` called the RPC through the anon-key client, then returned fabricated success | Run as the caller via a token-scoped client; real errors are returned; 401 in production without a session; demo responses are labelled `demo: true` |
| `body-parser` high-severity advisory | `npm audit fix` (0 vulnerabilities) |

Migration file: `supabase/migrations/20261027_01_security_definer_hardening.sql`. Status of application to the live project is tracked in the PR / handover notes, not here.

## Accepted / open
- `anon` can EXECUTE `is_admin`, `has_admin_role`, `is_parent_of`, `is_parent_of_learner`. They only report the caller's own status and are referenced by RLS policies that also apply to `anon`. Revoking them would make guest reads error instead of returning no rows. Revisit only together with moving those policies to `TO authenticated`.
- `attempts`, `lesson_progress`, `review_queue`, `skill_mastery` insert policies allow `auth.uid() IS NULL`, so unauthenticated callers can insert rows under any `learner_id`. Needed only if guests play without any Supabase session; confirm the guest flow (`signInAnonymously`) and then require `authenticated`.
- `delete_learner_data` removes learner data and the `profiles` row but not the `auth.users` row. Google Play requires an in-app and web account-deletion path for apps with accounts; this needs a service-role Edge Function.
- `start_trial()` is one trial per auth account; new accounts can start new trials (business-logic, not access control).
- Supabase Auth leaked-password protection is disabled (dashboard setting; Auth > Providers > Email).
- Five tables have RLS enabled with no policies (`_supabase_migrations`, `parent_link_codes`, `parent_link_failures`, `telegram_polls`, `telegram_subscribers`). This is intentional deny-by-default; access is via SECURITY DEFINER functions or the service role.
