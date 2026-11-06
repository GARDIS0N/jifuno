/**
 * Central route access policy (deny-by-default).
 *
 * Every route registered on `apiRouter` MUST be listed here with an access level.
 * - At runtime (production, demo mode off) a request to an unlisted route is rejected.
 * - In CI, test/route-policy.test.ts fails if any registered route is unlisted, so a new
 *   endpoint cannot ship without someone deciding who may call it.
 *
 * Access levels:
 *   public  - anyone (guests included). The handler must not expose another user's data.
 *   user    - a signed-in user. Handlers still check ownership of the specific record.
 *   teacher - a signed-in TEACHER or ADMIN.
 *   admin   - a signed-in ADMIN.
 *   secret  - authenticated inside the handler by a shared secret (cron, webhooks).
 *
 * Demo mode (never enabled in production unless ALLOW_DEMO_ACCOUNTS=true) bypasses
 * the user/teacher/admin checks exactly as the individual handlers already did.
 */
import type { Request, Response, NextFunction } from 'express';
import { isDemoAuthEnabled } from './demoMode.js';

export type RouteAccess = 'public' | 'user' | 'teacher' | 'admin' | 'secret';

export interface RoutePolicy {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  access: RouteAccess;
}

const p = (method: RoutePolicy['method'], path: string, access: RouteAccess): RoutePolicy => ({ method, path, access });

export const ROUTE_POLICIES: RoutePolicy[] = [
  // --- Auth ---
  p('GET', '/auth/me', 'user'),
  p('POST', '/auth/switch-role', 'public'), // 404s unless demo mode (checked in handler)
  p('POST', '/auth/login', 'public'), // 404s unless demo mode (checked in handler)
  p('POST', '/auth/register', 'public'),
  p('POST', '/auth/send-verification-email', 'user'),
  p('POST', '/auth/recover', 'public'),
  p('POST', '/auth/password-changed', 'user'),
  p('POST', '/auth/email-change', 'user'),
  p('POST', '/auth/magic-link', 'public'),
  p('POST', '/auth/register-guest-session', 'public'),
  p('POST', '/auth/merge-anonymous', 'user'),

  // --- Curriculum & content (read-only, guests allowed) ---
  p('GET', '/curriculum/grades', 'public'),
  p('GET', '/curriculum/learning-areas', 'public'),
  p('GET', '/curriculum/strands', 'public'),
  p('GET', '/curriculum/sub-strands', 'public'),
  p('GET', '/curriculum/lessons', 'public'),
  p('GET', '/curriculum/lesson/:id', 'public'),
  p('GET', '/curriculum/coverage-report', 'public'),
  p('GET', '/game/worlds', 'public'),
  p('GET', '/game/missions', 'public'),
  p('GET', '/game/mission/:id', 'public'),

  // --- Learning (guests allowed; rate limited, RLS-protected storage) ---
  p('POST', '/check-answer', 'public'),
  p('POST', '/learning/check-answer', 'public'),
  p('POST', '/attempts/log', 'public'),
  p('POST', '/reports', 'public'),
  p('GET', '/learning/recommended-lesson', 'public'),
  p('GET', '/learning/adaptive-questions', 'public'),
  p('POST', '/learning/diagnostic-baseline', 'public'),
  p('GET', '/learning/review-queue', 'public'),
  p('POST', '/learning/process-review', 'public'),
  p('POST', '/tutor/chat', 'public'),

  // --- Student game state (ownership checked in handler) ---
  p('POST', '/game/submit-session', 'user'),
  p('GET', '/game/student/:id/stats', 'user'),
  p('POST', '/game/shop/buy', 'user'),
  p('POST', '/game/student/hearts', 'user'),

  // --- Privacy & Consent (KDPA 2019 / COPPA) ---
  p('POST', '/privacy/delete-data', 'user'),
  p('POST', '/privacy/withdraw-consent', 'user'),

  // --- Parent & Guardian Learner Management ---
  p('GET', '/parent/children', 'user'),
  p('PUT', '/parent/child/:studentId/grade', 'user'),
  p('POST', '/parent/children', 'user'),
  p('GET', '/parent/learners', 'user'),
  p('POST', '/parent/learners', 'user'),
  p('POST', '/parent/learners/:studentId/pin', 'user'),
  p('POST', '/parent/learners/:studentId/verify-pin', 'user'),
  p('POST', '/parent/learning-progress-email', 'user'),
  p('GET', '/parent/weekly-summary/:learnerId', 'user'),

  // --- Teacher ---
  p('GET', '/teacher/classes', 'teacher'),
  p('POST', '/teacher/classes', 'teacher'),
  p('POST', '/teacher/assign', 'teacher'),

  // --- Admin ---
  p('GET', '/admin/questions', 'admin'),
  p('POST', '/admin/questions', 'admin'),
  p('PUT', '/admin/questions/:id/status', 'admin'),
  p('GET', '/admin/content/schema', 'admin'),
  p('POST', '/admin/content/import-validate', 'admin'),
  p('POST', '/admin/content/import-publish', 'admin'),
  p('GET', '/admin/ai-candidates', 'admin'),
  p('POST', '/admin/ai-candidates/:id/review', 'admin'),
  p('POST', '/admin/ai-candidates/:id/publish', 'admin'),
  p('GET', '/admin/ai-gaps', 'admin'),
  p('GET', '/admin/reports', 'admin'),
  p('PUT', '/admin/reports/:id', 'admin'),
  p('GET', '/admin/failure-rates', 'admin'),
  p('GET', '/admin/lesson-completion-rates', 'admin'),
  p('GET', '/admin/daily-active-learners', 'admin'),
  p('GET', '/admin/analytics-summary', 'admin'),
  p('GET', '/admin/system-health', 'admin'),
  p('GET', '/admin/email-logs', 'admin'),
  p('GET', '/analytics/events', 'admin'),

  // --- Scheduled jobs & webhooks (shared-secret checked in handler) ---
  p('GET', '/jobs/nightly-maintenance', 'secret'),
  p('POST', '/jobs/nightly-maintenance', 'secret'),
  p('GET', '/cron/maintenance', 'secret'),
  p('POST', '/cron/maintenance', 'secret'),
  p('GET', '/jobs/ai-question-generation', 'secret'),
  p('POST', '/jobs/ai-question-generation', 'secret'),
  p('GET', '/jobs/weekly-summary', 'secret'),
  p('POST', '/jobs/weekly-summary', 'secret'),
  p('GET', '/jobs/telegram-daily-quiz', 'secret'),
  p('POST', '/jobs/telegram-daily-quiz', 'secret'),
  p('POST', '/telegram', 'secret'),
  p('POST', '/telegram/webhook', 'secret'),
  p('POST', '/payments/mpesa/callback', 'secret'),

  // --- Subscriptions, payments, referrals ---
  p('GET', '/subscriptions/plans', 'public'),
  p('GET', '/subscriptions/current', 'user'),
  p('GET', '/subscriptions/freemium-status/:studentId', 'public'), // returns only allowed/reason flags
  p('POST', '/payments/mpesa/stkpush', 'user'),
  p('GET', '/payments/status/:checkoutRequestId', 'user'),
  p('GET', '/payments/history', 'user'),
  p('GET', '/referrals/my-code', 'user'),
  p('POST', '/referrals/apply', 'user'),

  // --- Health & Observability Diagnostics ---
  p('GET', '/health', 'public'),
  p('GET', '/debug/sentry-test', 'public'),
];

