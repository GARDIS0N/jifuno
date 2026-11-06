import { escapeHtml } from './emailAdapter.js';

/**
 * Jifuno Branded Responsive Transactional Email Templates
 *
 * Brand Identity:
 * - Brand name: Jifuno ("Learn. Play. Grow.")
 * - Primary Forest Green: #14532D (with emerald accent #059669)
 * - Secondary Sunshine Yellow: #FACC15 (with gold accent #fbbf24)
 * - Background Cream: #FFFDF2
 * - Logo Direction: Symbol-based inline mark (&#9733;) — zero tracking pixels or third-party images
 * - Responsive single-column layout (max-width: 600px) with @media only screen and (max-width: 600px)
 *   rules for mobile & desktop email clients, plus plain-text fallback for every template.
 */

export type TransactionalEmailTemplateType =
  | 'parent_verification'
  | 'password_reset'
  | 'welcome'
  | 'security_notification'
  | 'password_changed'
  | 'email_change'
  | 'magic_link'
  | 'learning_progress';

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
  templateType: TransactionalEmailTemplateType;
}

export interface ParentVerificationEmailParams {
  parentName: string;
  verificationUrl?: string;
  verificationCode?: string;
  expiresInMinutes?: number;
}

export interface PasswordResetEmailParams {
  recipientName: string;
  resetUrl?: string;
  expiresInMinutes?: number;
}

export interface WelcomeEmailParams {
  parentName: string;
  learnerNames?: string[];
  dashboardUrl?: string;
}

export interface SecurityNotificationEmailParams {
  recipientName: string;
  eventTitle: string;
  eventDescription: string;
  occurredAt?: string;
  learnerName?: string;
  actionUrl?: string;
}

export interface PasswordChangedEmailParams {
  recipientName: string;
  occurredAt?: string;
  actionUrl?: string;
}

export interface EmailChangeConfirmationParams {
  recipientName: string;
  currentEmail?: string;
  newEmail: string;
  confirmationUrl?: string;
  expiresInMinutes?: number;
}

export interface MagicLinkEmailParams {
  recipientName?: string;
  email?: string;
  magicLinkUrl?: string;
  expiresInMinutes?: number;
}

export interface LearningProgressEmailParams {
  parentName: string;
  completedQuests: number;
  studyMinutes: number;
  focusSubject?: string;
  dashboardUrl?: string;
}

export const PRODUCTION_SITE_URL = 'https://jifuno.com';
export const DEFAULT_APP_URL = 'https://jifuno.ke';

/**
 * Strict allowlist of trusted Jifuno domains.
 * Prevents phishing link injection, open redirects, and deceptive lookalike domains.
 */
export const ALLOWED_EMAIL_DOMAINS: readonly string[] = [
  'jifuno.com',
  'www.jifuno.com',
  'jifuno.ke',
  'www.jifuno.ke',
  'localhost',
  '127.0.0.1'
];

/**
 * Ensures only safe HTTPS URLs on strictly allowed Jifuno domains
 * are placed in email href attributes.
 * Rejects external domains, lookalike domains, deceptive suffixes,
 * unencrypted HTTP (except localhost during development), javascript:, data:,
 * vbscript:, and malformed URLs.
 */
