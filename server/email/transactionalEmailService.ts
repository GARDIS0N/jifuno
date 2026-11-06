import {
  DEFAULT_EMAIL_FROM,
  EmailDispatchResult,
  getEmailAdapter,
  isValidEmail,
  recordEmailDeliveryLog,
  sanitizeLogText
} from './emailAdapter.js';
import {
  buildEmailChangeEmail,
  buildLearningProgressEmail,
  buildMagicLinkEmail,
  buildParentVerificationEmail,
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildSecurityNotificationEmail,
  buildWelcomeEmail,
  EmailChangeConfirmationParams,
  LearningProgressEmailParams,
  MagicLinkEmailParams,
  ParentVerificationEmailParams,
  PasswordChangedEmailParams,
  PasswordResetEmailParams,
  RenderedEmailTemplate,
  SecurityNotificationEmailParams,
  TransactionalEmailTemplateType,
  WelcomeEmailParams
} from './emailTemplates.js';
import { isSupabaseConfigured, supabase } from '../../src/services/supabaseClient.js';

export interface SendParentVerificationInput extends ParentVerificationEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendPasswordResetInput extends PasswordResetEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendWelcomeEmailInput extends WelcomeEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendSecurityNotificationInput extends SecurityNotificationEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendPasswordChangedInput extends PasswordChangedEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendEmailChangeInput extends EmailChangeConfirmationParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendMagicLinkInput extends MagicLinkEmailParams {
  to: string;
  idempotencyKey?: string;
}

export interface SendLearningProgressInput extends LearningProgressEmailParams {
  to: string;
  parentOptIn: boolean;
  consentVerified: boolean;
  dataAvailable: boolean;
  idempotencyKey?: string;
}

/**
 * Persists a sanitized email delivery log entry to Supabase `email_delivery_logs`
 * when Supabase is configured. Never logs secrets, tokens, or raw HTML bodies.
 */
async function persistDeliveryLogToSupabase(
  templateType: TransactionalEmailTemplateType,
  subject: string,
  result: EmailDispatchResult
): Promise<void> {
  if (!isSupabaseConfigured()) {
    return;
  }

  try {
    await supabase.from('email_delivery_logs').insert({
      recipient_email: result.recipient,
      template_type: templateType,
      subject: sanitizeLogText(subject) || subject,
      status: result.status,
      provider: result.provider,
      provider_message_id: result.messageId || null,
      idempotency_key: result.idempotencyKey || null,
      error_message: sanitizeLogText(result.error) || null,
      dispatched_at: result.timestamp
    });
  } catch {
    // Non-blocking audit persistence
  }
}

/**
 * Optionally invokes the `send-email` Supabase Edge Function when
 * `USE_SUPABASE_EMAIL_EDGE_FUNCTION=true` and `SUPABASE_URL` is configured,
 * falling back cleanly to the local ResendEmailAdapter / NullEmailAdapter.
 */
async function dispatchRenderedTemplate(
  to: string,
  rendered: RenderedEmailTemplate,
  idempotencyKey?: string,
  templateParams?: Record<string, unknown>
): Promise<EmailDispatchResult> {
  const cleanRecipient = (to || '').trim();

  if (!isValidEmail(cleanRecipient)) {
    const timestamp = new Date().toISOString();
    const invalidRes: EmailDispatchResult = {
      configured: getEmailAdapter().isConfigured(),
      queued: false,
      accepted: false,
      delivered: false,
      status: 'FAILED',
      provider: getEmailAdapter().isConfigured() ? 'resend' : 'none',
      recipient: cleanRecipient,
      idempotencyKey,
      error: `Invalid recipient email address: "${cleanRecipient}"`,
      timestamp
    };
    recordEmailDeliveryLog(
      {
        to: cleanRecipient,
        subject: rendered.subject,
        category: rendered.templateType,
        idempotencyKey
      },
      invalidRes
    );
    return invalidRes;
  }

  const useEdgeFunction =
    String(process.env.USE_SUPABASE_EMAIL_EDGE_FUNCTION || '').toLowerCase() === 'true';
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const edgeSecret = (
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();

  if (useEdgeFunction && supabaseUrl && edgeSecret) {
    try {
      const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/send-email`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${edgeSecret}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to: cleanRecipient,
          template: rendered.templateType,
          params: templateParams || {},
          idempotencyKey
        })
      });

      const body = await res.json().catch(() => ({}));
      if (body?.email && typeof body.email.status === 'string') {
        const edgeResult: EmailDispatchResult = {
          configured: Boolean(body.email.configured),
          queued: Boolean(body.email.queued),
          accepted: Boolean(body.email.accepted),
          delivered: Boolean(body.email.delivered),
          status: body.email.status,
          provider: body.email.provider || 'resend-edge',
          recipient: cleanRecipient,
          messageId: body.email.messageId,
          idempotencyKey: body.email.idempotencyKey || idempotencyKey,
          error: body.email.error,
          timestamp: body.email.timestamp || new Date().toISOString()
        };
        recordEmailDeliveryLog(
          {
            to: cleanRecipient,
            subject: rendered.subject,
            category: rendered.templateType,
            idempotencyKey
          },
          edgeResult
        );
        return edgeResult;
      }
    } catch {
      // Fall back to direct server-side adapter below
    }
  }

  const adapter = getEmailAdapter();
  const fromAddress = (process.env.EMAIL_FROM || '').trim() || DEFAULT_EMAIL_FROM;
  const result = await adapter.send({
    to: cleanRecipient,
    from: fromAddress,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    idempotencyKey,
    category: rendered.templateType
  });

  await persistDeliveryLogToSupabase(rendered.templateType, rendered.subject, result);
  return result;
}

/**
 * 1. Send Parent Registration Verification Email
 */
export async function sendParentVerificationEmail(
  input: SendParentVerificationInput
): Promise<EmailDispatchResult> {
  const rendered = buildParentVerificationEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `parent-verify-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 13)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    parentName: input.parentName,
    verificationUrl: input.verificationUrl,
    verificationCode: input.verificationCode,
    expiresInMinutes: input.expiresInMinutes
  });
}

