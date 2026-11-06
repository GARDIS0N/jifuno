import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

/**
 * Jifuno Transactional Email Edge Function (`send-email`)
 *
 * Brand Identity:
 * - Forest Green (#14532D), Sunshine Yellow (#FACC15), Cream (#FFFDF2)
 * - Intended Default Sender: `Jifuno <notifications@jifuno.com>` (via Deno.env.get('EMAIL_FROM'))
 *
 * Security & Reliability Controls:
 * 1. Restricted CORS allowlist for intended origins; wildcard (*) is strictly disallowed.
 * 2. Reads RESEND_API_KEY and EMAIL_FROM strictly from Deno.env secrets.
 * 3. Authenticates requests via constant-time server secret (CRON_SECRET / INTERNAL_EMAIL_SECRET)
 *    OR verified Supabase user JWT (scoped to caller's own email unless admin).
 * 4. Supports all 7 Jifuno-branded email workflows + security_notification:
 *    - parent_verification
 *    - password_reset
 *    - welcome
 *    - password_changed
 *    - email_change
 *    - magic_link
 *    - learning_progress (strictly opt-in & consent-gated; generic subject line)
 *    - security_notification
 *    plus Supabase Auth Send Email Hook payloads (signup, recovery, magiclink, email_change).
 * 5. Sanitizes all dynamic strings (escapeHtml) and URLs (sanitizeEmailUrl), logs delivery
 *    outcomes to `public.email_delivery_logs`, and reports honest delivery status.
 */

const ALLOWED_ORIGINS = [
  'https://jifuno.com',
  'https://www.jifuno.com',
  'https://jifuno.ke',
  'https://www.jifuno.ke',
  'https://jifuno.co.ke',
  'https://www.jifuno.co.ke',
  'https://jifuno.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173'
];

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

type TemplateType =
  | 'parent_verification'
  | 'password_reset'
  | 'welcome'
  | 'password_changed'
  | 'email_change'
  | 'magic_link'
  | 'learning_progress'
  | 'security_notification';

function getCorsContext(req: Request): { allowed: boolean; headers: Record<string, string> } {
  const origin = req.headers.get('origin');
  const extraOrigin = Deno.env.get('ALLOWED_ORIGIN')?.trim();
  const allowlist = extraOrigin ? [...ALLOWED_ORIGINS, extraOrigin] : ALLOWED_ORIGINS;

  if (!origin) {
    return {
      allowed: true,
      headers: { Vary: 'Origin' }
    };
  }

  if (allowlist.includes(origin)) {
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-cron-secret, content-type',
        Vary: 'Origin'
      }
    };
  }

  return {
    allowed: false,
    headers: { Vary: 'Origin' }
  };
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length || aBytes.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const ALLOWED_EMAIL_DOMAINS = [
  'jifuno.com',
  'www.jifuno.com',
  'jifuno.ke',
  'www.jifuno.ke',
  'localhost',
  '127.0.0.1'
];