export function sanitizeEmailUrl(
  rawUrl: string | undefined,
  fallbackPath = '',
  baseSiteUrl: string = DEFAULT_APP_URL
): string {
  const cleanBase = (baseSiteUrl || DEFAULT_APP_URL).replace(/\/+$/, '');
  const cleanPath = fallbackPath ? (fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`) : '';
  const fallback = `${cleanBase}${cleanPath}`;
  if (!rawUrl || typeof rawUrl !== 'string') {
    return fallback;
  }
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.toLowerCase();

    // Protocol check: only https allowed, except local dev (localhost/127.0.0.1)
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
      return fallback;
    }

    // Strict domain check: reject lookalike domains (e.g., eviljifuno.com, jifuno.com.attacker.com)
    const isAllowed =
      ALLOWED_EMAIL_DOMAINS.includes(hostname) ||
      hostname.endsWith('.jifuno.com') ||
      hostname.endsWith('.jifuno.ke');

    if (!isAllowed) {
      return fallback;
    }

    // Reject scripts or dangerous protocols in query string or hash
    const rawRest = `${parsed.search}${parsed.hash}`;
    if (/javascript:|data:|vbscript:/i.test(rawRest)) {
      return fallback;
    }

    return parsed.toString();
  } catch {
    return fallback;
  }
}

interface LayoutOptions {
  preheader: string;
  badgeText: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

/**
 * Wraps email content in a responsive, mobile-first Jifuno HTML layout
 * featuring Forest Green (#14532D), Sunshine Yellow (#FACC15), and Cream (#FFFDF2),
 * with a symbol-based brand mark and zero tracking pixels or external image dependencies.
 */
export function renderJifunoEmailLayout(options: LayoutOptions): string {
  const safePreheader = escapeHtml(options.preheader);
  const safeBadge = escapeHtml(options.badgeText);
  const safeHeading = escapeHtml(options.heading);
  const safeCtaLabel = options.ctaLabel ? escapeHtml(options.ctaLabel) : '';
  const safeCtaUrl = options.ctaUrl ? escapeHtml(sanitizeEmailUrl(options.ctaUrl)) : '';
  const safeFooterNote = options.footerNote
    ? escapeHtml(options.footerNote)
    : 'You are receiving this transactional email because of activity on your Jifuno Parent & Guardian account.';

  const ctaSection =
    safeCtaLabel && safeCtaUrl
      ? `
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0 20px 0; width: 100%;">
                <tr>
                  <td align="center">
                    <a href="${safeCtaUrl}" class="jifuno-cta-btn" style="display: inline-block; background-color: #14532D; background-image: linear-gradient(135deg, #14532D 0%, #059669 100%); color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 14px; border-bottom: 3px solid #FACC15; box-shadow: 0 4px 12px rgba(20, 83, 45, 0.22);">
                      ${safeCtaLabel}
                    </a>
                  </td>
                </tr>
              </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${safeHeading}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    body { margin: 0; padding: 0; background-color: #FFFDF2; width: 100% !important; }
    @media only screen and (max-width: 600px) {
      .jifuno-wrapper { padding: 16px 10px !important; }
      .jifuno-card { border-radius: 18px !important; }
      .jifuno-header { padding: 24px 20px !important; }
      .jifuno-content { padding: 24px 20px !important; }
      .jifuno-heading { font-size: 22px !important; line-height: 28px !important; }
      .jifuno-cta-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFDF2; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #14532D;">
  <!-- Hidden Preheader -->
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; font-size: 1px; line-height: 1px; color: #FFFDF2;">
    ${safePreheader}
  </div>

  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #FFFDF2;">
    <tr>
      <td align="center" class="jifuno-wrapper" style="padding: 32px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" class="jifuno-card" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 8px 28px rgba(20, 83, 45, 0.08);">
          <!-- Sunshine Yellow Accent Bar (#FACC15 / #fbbf24) -->
          <tr>
            <td style="background-color: #FACC15; background-image: linear-gradient(90deg, #FACC15 0%, #fbbf24 50%, #059669 100%); height: 6px; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- Forest Green Brand Header (#14532D) with Symbol-Based Logo -->
          <tr>
            <td class="jifuno-header" style="background-color: #14532D; background-image: linear-gradient(135deg, #14532D 0%, #059669 100%); padding: 28px 32px; text-align: left;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td width="48" valign="middle">
                    <div style="width: 40px; height: 40px; border-radius: 12px; background-color: #FACC15; color: #14532D; font-size: 22px; font-weight: 900; line-height: 40px; text-align: center;">
                      &#9733;
                    </div>
                  </td>
                  <td valign="middle" style="padding-left: 12px;">
                    <span style="display: inline-block; background-color: #FACC15; color: #14532D; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding: 3px 10px; border-radius: 999px;">
                      ${safeBadge}
                    </span>
                    <div style="margin-top: 6px; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">
                      Jifuno <span style="color: #FACC15;">.</span>
                    </div>
                    <div style="font-size: 12px; color: #fef08a; font-weight: 600; margin-top: 2px;">
                      Learn. Play. Grow. — Kenyan CBC Learning (Grades 3–6)
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body Content -->
          <tr>
            <td class="jifuno-content" style="padding: 32px;">
              <h1 class="jifuno-heading" style="margin: 0 0 16px 0; font-size: 24px; line-height: 32px; font-weight: 800; color: #14532D;">
                ${safeHeading}
              </h1>
              <div style="font-size: 15px; line-height: 24px; color: #334155;">
                ${options.bodyHtml}
              </div>
              ${ctaSection}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #FFFDF2; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 18px; color: #64748b;">
                ${safeFooterNote}
              </p>
              <p style="margin: 0; font-size: 12px; line-height: 18px; color: #94a3b8;">
                &copy; ${new Date().getFullYear()} Jifuno &bull; <a href="https://jifuno.com" style="color: #14532D; text-decoration: underline;">jifuno.com</a> &bull; Need help? <a href="mailto:notifications@jifuno.com" style="color: #14532D; text-decoration: underline;">notifications@jifuno.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Verify Email (Parent Registration Verification)
 */
export function buildParentVerificationEmail(
  params: ParentVerificationEmailParams
): RenderedEmailTemplate {
  const safeName = escapeHtml((params.parentName || 'Parent / Guardian').trim());
  const expiresMinutes =
    typeof params.expiresInMinutes === 'number' && params.expiresInMinutes > 0
      ? params.expiresInMinutes
      : 60;
  const verifyUrl = sanitizeEmailUrl(
    params.verificationUrl,
    '/login?verify=parent',
    PRODUCTION_SITE_URL
  );
  const safeCode = params.verificationCode ? escapeHtml(params.verificationCode.trim()) : '';

  const codeBlockHtml = safeCode
    ? `
      <div style="margin: 20px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px; text-align: center;">
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #14532D; margin-bottom: 6px;">
          Verification Code
        </div>
        <div style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #14532D; font-family: 'Courier New', Courier, monospace;">
          ${safeCode}
        </div>
      </div>`
    : '';

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      Thank you for creating your Jifuno Parent &amp; Guardian account! Please verify your email address to secure your family account and manage your children's CBC learning profiles.
    </p>
    ${codeBlockHtml}
    <p style="margin: 0 0 10px 0; font-size: 13px; color: #64748b;">
      This verification link expires in <strong>${expiresMinutes} minutes</strong>. If you did not create a Jifuno account, you can safely ignore this email.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Verify your Jifuno Parent & Guardian email address to activate your family account.',
    badgeText: 'Parent Verification',
    heading: 'Verify Your Parent Account',
    bodyHtml,
    ctaLabel: 'Verify Email Address',
    ctaUrl: verifyUrl,
    footerNote: 'Sent by Jifuno to confirm parent/guardian consent and email ownership.'
  });

  const text = [
    `Habari ${params.parentName || 'Parent / Guardian'},`,
    '',
    'Thank you for creating your Jifuno Parent & Guardian account!',
    "Please verify your email address to secure your family account and manage your children's CBC learning profiles.",
    safeCode ? `\nVerification Code: ${params.verificationCode?.trim()}` : '',
    `\nVerify your email: ${verifyUrl}`,
    `\nThis verification link expires in ${expiresMinutes} minutes. If you did not create a Jifuno account, you can safely ignore this email.`
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: 'Verify your Jifuno Parent & Guardian Account',
    html,
    text,
    templateType: 'parent_verification'
  };
}

/**
 * 2. Reset Password Email
 */
export function buildPasswordResetEmail(
  params: PasswordResetEmailParams
): RenderedEmailTemplate {
  const safeName = escapeHtml((params.recipientName || 'Parent / Guardian').trim());
  const expiresMinutes =
    typeof params.expiresInMinutes === 'number' && params.expiresInMinutes > 0
      ? params.expiresInMinutes
      : 30;
  const resetUrl = sanitizeEmailUrl(
    params.resetUrl,
    '/login?mode=reset-password',
    PRODUCTION_SITE_URL
  );

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      We received a request to reset the password for your Jifuno Parent &amp; Guardian account. Click the button below to choose a new password.
    </p>
    <div style="margin: 18px 0; padding: 14px 16px; background-color: #FFFDF2; border-left: 4px solid #14532D; border-radius: 10px; font-size: 13px; color: #14532D;">
      For your family's security, this password reset link is valid for <strong>${expiresMinutes} minutes</strong> and can only be used once.
    </div>
    <p style="margin: 0; font-size: 13px; color: #64748b;">
      If you did not request a password reset, no changes have been made to your account. You can safely ignore this message.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Reset your Jifuno Parent & Guardian password securely.',
    badgeText: 'Account Recovery',
    heading: 'Reset Your Jifuno Password',
    bodyHtml,
    ctaLabel: 'Reset Password',
    ctaUrl: resetUrl,
    footerNote: 'You received this email because a password recovery request was submitted for your Jifuno account.'
  });

  const text = [
    `Habari ${params.recipientName || 'Parent / Guardian'},`,
    '',
    'We received a request to reset the password for your Jifuno Parent & Guardian account.',
    `Reset your password using this link (valid for ${expiresMinutes} minutes):`,
    resetUrl,
    '',
    'If you did not request a password reset, no changes have been made to your account.'
  ].join('\n');

  return {
    subject: 'Reset your Jifuno Password',
    html,
    text,
    templateType: 'password_reset'
  };
}

/**
 * 3. Welcome Parent Email
 */
export function buildWelcomeEmail(params: WelcomeEmailParams): RenderedEmailTemplate {
  const safeName = escapeHtml((params.parentName || 'Parent / Guardian').trim());
  const dashboardUrl = sanitizeEmailUrl(
    params.dashboardUrl,
    '/parent',
    PRODUCTION_SITE_URL
  );
  const learners = Array.isArray(params.learnerNames)
    ? params.learnerNames.map(n => n.trim()).filter(Boolean)
    : [];

  const learnersListHtml =
    learners.length > 0
      ? `
      <div style="margin: 18px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px;">
        <div style="font-size: 13px; font-weight: 800; color: #14532D; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
          Learner Profiles Ready
        </div>
        <ul style="margin: 0; padding-left: 20px; color: #14532D; font-weight: 600;">
          ${learners.map(name => `<li style="margin-bottom: 4px;">${escapeHtml(name)}</li>`).join('')}
        </ul>
      </div>`
      : '';

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Karibu Jifuno, <strong>${safeName}</strong>!</p>
    <p style="margin: 0 0 14px 0;">
      Welcome to Kenya's interactive Competency-Based Curriculum (CBC) learning adventure for Grades 3 to 6. With one Parent &amp; Guardian account, you can manage multiple learner profiles under a single family login.
    </p>
    ${learnersListHtml}
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 18px 0; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px; padding: 16px;">
      <tr>
        <td>
          <div style="font-size: 14px; font-weight: 700; color: #14532D; margin-bottom: 8px;">
            Getting Started with Your Family Account:
          </div>
          <div style="font-size: 13px; line-height: 21px; color: #1e293b;">
            1. <strong>Add Learner Profiles:</strong> Set each child's name, Grade (3–6), avatar, and optional 4-digit Learner PIN.<br/>
            2. <strong>Who is Learning Today?:</strong> Children pick their own card to track XP, coins, streaks, and CBC mastery independently.<br/>
            3. <strong>Parent Dashboard:</strong> Review progress and manage learner PINs anytime.
          </div>
        </td>
      </tr>
    </table>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Karibu Jifuno! Your Parent & Guardian family learning account is ready.',
    badgeText: 'Karibu Jifuno',
    heading: 'Welcome to Jifuno! Learn. Play. Grow.',
    bodyHtml,
    ctaLabel: 'Open Family Dashboard',
    ctaUrl: dashboardUrl,
    footerNote: 'Thank you for joining Jifuno — empowering Kenyan learners in Grades 3–6.'
  });

  const text = [
    `Karibu Jifuno, ${params.parentName || 'Parent / Guardian'}!`,
    '',
    "Welcome to Kenya's interactive CBC learning adventure for Grades 3 to 6.",
    learners.length > 0 ? `Learner Profiles: ${learners.join(', ')}` : '',
    '',
    '1. Add Learner Profiles for each child (Grades 3-6) with an optional 4-digit Learner PIN.',
    '2. Let your children choose their profile on "Who is learning today?" to track XP, coins, and streaks.',
    '3. Monitor their CBC mastery from your Parent Dashboard.',
    '',
    `Open Jifuno: ${dashboardUrl}`
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: 'Welcome to Jifuno! Learn. Play. Grow.',
    html,
    text,
    templateType: 'welcome'
  };
}