/**
 * 2. Send Password Reset Email
 */
export async function sendPasswordResetEmail(
  input: SendPasswordResetInput
): Promise<EmailDispatchResult> {
  const rendered = buildPasswordResetEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `recover-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 13)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    recipientName: input.recipientName,
    resetUrl: input.resetUrl,
    expiresInMinutes: input.expiresInMinutes
  });
}

/**
 * 3. Send Welcome Parent Email
 */
export async function sendWelcomeEmail(
  input: SendWelcomeEmailInput
): Promise<EmailDispatchResult> {
  const rendered = buildWelcomeEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `welcome-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    parentName: input.parentName,
    learnerNames: input.learnerNames,
    dashboardUrl: input.dashboardUrl
  });
}

/**
 * 4. Send Password Changed Confirmation Email
 */
export async function sendPasswordChangedEmail(
  input: SendPasswordChangedInput
): Promise<EmailDispatchResult> {
  const rendered = buildPasswordChangedEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `password-changed-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 16)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    recipientName: input.recipientName,
    occurredAt: input.occurredAt,
    actionUrl: input.actionUrl
  });
}

/**
 * 5. Send Email Address Change Confirmation Email
 */
export async function sendEmailChangeConfirmationEmail(
  input: SendEmailChangeInput
): Promise<EmailDispatchResult> {
  const rendered = buildEmailChangeEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `email-change-${input.to.trim().toLowerCase()}-${input.newEmail.trim().toLowerCase()}-${new Date()
      .toISOString()
      .slice(0, 13)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    recipientName: input.recipientName,
    currentEmail: input.currentEmail,
    newEmail: input.newEmail,
    confirmationUrl: input.confirmationUrl,
    expiresInMinutes: input.expiresInMinutes
  });
}

/**
 * 6. Send Magic Link Sign-In Email
 */
export async function sendMagicLinkEmail(
  input: SendMagicLinkInput
): Promise<EmailDispatchResult> {
  const rendered = buildMagicLinkEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `magic-link-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 16)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    recipientName: input.recipientName,
    email: input.email || input.to,
    magicLinkUrl: input.magicLinkUrl,
    expiresInMinutes: input.expiresInMinutes
  });
}

/**
 * 7. Send Learning Progress Email (Strictly Parent-Directed & Opt-In Gated)
 *
 * Phase 4 Child Privacy & Delivery Controls:
 * Do NOT send learning progress emails unless:
 * 1. LEARNING_PROGRESS_EMAILS_ENABLED === 'true'
 * 2. parentOptIn === true
 * 3. consentVerified === true
 * 4. dataAvailable === true
 */
export async function sendLearningProgressEmail(
  input: SendLearningProgressInput
): Promise<EmailDispatchResult> {
  const rendered = buildLearningProgressEmail(input);
  const featureEnabled =
    String(process.env.LEARNING_PROGRESS_EMAILS_ENABLED || '').toLowerCase() === 'true';

  if (!featureEnabled || !input.parentOptIn || !input.consentVerified || !input.dataAvailable) {
    const timestamp = new Date().toISOString();
    const reasons: string[] = [];
    if (!featureEnabled) reasons.push('LEARNING_PROGRESS_EMAILS_ENABLED is not enabled');
    if (!input.parentOptIn) reasons.push('parentOptIn is false');
    if (!input.consentVerified) reasons.push('parental consent is not verified');
    if (!input.dataAvailable) reasons.push('learning progress data is not verified/available');

    const skippedRes: EmailDispatchResult = {
      configured: getEmailAdapter().isConfigured(),
      queued: false,
      accepted: false,
      delivered: false,
      status: 'SKIPPED_OPT_IN_REQUIRED',
      provider: getEmailAdapter().isConfigured() ? 'resend' : 'none',
      recipient: (input.to || '').trim(),
      idempotencyKey: input.idempotencyKey,
      error: `Learning progress email skipped: ${reasons.join('; ')}.`,
      timestamp
    };
    recordEmailDeliveryLog(
      {
        to: (input.to || '').trim(),
        subject: rendered.subject,
        category: 'learning_progress',
        idempotencyKey: input.idempotencyKey
      },
      skippedRes
    );
    return skippedRes;
  }

  const defaultKey =
    input.idempotencyKey ||
    `learning-progress-${input.to.trim().toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    parentName: input.parentName,
    completedQuests: input.completedQuests,
    studyMinutes: input.studyMinutes,
    focusSubject: input.focusSubject,
    dashboardUrl: input.dashboardUrl
  });
}

/**
 * 8. Send Account Security Notification Email
 */
export async function sendSecurityNotificationEmail(
  input: SendSecurityNotificationInput
): Promise<EmailDispatchResult> {
  const rendered = buildSecurityNotificationEmail(input);
  const defaultKey =
    input.idempotencyKey ||
    `security-${input.to.trim().toLowerCase()}-${input.eventTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 16)}`;
  return dispatchRenderedTemplate(input.to, rendered, defaultKey, {
    recipientName: input.recipientName,
    eventTitle: input.eventTitle,
    eventDescription: input.eventDescription,
    occurredAt: input.occurredAt,
    learnerName: input.learnerName,
    actionUrl: input.actionUrl
  });
}