function toRegex(path: string): RegExp {
  const escaped = path
    .split('/')
    .map(seg => (seg.startsWith(':') ? '[^/]+' : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('/');
  return new RegExp(`^${escaped}/?$`);
}

const COMPILED = ROUTE_POLICIES.map(policy => ({ ...policy, re: toRegex(policy.path) }));

export function findRoutePolicy(method: string, path: string): RoutePolicy | undefined {
  const m = method.toUpperCase() === 'HEAD' ? 'GET' : method.toUpperCase();
  return COMPILED.find(c => c.method === m && c.re.test(path));
}

/** Express middleware enforcing the policy table. Mount after authMiddleware. */
export function enforceRoutePolicy(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'OPTIONS') return next(); // CORS preflight is answered by the cors middleware

  // `req.path` is provided by Express; fall back to parsing `req.url` for bare/mock requests.
  const reqPath: string = typeof req.path === 'string' ? req.path : String(req.url || '').split('?')[0];
  const policy = findRoutePolicy(req.method, reqPath);
  const demo = isDemoAuthEnabled();

  if (!policy) {
    if (demo) {
      console.warn(`[RoutePolicy] Unclassified route ${req.method} ${reqPath} (allowed only because demo/dev mode is on)`);
      return next();
    }
    return res.status(403).json({ error: 'Route not permitted' });
  }

  switch (policy.access) {
    case 'public':
    case 'secret':
      return next();
    case 'user':
      if (req.user || demo) return next();
      return res.status(401).json({ error: 'Authentication required' });
    case 'teacher':
      if (demo) return next();
      if (!req.user) return res.status(401).json({ error: 'Authentication required' });
      if (req.user.role === 'TEACHER' || req.user.role === 'ADMIN') return next();
      return res.status(403).json({ error: 'Teacher access required' });
    case 'admin': {
      if (demo) return next();
      if (!req.user) {
        const hasAuthHeader = typeof req.headers?.authorization === 'string' && req.headers.authorization.trim().length > 0;
        return res.status(401).json({
          error: hasAuthHeader
            ? 'Unauthorized (401): Invalid or expired Supabase access token.'
            : 'Unauthorized (401): Missing authentication token. Please sign in as admin or super_admin.'
        });
      }
      const effectiveRole = String(req.resolvedRole || req.user.role || '').toLowerCase().trim();
      if (effectiveRole === 'admin' || effectiveRole === 'super_admin' || req.user.role === 'ADMIN') {
        return next();
      }
      return res.status(403).json({
        error: `Forbidden (403): Insufficient role '${effectiveRole || 'unknown'}'. Roles 'admin' or 'super_admin' are required.`
      });
    }
    default:
      return res.status(403).json({ error: 'Route not permitted' });
  }
}