/**
 * 4. Password Changed Confirmation Email
 */
export function buildPasswordChangedEmail(
  params: PasswordChangedEmailParams
): RenderedEmailTemplate {
  const safeName = escapeHtml((params.recipientName || 'Parent / Guardian').trim());
  const timestamp = escapeHtml(params.occurredAt || new Date().toISOString());
  const actionUrl = sanitizeEmailUrl(
    params.actionUrl,
    '/login?mode=reset-password',
    PRODUCTION_SITE_URL
  );

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      This email confirms that the password for your Jifuno Parent &amp; Guardian account was changed on <strong>${timestamp}</strong>.
    </p>
    <div style="margin: 18px 0; padding: 14px 16px; background-color: #FEF9C3; border-left: 4px solid #FACC15; border-radius: 10px; font-size: 13px; color: #14532D;">
      If you made this change, no further action is needed. If you did not authorize this password change, please reset your password immediately.
    </div>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Security confirmation: Your Jifuno Parent & Guardian password was updated.',
    badgeText: 'Security Confirmation',
    heading: 'Your Password Was Changed',
    bodyHtml,
    ctaLabel: 'Review Account Security',
    ctaUrl: actionUrl,
    footerNote: 'Important security confirmation for your Jifuno Parent & Guardian account.'
  });

  const text = [
    `Habari ${params.recipientName || 'Parent / Guardian'},`,
    '',
    `The password for your Jifuno Parent & Guardian account was changed on ${params.occurredAt || new Date().toISOString()}.`,
    '',
    'If you made this change, no further action is needed.',
    'If you did not authorize this change, reset your password immediately:',
    actionUrl
  ].join('\n');

  return {
    subject: 'Your Jifuno Password Was Changed',
    html,
    text,
    templateType: 'password_changed'
  };
}

