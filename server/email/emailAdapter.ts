/**
 * Jifuno Email Adapter & Delivery Status Engine
 *
 * Implements an explicit email-adapter interface separating payload construction
 * from verified delivery status. Never claims an email is sent or delivered
 * merely because a payload was assembled.
 *
 * Status lifecycle:
 * - NOT_CONFIGURED: No email provider credentials supplied (e.g. RESEND_API_KEY missing).
 * - DUPLICATE_SUPPRESSED: Email for this weekly window was already dispatched.
 * - QUEUED: Handed off to local spool or background queue.
 * - ACCEPTED: Accepted by upstream provider HTTP API (e.g. Resend HTTP 200).
 * - DELIVERED: Upstream webhook confirms final inbox delivery (requires provider webhook).
 * - FAILED: Provider rejected dispatch (e.g. 4xx/5xx from API).
 * - SKIPPED_REPORT_FAILED: Report generation failed so email was not attempted.
 */

export const DEFAULT_EMAIL_FROM = 'Jifuno <notifications@jifuno.com>';

export type EmailCategory =
  | 'administrative_report'
  | 'learner_summary'
  | 'transactional_recovery'
  | 'parent_verification'
  | 'password_reset'
  | 'welcome'
  | 'security_notification'
  | 'password_changed'
  | 'email_change'
  | 'magic_link'
  | 'learning_progress';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  idempotencyKey?: string;
  category?: EmailCategory;
}

export interface EmailDeliveryLogEntry {
  id: string;
  recipient: string;
  subject: string;
  category: EmailCategory;
  status: EmailDeliveryStatus;
  provider: string;
  messageId?: string;
  idempotencyKey?: string;
  error?: string;
  timestamp: string;
}

export type EmailDeliveryStatus =
  | 'NOT_CONFIGURED'
  | 'DUPLICATE_SUPPRESSED'
  | 'QUEUED'
  | 'ACCEPTED'
  | 'DELIVERED'
  | 'FAILED'
  | 'SKIPPED_REPORT_FAILED'
  | 'SKIPPED_OPT_IN_REQUIRED';

export interface EmailDispatchResult {
  configured: boolean;
  queued: boolean;
  accepted: boolean;
  delivered: boolean;
  status: EmailDeliveryStatus;
  provider: string;
  recipient: string;
  messageId?: string;
  idempotencyKey?: string;
  error?: string;
  timestamp: string;
}

export interface EmailAdapter {
  isConfigured(): boolean;
  send(message: EmailMessage): Promise<EmailDispatchResult>;
}

export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

export function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// In-memory idempotency cache for duplicate dispatch prevention on retries
const dispatchedIdempotencyKeys = new Map<string, EmailDispatchResult>();

export function clearIdempotencyCache(): void {
  dispatchedIdempotencyKeys.clear();
}

export function hasDispatchedKey(key: string): boolean {
  return dispatchedIdempotencyKeys.has(key);
}

export function recordDispatchedResult(key: string, result: EmailDispatchResult): void {
  dispatchedIdempotencyKeys.set(key, result);
}

// Bounded in-memory email delivery audit log (never stores API keys, tokens, or raw HTML bodies)
const MAX_DELIVERY_LOG_ENTRIES = 250;
const emailDeliveryLogs: EmailDeliveryLogEntry[] = [];

/**
 * Sanitizes log text to redact API keys, access tokens, and bearer credentials.
 */
