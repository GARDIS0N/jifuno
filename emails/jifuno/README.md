# Jifuno Branded Transactional Email Templates (`emails/jifuno/`)

## Brand Identity
- **Brand Name**: Jifuno
- **Tagline**: Learn. Play. Grow.
- **Primary Colour**: Forest Green (`#14532D`)
- **Secondary Colour**: Sunshine Yellow (`#FACC15`)
- **Background**: Cream (`#FFFDF2`)
- **Logo Direction**: Pure inline HTML/CSS symbol mark (`&#9733;`) — zero tracking pixels or third-party image dependencies.
- **Default Intended Sender**: `Jifuno <notifications@jifuno.com>` (configured via `EMAIL_FROM`).

## Available Templates

| File | Template Key | Sent By | Variables Supported |
| :--- | :--- | :--- | :--- |
| `verify-email.html` | `parent_verification` / `verify_email` | Supabase Auth (`Confirm signup`) **or** Custom Resend Edge Function (`send-email`) | Supabase: `{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .Email }}`<br/>Server: `parentName`, `verificationUrl`, `verificationCode` |
| `reset-password.html` | `password_reset` / `reset_password` | Supabase Auth (`Reset password`) **or** Custom Resend (`/api/auth/recover`) | Supabase: `{{ .ConfirmationURL }}`, `{{ .Email }}`<br/>Server: `recipientName`, `resetUrl`, `expiresInMinutes` |
| `welcome-parent.html` | `welcome` / `welcome_parent` | Custom Resend (`/api/auth/register` & `send-email`) | Server: `parentName`, `learnerNames`, `dashboardUrl` |
| `password-changed.html` | `password_changed` | Custom Resend (`/api/auth/password-changed` & `send-email`) | Server: `recipientName`, `occurredAt`, `actionUrl` |
| `email-change.html` | `email_change` | Supabase Auth (`Change email address`) **or** Custom Resend (`/api/auth/email-change`) | Supabase: `{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .NewEmail }}`<br/>Server: `recipientName`, `newEmail`, `confirmationUrl` |
| `magic-link.html` | `magic_link` | Supabase Auth (`Magic Link`) **or** Custom Resend (`/api/auth/magic-link`) | Supabase: `{{ .ConfirmationURL }}`, `{{ .Email }}`<br/>Server: `recipientName`, `magicLinkUrl`, `expiresInMinutes` |
| `learning-progress.html` | `learning_progress` | Custom Resend (Gated by `LEARNING_PROGRESS_EMAILS_ENABLED=true`, parent opt-in, and consent verification) | Server: `parentName`, `completedQuests`, `studyMinutes`, `focusSubject`, `dashboardUrl` |

## Child Privacy & Email Safety Controls (KDPA 2019 & COPPA)
1. **Parent-Directed Only**: Transactional and progress emails are sent exclusively to verified Parent/Guardian email addresses; children do not have individual email accounts.
2. **No Sensitive Child Data in Subject Lines**: Learning progress emails use the generic subject `"Jifuno Weekly Family Learning Summary"` and never place a child's name, grade, or scores in the subject line.
3. **Opt-In & Consent Gating**: Learning progress emails remain disabled by default until `LEARNING_PROGRESS_EMAILS_ENABLED=true`, parental consent (`consentVerified`), parent opt-in (`parentOptIn`), and data availability are verified.
4. **Zero Tracking Pixels**: All templates avoid external tracking pixels and third-party image beacons.