/**
 * 5. Email Change Confirmation Email
 */
export function buildEmailChangeEmail(
  params: EmailChangeConfirmationParams
): RenderedEmailTemplate {
  const safeName = escapeHtml((params.recipientName || 'Parent / Guardian').trim());
  const safeCurrent = params.currentEmail ? escapeHtml(params.currentEmail.trim()) : '';
  const safeNew = escapeHtml((params.newEmail || '').trim());
  const expiresMinutes =
    typeof params.expiresInMinutes === 'number' && params.expiresInMinutes > 0
      ? params.expiresInMinutes
      : 60;
  const confirmUrl = sanitizeEmailUrl(
    params.confirmationUrl,
    '/login?mode=email-change',
    PRODUCTION_SITE_URL
  );

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      Please confirm updating your Jifuno Parent &amp; Guardian email address${
        safeCurrent ? ` from <strong>${safeCurrent}</strong>` : ''
      } to <strong>${safeNew}</strong>.
    </p>
    <p style="margin: 0; font-size: 13px; color: #64748b;">
      This confirmation link expires in <strong>${expiresMinutes} minutes</strong>. If you did not request this email change, do not click the button and review your account security immediately.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Confirm your new email address for your Jifuno Parent & Guardian account.',
    badgeText: 'Email Update',
    heading: 'Confirm Email Address Change',
    bodyHtml,
    ctaLabel: 'Confirm New Email Address',
    ctaUrl: confirmUrl,
    footerNote: 'Sent by Jifuno to verify changes to your Parent & Guardian contact email.'
  });

  const text = [
    `Habari ${params.recipientName || 'Parent / Guardian'},`,
    '',
    `Please confirm changing your Jifuno Parent & Guardian email address${
      params.currentEmail ? ` from ${params.currentEmail}` : ''
    } to ${params.newEmail}:`,
    confirmUrl,
    '',
    `This link expires in ${expiresMinutes} minutes. If you did not request this change, ignore this email.`
  ].join('\n');

  return {
    subject: 'Confirm your Jifuno Email Address Change',
    html,
    text,
    templateType: 'email_change'
  };
}