export function sanitizeLogText(text?: string): string | undefined {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/(?:Bearer\s+)[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/(?:re_[A-Za-z0-9_]{10,})/gi, '[REDACTED_API_KEY]')
    .replace(/((?:[?&\s]|^)(?:access_token|refresh_token|token|code)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(password|secret)=[^&\s]+/gi, '$1=[REDACTED]');
}

export function recordEmailDeliveryLog(
  message: Pick<EmailMessage, 'to' | 'subject' | 'category' | 'idempotencyKey'>,
  result: EmailDispatchResult
): EmailDeliveryLogEntry {
  const entry: EmailDeliveryLogEntry = {
    id: `email-log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipient: message.to,
    subject: sanitizeLogText(message.subject) || message.subject,
    category: message.category || 'transactional_recovery',
    status: result.status,
    provider: result.provider,
    messageId: result.messageId,
    idempotencyKey: result.idempotencyKey || message.idempotencyKey,
    error: sanitizeLogText(result.error),
    timestamp: result.timestamp
  };
  emailDeliveryLogs.unshift(entry);
  if (emailDeliveryLogs.length > MAX_DELIVERY_LOG_ENTRIES) {
    emailDeliveryLogs.length = MAX_DELIVERY_LOG_ENTRIES;
  }
  return entry;
}

export function getEmailDeliveryLogs(): EmailDeliveryLogEntry[] {
  return [...emailDeliveryLogs];
}

export function clearEmailDeliveryLogs(): void {
  emailDeliveryLogs.length = 0;
}

/**
 * Null Email Adapter: Used when no provider API key is configured.
 * Strictly returns configured: false, accepted: false, delivered: false.
 */
export class NullEmailAdapter implements EmailAdapter {
  isConfigured(): boolean {
    return false;
  }

  async send(message: EmailMessage): Promise<EmailDispatchResult> {
    const timestamp = new Date().toISOString();
    const result: EmailDispatchResult = {
      configured: false,
      queued: false,
      accepted: false,
      delivered: false,
      status: 'NOT_CONFIGURED',
      provider: 'none',
      recipient: message.to,
      idempotencyKey: message.idempotencyKey,
      error: 'Email delivery skipped: RESEND_API_KEY environment variable is not configured.',
      timestamp
    };
    recordEmailDeliveryLog(message, result);
    return result;
  }
}

/**
 * Resend Email Adapter: Connects to Resend's free tier HTTP API.
 * Distinguishes upstream HTTP acceptance from inbox delivery.
 */
export class ResendEmailAdapter implements EmailAdapter {
  private apiKey: string;
  private fromAddress: string;

  constructor(apiKey: string, fromAddress?: string) {
    this.apiKey = apiKey.trim();
    this.fromAddress = fromAddress || process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.length > 5);
  }

  async send(message: EmailMessage): Promise<EmailDispatchResult> {
    const timestamp = new Date().toISOString();

    if (!isValidEmail(message.to)) {
      const invalidResult: EmailDispatchResult = {
        configured: true,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'FAILED',
        provider: 'resend',
        recipient: message.to,
        idempotencyKey: message.idempotencyKey,
        error: `Invalid recipient email address: "${message.to}"`,
        timestamp
      };
      recordEmailDeliveryLog(message, invalidResult);
      return invalidResult;
    }

    // Idempotency check: prevent duplicate dispatch on job retries
    if (message.idempotencyKey && hasDispatchedKey(message.idempotencyKey)) {
      const prev = dispatchedIdempotencyKeys.get(message.idempotencyKey)!;
      const dupResult: EmailDispatchResult = {
        ...prev,
        status: 'DUPLICATE_SUPPRESSED',
        error: `Duplicate dispatch suppressed: idempotencyKey "${message.idempotencyKey}" was already accepted`,
        timestamp
      };
      recordEmailDeliveryLog(message, dupResult);
      return dupResult;
    }

    try {
      const senderFrom = (message.from && message.from.trim()) || this.fromAddress;
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: senderFrom,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text
        })
      });

      const responseBody = await res.json().catch(() => ({}));

      if (!res.ok) {
        const failedResult: EmailDispatchResult = {
          configured: true,
          queued: false,
          accepted: false,
          delivered: false,
          status: 'FAILED',
          provider: 'resend',
          recipient: message.to,
          idempotencyKey: message.idempotencyKey,
          error: `Resend API Error ${res.status}: ${responseBody?.message || res.statusText}`,
          timestamp
        };
        recordEmailDeliveryLog(message, failedResult);
        return failedResult;
      }

      const result: EmailDispatchResult = {
        configured: true,
        queued: true,
        accepted: true,
        delivered: false, // Delivery requires inbound webhook confirmation
        status: 'ACCEPTED',
        provider: 'resend',
        recipient: message.to,
        messageId: responseBody?.id || `msg-${Date.now()}`,
        idempotencyKey: message.idempotencyKey,
        timestamp
      };

      if (message.idempotencyKey) {
        recordDispatchedResult(message.idempotencyKey, result);
      }

      recordEmailDeliveryLog(message, result);
      return result;
    } catch (err: any) {
      const errResult: EmailDispatchResult = {
        configured: true,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'FAILED',
        provider: 'resend',
        recipient: message.to,
        idempotencyKey: message.idempotencyKey,
        error: `Network failure contacting email provider: ${err?.message || err}`,
        timestamp
      };
      recordEmailDeliveryLog(message, errResult);
      return errResult;
    }
  }
}

// Global active adapter instance (allows mock injection in tests)
let activeAdapter: EmailAdapter | null = null;

export function setEmailAdapter(adapter: EmailAdapter | null): void {
  activeAdapter = adapter;
}

export function getEmailAdapter(): EmailAdapter {
  if (activeAdapter) {
    return activeAdapter;
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey && resendApiKey.trim()) {
    return new ResendEmailAdapter(resendApiKey);
  }

  return new NullEmailAdapter();
}
