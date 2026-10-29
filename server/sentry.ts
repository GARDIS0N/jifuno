/**
 * Jifuno Backend Sentry Logging & Error Monitoring Service
 * 
 * Configured following Sentry SDK v11 best practices for Node.js / Express:
 * - Structured logging with info, warn, error, and breadcrumb helpers
 * - Automated sanitization of authorization headers, tokens, cookies, and learner/parent PII
 * - Safe dormancy when SENTRY_DSN is not configured (offline / local dev tolerance)
 * - Express error handler integration
 */

import * as Sentry from '@sentry/node';
import type { Express } from 'express';

const SENSITIVE_KEY_PATTERN = /password|pin|phone|secret|token|auth|cookie|national_id|id_number|birth/i;
const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-cron-secret', 'x-telegram-bot-api-secret-token'];

let isBackendSentryInitialized = false;

export function getBackendSentryDsn(): string {
  const raw = process.env.SENTRY_DSN || '';
  return typeof raw === 'string' ? raw.trim().replace(/^['"]|['"]$/g, '') : '';
}

export function isBackendSentryConfigured(): boolean {
  const dsn = getBackendSentryDsn();
  return Boolean(
    dsn &&
    dsn.startsWith('https://') &&
    dsn.includes('@') &&
    !dsn.includes('your-sentry-dsn') &&
    !dsn.includes('examplePublicKey')
  );
}

/**
 * Recursively sanitizes objects to scrub sensitive credentials, headers, and PII.
 */
export function sanitizeServerData(data: any, depth = 0): any {
  if (depth > 5 || data === null || data === undefined) return data;
  if (typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map(item => sanitizeServerData(item, depth + 1));
  }

  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEY_PATTERN.test(key) || SENSITIVE_HEADERS.includes(key.toLowerCase())) {
      clean[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      clean[key] = sanitizeServerData(value, depth + 1);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Initializes Sentry for the Express / Node backend API.
 */
export function initBackendSentry(): void {
  if (isBackendSentryInitialized) return;

  if (!isBackendSentryConfigured()) {
    return;
  }

  try {
    const isProduction = process.env.NODE_ENV === 'production';
    const dsn = getBackendSentryDsn();

    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV || 'production',
      tracesSampleRate: isProduction ? 0.2 : 1.0,

      beforeSend(event) {
        if (event.request?.headers) {
          event.request.headers = sanitizeServerData(event.request.headers);
        }
        if (event.extra) {
          event.extra = sanitizeServerData(event.extra);
        }
        if (event.tags) {
          event.tags = sanitizeServerData(event.tags);
        }
        return event;
      },

      beforeBreadcrumb(breadcrumb) {
        if (breadcrumb.data) {
          breadcrumb.data = sanitizeServerData(breadcrumb.data);
        }
        if (breadcrumb.message && SENSITIVE_KEY_PATTERN.test(breadcrumb.message)) {
          breadcrumb.message = '[REDACTED_LOG]';
        }
        return breadcrumb;
      }
    });

    isBackendSentryInitialized = true;
    console.log('[Sentry Server] Backend error and performance monitoring active.');
  } catch (err) {
    console.warn('[Sentry Server] Initialization error:', err);
  }
}

/**
 * Mounts Sentry's Express error handling middleware to capture unhandled API errors.
 */
export function setupSentryExpressHandler(app: Express): void {
  if (isBackendSentryInitialized && isBackendSentryConfigured()) {
    try {
      Sentry.setupExpressErrorHandler(app);
      console.log('[Sentry Server] Express error handler registered.');
    } catch (err) {
      console.warn('[Sentry Server] Could not attach Express error handler:', err);
    }
  }
}

/**
 * Structured server-side logger with Sentry integration.
 */
export const serverLogger = {
  info(message: string, meta: Record<string, any> = {}): void {
    const cleanMeta = sanitizeServerData(meta);
    if (isBackendSentryInitialized && isBackendSentryConfigured()) {
      Sentry.addBreadcrumb({
        category: cleanMeta.category || 'api.info',
        message,
        data: cleanMeta,
        level: 'info'
      });
      if (cleanMeta.captureMessage) {
        Sentry.captureMessage(message, { level: 'info', extra: cleanMeta });
      }
    }
    if (process.env.NODE_ENV !== 'production' || meta.alwaysLog) {
      console.log(`[INFO] ${message}`, cleanMeta);
    }
  },

  warn(message: string, meta: Record<string, any> = {}): void {
    const cleanMeta = sanitizeServerData(meta);
    if (isBackendSentryInitialized && isBackendSentryConfigured()) {
      Sentry.addBreadcrumb({
        category: cleanMeta.category || 'api.warn',
        message,
        data: cleanMeta,
        level: 'warning'
      });
      Sentry.captureMessage(message, { level: 'warning', extra: cleanMeta });
    }
    console.warn(`[WARN] ${message}`, cleanMeta);
  },

  error(error: unknown, meta: Record<string, any> = {}): string {
    const cleanMeta = sanitizeServerData(meta);
    const errObj = error instanceof Error ? error : new Error(String(error));

    let sentryEventId = '';
    if (isBackendSentryInitialized && isBackendSentryConfigured()) {
      sentryEventId = Sentry.captureException(errObj, {
        extra: cleanMeta,
        tags: cleanMeta.tags || {}
      });
    }

    console.error(`[ERROR] ${errObj.message}`, {
      sentryEventId,
      stack: errObj.stack,
      ...cleanMeta
    });

    return sentryEventId || `local-err-${Date.now()}`;
  },

  breadcrumb(
    category: string,
    message: string,
    data: Record<string, any> = {},
    level: Sentry.SeverityLevel = 'info'
  ): void {
    if (isBackendSentryInitialized && isBackendSentryConfigured()) {
      Sentry.addBreadcrumb({
        category,
        message,
        data: sanitizeServerData(data),
        level
      });
    }
  }
};

export { Sentry };