/**
 * 6. Magic Link Sign-In Email
 */
export function buildMagicLinkEmail(params: MagicLinkEmailParams): RenderedEmailTemplate {
  const safeName = escapeHtml((params.recipientName || 'Parent / Guardian').trim());
  const safeEmail = params.email ? escapeHtml(params.email.trim()) : '';
  const expiresMinutes =
    typeof params.expiresInMinutes === 'number' && params.expiresInMinutes > 0
      ? params.expiresInMinutes
      : 15;
  const magicUrl = sanitizeEmailUrl(
    params.magicLinkUrl,
    '/login?mode=magic-link',
    PRODUCTION_SITE_URL
  );

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      Click the button below to sign in directly to your Jifuno Parent &amp; Guardian account${
        safeEmail ? ` (<strong>${safeEmail}</strong>)` : ''
      }.
    </p>
    <p style="margin: 0; font-size: 13px; color: #64748b;">
      This magic sign-in link expires in <strong>${expiresMinutes} minutes</strong> and can only be used once. If you did not request it, you can safely ignore this email.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Your secure one-click sign-in link for Jifuno.',
    badgeText: 'Magic Link Sign-In',
    heading: 'Sign In to Your Jifuno Account',
    bodyHtml,
    ctaLabel: 'Sign In to Jifuno',
    ctaUrl: magicUrl,
    footerNote: 'You received this email because a passwordless sign-in link was requested for your Jifuno account.'
  });

  const text = [
    `Habari ${params.recipientName || 'Parent / Guardian'},`,
    '',
    `Use this one-time link to sign in to your Jifuno account (valid for ${expiresMinutes} minutes):`,
    magicUrl,
    '',
    'If you did not request this link, you can safely ignore this email.'
  ].join('\n');

  return {
    subject: 'Sign in to Jifuno',
    html,
    text,
    templateType: 'magic_link'
  };
}

