/**
 * Jifuno Error Tracking & Observability Service (Sentry SDK Integrated)
 * 
 * Safely captures unhandled exceptions, question runner errors, and network issues.
 * Works seamlessly in production with Sentry, and falls back to structured console logs in development.
 */

import {
  initFrontendSentry,
  isFrontendSentryConfigured,
  sentryLogger,
  Sentry
} from '../services/sentry.js';

export interface ErrorContext {
  learnerId?: string;
  questionId?: string;
  lessonId?: string;
  component?: string;
  extra?: Record<string, any>;
}

export interface Breadcrumb {
  category: string;
  message: string;
  level?: 'info' | 'warning' | 'error';
  timestamp?: string;
  data?: Record<string, any>;
}

class ErrorTrackingService {
  private isInitialized = false;
  private breadcrumbs: Breadcrumb[] = [];
  private readonly MAX_BREADCRUMBS = 20;

  public init() {
    if (this.isInitialized) return;

    try {
      initFrontendSentry();

      if (isFrontendSentryConfigured()) {
        console.log('[ErrorTracking] Sentry monitoring initialized successfully.');
      } else {
        console.log('[ErrorTracking] Sentry DSN not configured; running in local observability mode.');
      }

      // Global window error listener for unhandled errors
      if (typeof window !== 'undefined') {
        window.addEventListener('error', (event) => {
          this.captureException(event.error || new Error(event.message), {
            component: 'window.onerror',
            extra: { filename: event.filename, lineno: event.lineno, colno: event.colno }
          });
        });

        window.addEventListener('unhandledrejection', (event) => {
          const reason = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
          this.captureException(reason, { component: 'unhandledrejection' });
        });
      }

      this.isInitialized = true;
    } catch (err) {
      console.warn('[ErrorTracking] Initialization notice:', err);
    }
  }

  public addBreadcrumb(breadcrumb: Breadcrumb) {
    const entry: Breadcrumb = {
      ...breadcrumb,
      timestamp: breadcrumb.timestamp || new Date().toISOString()
    };
    this.breadcrumbs.push(entry);
    if (this.breadcrumbs.length > this.MAX_BREADCRUMBS) {
      this.breadcrumbs.shift();
    }

    // Forward breadcrumb to Sentry SDK
    sentryLogger.breadcrumb(
      breadcrumb.category,
      breadcrumb.message,
      breadcrumb.data || {},
      (breadcrumb.level === 'error' ? 'error' : breadcrumb.level === 'warning' ? 'warning' : 'info')
    );
  }

  public captureException(error: Error | unknown, context?: ErrorContext): string {
    const errorId = `err-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const errObj = error instanceof Error ? error : new Error(String(error));

    const payload = {
      errorId,
      message: errObj.message,
      stack: errObj.stack,
      context,
      breadcrumbs: [...this.breadcrumbs],
      timestamp: new Date().toISOString()
    };

    // Forward to Sentry SDK
    sentryLogger.error(errObj, {
      errorId,
      ...context
    });

    // Always log structured error in development / test
    if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
      console.error(`[ErrorTracking][${errorId}] Exception:`, errObj.message, payload);
    }

    return errorId;
  }

  public captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info', context?: ErrorContext) {
    const payload = {
      message,
      level,
      context,
      timestamp: new Date().toISOString()
    };

    if (level === 'error') {
      sentryLogger.error(new Error(message), context?.extra || {});
      console.error(`[ErrorTracking] ${message}`, payload);
    } else if (level === 'warning') {
      sentryLogger.warn(message, context?.extra || {});
      console.warn(`[ErrorTracking] ${message}`, payload);
    } else {
      sentryLogger.info(message, context?.extra || {});
      console.info(`[ErrorTracking] ${message}`, payload);
    }
  }

  public setUser(user: { id?: string; email?: string; role?: string; gradeId?: string } | null) {
    if (!user) {
      sentryLogger.clearUser();
    } else if (user.id) {
      sentryLogger.setUser(user.id, { role: user.role, gradeId: user.gradeId });
    }
  }
}

export const errorTracker = new ErrorTrackingService();
