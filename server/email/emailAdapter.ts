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

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  idempotencyKey?: string;
  category?: 'administrative_report' | 'learner_summary' | 'transactional_recovery';
}

export type EmailDeliveryStatus =
  | 'NOT_CONFIGURED'
  | 'DUPLICATE_SUPPRESSED'
  | 'QUEUED'
  | 'ACCEPTED'
  | 'DELIVERED'
  | 'FAILED'
  | 'SKIPPED_REPORT_FAILED';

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
    return {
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
    this.fromAddress = fromAddress || process.env.EMAIL_FROM || 'Jifuno Platform <alerts@jifuno.ke>';
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.length > 5);
  }

  async send(message: EmailMessage): Promise<EmailDispatchResult> {
    const timestamp = new Date().toISOString();

    if (!isValidEmail(message.to)) {
      return {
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
    }

    // Idempotency check: prevent duplicate dispatch on job retries
    if (message.idempotencyKey && hasDispatchedKey(message.idempotencyKey)) {
      const prev = dispatchedIdempotencyKeys.get(message.idempotencyKey)!;
      return {
        ...prev,
        status: 'DUPLICATE_SUPPRESSED',
        error: `Duplicate dispatch suppressed: idempotencyKey "${message.idempotencyKey}" was already accepted`,
        timestamp
      };
    }

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text
        })
      });

      const responseBody = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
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

      return result;
    } catch (err: any) {
      return {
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