/**
 * 7. Learning Progress Summary Email (Parent-Directed, Opt-In Only, Privacy-Safe Subject)
 *
 * Child Privacy Rules:
 * - Never includes child's name, grade, or scores in the email subject line.
 * - Directed strictly to the parent/guardian.
 */
export function buildLearningProgressEmail(
  params: LearningProgressEmailParams
): RenderedEmailTemplate {
  const safeParentName = escapeHtml((params.parentName || 'Parent / Guardian').trim());
  const quests = Math.max(0, Math.floor(Number(params.completedQuests) || 0));
  const minutes = Math.max(0, Math.floor(Number(params.studyMinutes) || 0));
  const safeSubjectArea = escapeHtml((params.focusSubject || 'CBC Core Competencies').trim());
  const dashboardUrl = sanitizeEmailUrl(
    params.dashboardUrl,
    '/parent',
    PRODUCTION_SITE_URL
  );

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeParentName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      Here is your weekly Jifuno family learning summary:
    </p>
    <div style="margin: 18px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px; font-size: 14px; line-height: 22px; color: #14532D;">
      <div><strong>Completed Quests:</strong> ${quests}</div>
      <div><strong>Active Learning Time:</strong> ${minutes} mins</div>
      <div><strong>Focus Learning Area:</strong> ${safeSubjectArea}</div>
    </div>
    <p style="margin: 0; font-size: 12px; color: #64748b;">
      To protect child privacy, individual learner details are available only inside your authenticated Parent Dashboard.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: 'Your opt-in weekly Jifuno family learning summary is ready.',
    badgeText: 'Parent Progress Summary',
    heading: 'Weekly Family Learning Summary',
    bodyHtml,
    ctaLabel: 'View Progress in Parent Dashboard',
    ctaUrl: dashboardUrl,
    footerNote: 'You are receiving this parent-directed summary because you opted into weekly learning updates.'
  });

  const text = [
    `Habari ${params.parentName || 'Parent / Guardian'},`,
    '',
    'Here is your weekly Jifuno family learning summary:',
    `- Completed Quests: ${quests}`,
    `- Active Learning Time: ${minutes} mins`,
    `- Focus Learning Area: ${params.focusSubject || 'CBC Core Competencies'}`,
    '',
    `View full details in your Parent Dashboard: ${dashboardUrl}`
  ].join('\n');

  return {
    // Strictly generic subject line — never exposes child names or sensitive metrics
    subject: 'Jifuno Weekly Family Learning Summary',
    html,
    text,
    templateType: 'learning_progress'
  };
}