function sanitizeEmailUrl(rawUrl: string | undefined, fallbackPath = ''): string {
  const cleanPath = fallbackPath ? (fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`) : '';
  const fallback = `https://jifuno.com${cleanPath}`;
  if (!rawUrl || typeof rawUrl !== 'string') {
    return fallback;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    const hostname = parsed.hostname.toLowerCase();
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
      return fallback;
    }
    const isAllowed =
      ALLOWED_EMAIL_DOMAINS.includes(hostname) ||
      hostname.endsWith('.jifuno.com') ||
      hostname.endsWith('.jifuno.ke');

    if (!isAllowed) {
      return fallback;
    }
    const rawRest = `${parsed.search}${parsed.hash}`;
    if (/javascript:|data:|vbscript:/i.test(rawRest)) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function renderJifunoLayout(opts: {
  preheader: string;
  badgeText: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const safePreheader = escapeHtml(opts.preheader);
  const safeBadge = escapeHtml(opts.badgeText);
  const safeHeading = escapeHtml(opts.heading);
  const safeCtaLabel = opts.ctaLabel ? escapeHtml(opts.ctaLabel) : '';
  const safeCtaUrl = opts.ctaUrl ? escapeHtml(sanitizeEmailUrl(opts.ctaUrl)) : '';
  const safeFooterNote = escapeHtml(
    opts.footerNote ||
      'You are receiving this transactional email because of activity on your Jifuno Parent & Guardian account.'
  );

  const ctaSection =
    safeCtaLabel && safeCtaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 28px 0 20px 0; width: 100%;">
          <tr>
            <td align="center">
              <a href="${safeCtaUrl}" class="jifuno-cta-btn" style="display: inline-block; background-color: #14532D; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 14px; border-bottom: 3px solid #FACC15;">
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
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; font-size: 1px; line-height: 1px; color: #FFFDF2;">
    ${safePreheader}
  </div>
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #FFFDF2;">
    <tr>
      <td align="center" class="jifuno-wrapper" style="padding: 32px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" class="jifuno-card" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0;">
          <tr>
            <td style="background-color: #FACC15; height: 6px; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>
          <tr>
            <td class="jifuno-header" style="background-color: #14532D; padding: 28px 32px;">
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
                    <div style="margin-top: 6px; font-size: 24px; font-weight: 800; color: #ffffff;">
                      Jifuno <span style="color: #FACC15;">.</span>
                    </div>
                    <div style="font-size: 12px; color: #fef08a; margin-top: 2px;">
                      Learn. Play. Grow. — Kenyan CBC Learning (Grades 3–6)
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="jifuno-content" style="padding: 32px;">
              <h1 class="jifuno-heading" style="margin: 0 0 16px 0; font-size: 24px; line-height: 32px; font-weight: 800; color: #14532D;">
                ${safeHeading}
              </h1>
              <div style="font-size: 15px; line-height: 24px; color: #334155;">
                ${opts.bodyHtml}
              </div>
              ${ctaSection}
            </td>
          </tr>
          <tr>
            <td style="background-color: #FFFDF2; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">${safeFooterNote}</p>
              <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                &copy; ${new Date().getFullYear()} Jifuno &bull; <a href="https://jifuno.com" style="color: #14532D;">jifuno.com</a> &bull; <a href="mailto:notifications@jifuno.com" style="color: #14532D;">notifications@jifuno.com</a>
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

function renderTemplate(
  template: TemplateType,
  params: Record<string, any>
): { subject: string; html: string; text: string } {
  switch (template) {
    case 'parent_verification': {
      const parentName = String(params.parentName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(parentName);
      const verifyUrl = sanitizeEmailUrl(params.verificationUrl, '/login?verify=parent');
      const code = params.verificationCode ? escapeHtml(String(params.verificationCode).trim()) : '';
      const expires = Number(params.expiresInMinutes) > 0 ? Number(params.expiresInMinutes) : 60;
      const codeHtml = code
        ? `<div style="margin: 20px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px; text-align: center;">
            <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #14532D;">Verification Code</div>
            <div style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #14532D; font-family: monospace;">${code}</div>
          </div>`
        : '';

      return {
        subject: 'Verify your Jifuno Parent & Guardian Account',
        html: renderJifunoLayout({
          preheader: 'Verify your Jifuno Parent & Guardian email address to activate your family account.',
          badgeText: 'Parent Verification',
          heading: 'Verify Your Parent Account',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>Thank you for creating your Jifuno Parent &amp; Guardian account! Please verify your email address to secure your family account and manage your children's CBC learning profiles.</p>${codeHtml}<p style="font-size: 13px; color: #64748b;">This verification link expires in <strong>${expires} minutes</strong>.</p>`,
          ctaLabel: 'Verify Email Address',
          ctaUrl: verifyUrl
        }),
        text: `Habari ${parentName},\n\nPlease verify your Jifuno Parent & Guardian email address:\n${verifyUrl}\n${code ? `\nVerification Code: ${params.verificationCode}\n` : ''}\nThis link expires in ${expires} minutes.`
      };
    }

    case 'password_reset': {
      const recipientName = String(params.recipientName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(recipientName);
      const resetUrl = sanitizeEmailUrl(params.resetUrl, '/login?mode=reset-password');
      const expires = Number(params.expiresInMinutes) > 0 ? Number(params.expiresInMinutes) : 30;

      return {
        subject: 'Reset your Jifuno Password',
        html: renderJifunoLayout({
          preheader: 'Reset your Jifuno Parent & Guardian password securely.',
          badgeText: 'Account Recovery',
          heading: 'Reset Your Jifuno Password',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>We received a request to reset the password for your Jifuno Parent &amp; Guardian account. Click the button below to choose a new password.</p><div style="margin: 18px 0; padding: 14px 16px; background-color: #FFFDF2; border-left: 4px solid #14532D; border-radius: 10px; font-size: 13px; color: #14532D;">This link is valid for <strong>${expires} minutes</strong>.</div>`,
          ctaLabel: 'Reset Password',
          ctaUrl: resetUrl
        }),
        text: `Habari ${recipientName},\n\nReset your Jifuno password using this link (valid for ${expires} minutes):\n${resetUrl}\n\nIf you did not request a password reset, you can safely ignore this email.`
      };
    }

    case 'welcome': {
      const parentName = String(params.parentName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(parentName);
      const dashboardUrl = sanitizeEmailUrl(params.dashboardUrl, '/parent');
      const learners: string[] = Array.isArray(params.learnerNames)
        ? params.learnerNames.map((n: unknown) => String(n).trim()).filter(Boolean)
        : [];
      const learnersHtml =
        learners.length > 0
          ? `<div style="margin: 18px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px;">
              <div style="font-size: 13px; font-weight: 800; color: #14532D;">Learner Profiles Ready</div>
              <ul style="margin: 6px 0 0 0; padding-left: 20px; color: #14532D;">
                ${learners.map(l => `<li>${escapeHtml(l)}</li>`).join('')}
              </ul>
            </div>`
          : '';

      return {
        subject: 'Welcome to Jifuno! Learn. Play. Grow.',
        html: renderJifunoLayout({
          preheader: 'Karibu Jifuno! Your Parent & Guardian family learning account is ready.',
          badgeText: 'Karibu Jifuno',
          heading: 'Welcome to Jifuno! Learn. Play. Grow.',
          bodyHtml: `<p>Karibu Jifuno, <strong>${safeName}</strong>!</p><p>Welcome to Kenya's interactive CBC learning adventure for Grades 3 to 6. With one Parent &amp; Guardian account, you can manage multiple learner profiles under a single family login.</p>${learnersHtml}`,
          ctaLabel: 'Open Family Dashboard',
          ctaUrl: dashboardUrl
        }),
        text: `Karibu Jifuno, ${parentName}!\n\nWelcome to Kenya's interactive CBC learning adventure for Grades 3 to 6.\nOpen your Family Dashboard: ${dashboardUrl}`
      };
    }

    case 'password_changed': {
      const recipientName = String(params.recipientName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(recipientName);
      const occurredAt = escapeHtml(String(params.occurredAt || new Date().toISOString()));
      const actionUrl = sanitizeEmailUrl(params.actionUrl, '/login?mode=reset-password');

      return {
        subject: 'Your Jifuno Password Was Changed',
        html: renderJifunoLayout({
          preheader: 'Security confirmation: Your Jifuno Parent & Guardian password was updated.',
          badgeText: 'Security Confirmation',
          heading: 'Your Password Was Changed',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>This email confirms that the password for your Jifuno Parent &amp; Guardian account was changed on <strong>${occurredAt}</strong>.</p><div style="margin: 18px 0; padding: 14px 16px; background-color: #FEF9C3; border-left: 4px solid #FACC15; border-radius: 10px; font-size: 13px; color: #14532D;">If you did not authorize this password change, please reset your password immediately.</div>`,
          ctaLabel: 'Review Account Security',
          ctaUrl: actionUrl
        }),
        text: `Habari ${recipientName},\n\nThe password for your Jifuno Parent & Guardian account was changed on ${params.occurredAt || new Date().toISOString()}.\nIf you did not authorize this change, reset your password immediately: ${actionUrl}`
      };
    }

    case 'email_change': {
      const recipientName = String(params.recipientName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(recipientName);
      const newEmail = escapeHtml(String(params.newEmail || '').trim());
      const confirmUrl = sanitizeEmailUrl(params.confirmationUrl, '/login?mode=email-change');

      return {
        subject: 'Confirm your Jifuno Email Address Change',
        html: renderJifunoLayout({
          preheader: 'Confirm your new email address for your Jifuno Parent & Guardian account.',
          badgeText: 'Email Update',
          heading: 'Confirm Email Address Change',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>Please confirm updating your Jifuno Parent &amp; Guardian email address to <strong>${newEmail}</strong>.</p>`,
          ctaLabel: 'Confirm New Email Address',
          ctaUrl: confirmUrl
        }),
        text: `Habari ${recipientName},\n\nPlease confirm changing your Jifuno email address to ${params.newEmail || ''}:\n${confirmUrl}`
      };
    }

    case 'magic_link': {
      const recipientName = String(params.recipientName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(recipientName);
      const magicUrl = sanitizeEmailUrl(params.magicLinkUrl, '/login?mode=magic-link');

      return {
        subject: 'Sign in to Jifuno',
        html: renderJifunoLayout({
          preheader: 'Your secure one-click sign-in link for Jifuno.',
          badgeText: 'Magic Link Sign-In',
          heading: 'Sign In to Your Jifuno Account',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>Click the button below to sign in directly to your Jifuno Parent &amp; Guardian account.</p>`,
          ctaLabel: 'Sign In to Jifuno',
          ctaUrl: magicUrl
        }),
        text: `Habari ${recipientName},\n\nUse this one-time link to sign in to your Jifuno account:\n${magicUrl}`
      };
    }

    case 'learning_progress': {
      const parentName = String(params.parentName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(parentName);
      const quests = Math.max(0, Math.floor(Number(params.completedQuests) || 0));
      const minutes = Math.max(0, Math.floor(Number(params.studyMinutes) || 0));
      const focusSubject = escapeHtml(String(params.focusSubject || 'CBC Core Competencies').trim());
      const dashboardUrl = sanitizeEmailUrl(params.dashboardUrl, '/parent');

      return {
        // Generic subject line — never exposes child names or sensitive metrics
        subject: 'Jifuno Weekly Family Learning Summary',
        html: renderJifunoLayout({
          preheader: 'Your opt-in weekly Jifuno family learning summary is ready.',
          badgeText: 'Parent Progress Summary',
          heading: 'Weekly Family Learning Summary',
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>Here is your weekly Jifuno family learning summary:</p><div style="margin: 18px 0; padding: 16px; background-color: #FFFDF2; border: 1px solid #FACC15; border-radius: 14px; font-size: 14px; color: #14532D;"><div><strong>Completed Quests:</strong> ${quests}</div><div><strong>Active Learning Time:</strong> ${minutes} mins</div><div><strong>Focus Learning Area:</strong> ${focusSubject}</div></div>`,
          ctaLabel: 'View Progress in Parent Dashboard',
          ctaUrl: dashboardUrl
        }),
        text: `Habari ${parentName},\n\nWeekly Family Learning Summary:\n- Completed Quests: ${quests}\n- Active Learning Time: ${minutes} mins\n- Focus Area: ${params.focusSubject || 'CBC Core Competencies'}\n\nOpen Parent Dashboard: ${dashboardUrl}`
      };
    }

    case 'security_notification': {
      const recipientName = String(params.recipientName || 'Parent / Guardian').trim();
      const safeName = escapeHtml(recipientName);
      const eventTitle = String(params.eventTitle || 'Account Security Update').trim();
      const safeTitle = escapeHtml(eventTitle);
      const eventDesc = String(
        params.eventDescription || 'A security-sensitive setting was updated on your Jifuno account.'
      ).trim();
      const safeDesc = escapeHtml(eventDesc);
      const learnerName = params.learnerName ? escapeHtml(String(params.learnerName).trim()) : '';
      const occurredAt = escapeHtml(String(params.occurredAt || new Date().toISOString()));
      const actionUrl = sanitizeEmailUrl(params.actionUrl, '/login');

      return {
        subject: `Jifuno Security Alert: ${eventTitle}`,
        html: renderJifunoLayout({
          preheader: `Security notice for your Jifuno account: ${eventTitle}`,
          badgeText: 'Security Alert',
          heading: safeTitle,
          bodyHtml: `<p>Habari <strong>${safeName}</strong>,</p><p>This is an automated security notification regarding your Jifuno family account.</p><div style="margin: 18px 0; padding: 16px; background-color: #FEF9C3; border-left: 4px solid #FACC15; border-radius: 12px;"><div style="font-weight: 800; color: #14532D;">${safeTitle}</div><div style="margin-top: 6px; color: #1e293b;">${safeDesc}</div>${learnerName ? `<div style="margin-top: 6px; font-size: 12px; color: #14532D; font-weight: 700;">Learner Profile: ${learnerName}</div>` : ''}<div style="margin-top: 4px; font-size: 12px; color: #64748b;">Time (UTC): ${occurredAt}</div></div>`,
          ctaLabel: 'Review Account Security',
          ctaUrl: actionUrl
        }),
        text: `Habari ${recipientName},\n\nSecurity Notification: ${eventTitle}\n${eventDesc}\nTime (UTC): ${occurredAt}\nReview your account: ${actionUrl}`
      };
    }
  }
}

serve(async (req: Request) => {
  const cors = getCorsContext(req);

  if (!cors.allowed) {
    return new Response(
      JSON.stringify({ success: false, error: 'Forbidden: Origin not permitted' }),
      { status: 403, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
    );
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
    const cronSecret = (
      Deno.env.get('CRON_SECRET') ||
      Deno.env.get('INTERNAL_EMAIL_SECRET') ||
      Deno.env.get('SCHEDULED_JOB_SECRET') ||
      ''
    ).trim();

    const authHeader = (req.headers.get('authorization') || '').trim();
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';
    const xCronSecret = (req.headers.get('x-cron-secret') || '').trim();

    const isInternalSecretValid =
      (cronSecret.length > 0 &&
        ((bearerToken.length > 0 && timingSafeEqualStr(bearerToken, cronSecret)) ||
          (xCronSecret.length > 0 && timingSafeEqualStr(xCronSecret, cronSecret)))) ||
      (serviceRoleKey.length > 0 &&
        bearerToken.length > 0 &&
        timingSafeEqualStr(bearerToken, serviceRoleKey));

    let callerEmail: string | null = null;
    let isCallerAdmin = false;

    const supabaseAdmin =
      supabaseUrl && serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false, autoRefreshToken: false }
          })
        : null;

    if (!isInternalSecretValid) {
      if (!bearerToken || !supabaseAdmin) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Unauthorized: Valid bearer token or internal service secret required'
          }),
          { status: 401, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
        );
      }

      const { data: userData, error: authErr } = await supabaseAdmin.auth.getUser(bearerToken);
      if (authErr || !userData?.user) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Unauthorized: Invalid or expired authentication token'
          }),
          { status: 401, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
        );
      }

      callerEmail = (userData.user.email || '').trim().toLowerCase();
      const roleMeta = String(
        userData.user.app_metadata?.role || userData.user.user_metadata?.role || ''
      )
        .trim()
        .toLowerCase();
      isCallerAdmin = roleMeta === 'admin' || roleMeta === 'super_admin';
    }

    const body = await req.json().catch(() => ({}));

    // Support both direct transactional payload AND Supabase Auth Send Email Hook format
    let recipient = String(body.to || body.user?.email || '').trim();
    let template: TemplateType = body.template || 'parent_verification';
    let templateParams: Record<string, any> = body.params || {};
    const idempotencyKey = body.idempotencyKey
      ? String(body.idempotencyKey).trim()
      : undefined;

    if (body.user && body.email_data) {
      const actionType = String(body.email_data.email_action_type || 'signup').toLowerCase();
      const userName =
        body.user.user_metadata?.full_name ||
        body.user.user_metadata?.name ||
        'Parent / Guardian';
      const redirectUrl = body.email_data.redirect_to || 'https://jifuno.com/login';
      const tokenOtp = body.email_data.token || '';

      if (actionType === 'recovery') {
        template = 'password_reset';
        templateParams = {
          recipientName: userName,
          resetUrl: redirectUrl
        };
      } else if (actionType === 'email_change' || actionType === 'email_change_new') {
        template = 'email_change';
        templateParams = {
          recipientName: userName,
          newEmail: body.user.new_email || recipient,
          confirmationUrl: redirectUrl
        };
      } else if (actionType === 'magiclink') {
        template = 'magic_link';
        templateParams = {
          recipientName: userName,
          magicLinkUrl: redirectUrl
        };
      } else {
        template = 'parent_verification';
        templateParams = {
          parentName: userName,
          verificationUrl: redirectUrl,
          verificationCode: tokenOtp
        };
      }
    }

    if (!EMAIL_REGEX.test(recipient)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'A valid recipient email address is required'
        }),
        { status: 400, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
      );
    }

    const allowedTemplates: TemplateType[] = [
      'parent_verification',
      'password_reset',
      'welcome',
      'password_changed',
      'email_change',
      'magic_link',
      'learning_progress',
      'security_notification'
    ];
    if (!allowedTemplates.includes(template)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Unsupported email template "${template}". Must be one of: ${allowedTemplates.join(', ')}`
        }),
        { status: 400, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
      );
    }

    // Prevent authenticated non-admin users from sending emails to arbitrary third-party addresses
    if (!isInternalSecretValid && !isCallerAdmin) {
      if (!callerEmail || callerEmail !== recipient.toLowerCase()) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Forbidden: Authenticated users may only request transactional emails for their own account email address'
          }),
          { status: 403, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Phase 4 Child Privacy & Opt-In Gate for Learning Progress Emails
    if (template === 'learning_progress') {
      const progressEnabled =
        (Deno.env.get('LEARNING_PROGRESS_EMAILS_ENABLED') || '').toLowerCase() === 'true';
      if (
        !progressEnabled ||
        templateParams.parentOptIn !== true ||
        templateParams.consentVerified !== true ||
        templateParams.dataAvailable !== true
      ) {
        return new Response(
          JSON.stringify({
            success: false,
            emailStatus: 'SKIPPED_OPT_IN_REQUIRED',
            error:
              'Learning progress email skipped: requires LEARNING_PROGRESS_EMAILS_ENABLED=true, parentOptIn=true, consentVerified=true, and dataAvailable=true.'
          }),
          { status: 403, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
        );
      }
    }

    const rendered = renderTemplate(template, templateParams);
    const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
    const emailFrom = (
      Deno.env.get('EMAIL_FROM') || 'Jifuno <notifications@jifuno.com>'
    ).trim();
    const timestamp = new Date().toISOString();

    if (!resendApiKey) {
      const notConfiguredStatus = {
        configured: false,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'NOT_CONFIGURED',
        provider: 'none',
        recipient,
        idempotencyKey,
        error: 'Email not sent: RESEND_API_KEY environment secret is not configured',
        timestamp
      };

      if (supabaseAdmin) {
        try {
          await supabaseAdmin.from('email_delivery_logs').insert({
            recipient_email: recipient,
            template_type: template,
            subject: rendered.subject,
            status: 'NOT_CONFIGURED',
            provider: 'none',
            idempotency_key: idempotencyKey || null,
            error_message: notConfiguredStatus.error,
            dispatched_at: timestamp
          });
        } catch {
          // Non-critical log insert
        }
      }

      return new Response(
        JSON.stringify({
          success: false,
          email: notConfiguredStatus,
          emailStatus: 'NOT_CONFIGURED'
        }),
        { status: 503, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
      );
    }

    const resendHeaders: Record<string, string> = {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json'
    };
    if (idempotencyKey) {
      resendHeaders['Idempotency-Key'] = idempotencyKey;
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: resendHeaders,
      body: JSON.stringify({
        from: emailFrom,
        to: [recipient],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text
      })
    });

    const resBody = await resendRes.json().catch(() => ({}));

    if (!resendRes.ok || !resBody?.id) {
      const errorMsg = `Resend API Error ${resendRes.status}: ${
        resBody?.message || resendRes.statusText || 'Missing message ID'
      }`;
      const failedStatus = {
        configured: true,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'FAILED',
        provider: 'resend',
        recipient,
        idempotencyKey,
        error: errorMsg,
        timestamp
      };

      if (supabaseAdmin) {
        try {
          await supabaseAdmin.from('email_delivery_logs').insert({
            recipient_email: recipient,
            template_type: template,
            subject: rendered.subject,
            status: 'FAILED',
            provider: 'resend',
            idempotency_key: idempotencyKey || null,
            error_message: errorMsg,
            dispatched_at: timestamp
          });
        } catch {
          // Non-critical log insert
        }
      }

      return new Response(
        JSON.stringify({
          success: false,
          email: failedStatus,
          emailStatus: 'FAILED',
          error: errorMsg
        }),
        { status: 502, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
      );
    }

    const acceptedStatus = {
      configured: true,
      queued: true,
      accepted: true,
      delivered: false,
      status: 'ACCEPTED',
      provider: 'resend',
      recipient,
      messageId: String(resBody.id),
      idempotencyKey,
      timestamp
    };

    if (supabaseAdmin) {
      try {
        await supabaseAdmin.from('email_delivery_logs').insert({
          recipient_email: recipient,
          template_type: template,
          subject: rendered.subject,
          status: 'ACCEPTED',
          provider: 'resend',
          provider_message_id: String(resBody.id),
          idempotency_key: idempotencyKey || null,
          dispatched_at: timestamp
        });
      } catch {
        // Non-critical log insert
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        email: acceptedStatus,
        emailStatus: 'ACCEPTED',
        messageId: String(resBody.id)
      }),
      { status: 200, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: `Transactional email error: ${err?.message || 'Unexpected error'}`
      }),
      { status: 500, headers: { ...cors.headers, 'Content-Type': 'application/json' } }
    );
  }
});
