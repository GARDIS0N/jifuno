# Jifuno branded email templates

Playful, parent-friendly transactional email design system.

Brand palette: forest green #14532D, sunshine yellow #FACC15, warm cream #FFFDF2.
Header mark: sprout emoji symbol placeholder plus JIFUNO wordmark. Replace with approved logo artwork when available.

## Templates
- verify-email.html — Supabase Auth confirmation
- reset-password.html — Supabase Auth recovery
- welcome-parent.html — custom transactional email
- password-changed.html — custom security notification
- email-change-confirmation.html — Supabase Auth email change
- magic-link.html — Supabase Auth magic link, if enabled
- learning-progress.html — future opt-in parent update

## Integration notes
- Supabase Auth templates use Supabase Go template variables such as {{ .Email }}, {{ .NewEmail }}, and {{ .ConfirmationURL }}. Assign each file to the matching Auth email template; do not assume all flows use identical token semantics.
- Custom Resend emails use illustrative placeholders such as {{parent_name}}. Your server-side Edge Function must populate and HTML-escape these values from trusted, authorized data; Resend does not automatically interpolate arbitrary raw HTML placeholders.
- Send authentication mail through Supabase Custom SMTP configured with Resend. Use the Resend API from server-side Edge Functions only for custom transactional mail.
- Never expose API keys in browser code, repository files, or email markup.
- Set Supabase Site URL to https://jifuno.com and allowlist only real callback routes used by the app.
- Learning progress email must remain opt-in and disabled until parent preferences and reliable progress data are implemented.
- Test all links, expiry, mobile rendering, and delivery before production.
- Suggested sender: Jifuno <notifications@jifuno.com>.