/**
 * 8. Account Security Notification Email (PIN Change & Lockout Alerts)
 */
export function buildSecurityNotificationEmail(
  params: SecurityNotificationEmailParams
): RenderedEmailTemplate {
  const safeName = escapeHtml((params.recipientName || 'Parent / Guardian').trim());
  const safeEventTitle = escapeHtml((params.eventTitle || 'Account Security Update').trim());
  const safeEventDescription = escapeHtml(
    (params.eventDescription || 'A security-sensitive setting was updated on your Jifuno account.').trim()
  );
  const safeLearnerName = params.learnerName ? escapeHtml(params.learnerName.trim()) : '';
  const timestamp = escapeHtml(params.occurredAt || new Date().toISOString());
  const actionUrl = sanitizeEmailUrl(params.actionUrl, '/login', PRODUCTION_SITE_URL);

  const bodyHtml = `
    <p style="margin: 0 0 14px 0;">Habari <strong>${safeName}</strong>,</p>
    <p style="margin: 0 0 14px 0;">
      This is an automated security notification regarding your Jifuno family account.
    </p>
    <div style="margin: 18px 0; padding: 16px; background-color: #FEF9C3; border-left: 4px solid #FACC15; border-radius: 12px;">
      <div style="font-size: 14px; font-weight: 800; color: #14532D; margin-bottom: 6px;">
        ${safeEventTitle}
      </div>
      <div style="font-size: 14px; color: #1e293b; margin-bottom: 8px;">
        ${safeEventDescription}
      </div>
      ${
        safeLearnerName
          ? `<div style="font-size: 12px; color: #14532D; font-weight: 700;">Learner Profile: ${safeLearnerName}</div>`
          : ''
      }
      <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
        Time (UTC): ${timestamp}
      </div>
    </div>
    <p style="margin: 0; font-size: 13px; color: #64748b;">
      If you made this change, no further action is needed. If you do not recognize this activity, please sign in to your Jifuno Parent Dashboard immediately to review your password and learner PINs.
    </p>
  `.trim();

  const html = renderJifunoEmailLayout({
    preheader: `Security notice for your Jifuno account: ${params.eventTitle || 'Account Security Update'}`,
    badgeText: 'Security Alert',
    heading: safeEventTitle,
    bodyHtml,
    ctaLabel: 'Review Account Security',
    ctaUrl: actionUrl,
    footerNote: 'Important security notification for your Jifuno Parent & Guardian account.'
  });

  const text = [
    `Habari ${params.recipientName || 'Parent / Guardian'},`,
    '',
    `Security Notification: ${params.eventTitle}`,
    params.eventDescription,
    params.learnerName ? `Learner Profile: ${params.learnerName}` : '',
    `Time (UTC): ${params.occurredAt || new Date().toISOString()}`,
    '',
    'If you did not authorize this activity, please review your Jifuno account settings immediately:',
    actionUrl
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Jifuno Security Alert: ${params.eventTitle}`,
    html,
    text,
    templateType: 'security_notification'
  };
}
