import { Request, Response, NextFunction } from 'express';
import { checkAndIncrementRateLimitInPostgres, isPostgresPersistenceActive } from './postgresStore.js';

interface RateLimitOptions {
  name?: string;
  windowMs: number;
  max?: number;
  maxRequests?: number;
  message?: string;
  statusCode?: number;
  keyGenerator?: (req: Request) => string;
}

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

export function createRateLimiter(options: RateLimitOptions) {
  const limiterName = options.name || 'general';
  const windowMs = options.windowMs;
  const max = options.max ?? options.maxRequests ?? 60;
  const message = options.message || 'Too many requests. Please wait a moment and try again.';
  const statusCode = options.statusCode || 429;

  const hits = new Map<string, RateLimitRecord>();

  // Periodically clean up expired entries to prevent memory growth
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
      if (now > record.resetTime) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 60000));

  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }

  return async (req: Request, res: Response, next: NextFunction) => {
    // Resolve client IP (supporting Vercel / reverse proxy headers)
    const ip =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown-client';

    // Key by custom keyGenerator if provided, else user ID if authenticated, else IP
    const identity = options.keyGenerator
      ? options.keyGenerator(req)
      : req.user?.id
        ? `user:${req.user.id}`
        : `ip:${ip}`;

    // Fully namespaced key prevents collisions between different limiters in shared stores
    const key = `${limiterName}:${req.baseUrl || 'api'}:${identity}`;
    const now = Date.now();

    // 1. Shared persistent rate limiting via Postgres when active
    if (isPostgresPersistenceActive()) {
      try {
        const pgResult = await checkAndIncrementRateLimitInPostgres(key, windowMs, max);
        if (pgResult) {
          res.setHeader('X-RateLimit-Limit', max);
          res.setHeader('X-RateLimit-Remaining', pgResult.remaining);
          res.setHeader('X-RateLimit-Reset', Math.ceil(pgResult.resetTime / 1000));

          if (!pgResult.allowed) {
            res.setHeader('Retry-After', pgResult.retryAfterSeconds);
            return res.status(statusCode).json({
              error: message,
              retryAfterSeconds: pgResult.retryAfterSeconds
            });
          }

          return next();
        }
      } catch (err) {
        console.warn('[RateLimiter] Persistent rate limit check failed, falling back to in-memory:', err);
      }
    }

    // 2. Local in-memory fallback (for test mode, offline, or transient db errors)
    const record = hits.get(key);

    if (!record || now > record.resetTime) {
      hits.set(key, { count: 1, resetTime: now + windowMs });
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', max - 1);
      res.setHeader('X-RateLimit-Reset', Math.ceil((now + windowMs) / 1000));
      return next();
    }

    record.count++;
    const remaining = Math.max(0, max - record.count);
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));

    if (record.count > max) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter);
      return res.status(statusCode).json({
        error: message,
        retryAfterSeconds: retryAfter
      });
    }

    next();
  };
}

/**
 * Auth rate limiter: 10 attempts per minute per IP
 * Protects 4-digit PINs and password verification from brute force
 */
export const authRateLimiter = createRateLimiter({
  name: 'auth',
  windowMs: 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts. For child safety, please wait 1 minute before trying again.'
});

/**
 * Answer check limiter: 60 requests per minute
 * Prevents rapid automated spamming of answers
 */
export const answerCheckLimiter = createRateLimiter({
  name: 'answer',
  windowMs: 60 * 1000,
  max: 60,
  message: 'You are answering very quickly! Take your time to read Rafiki’s hints and questions.'
});

/**
 * General API limiter: 120 requests per minute per IP
 */
export const generalApiLimiter = createRateLimiter({
  name: 'general',
  windowMs: 60 * 1000,
  max: 120,
  message: 'API rate limit exceeded. Please wait a moment.'
});

/**
 * Tutor chat limiter: 20 requests per minute per IP / session
 * Safeguards AI tutor endpoint from high-frequency automated flooding
 */
export const tutorChatLimiter = createRateLimiter({
  name: 'tutor',
  windowMs: 60 * 1000,
  max: 20,
  message: 'Pole! You are sending messages too quickly. Please take a moment to read Mwalimu Rafiki\'s guidance.'
});

/**
 * Per-recipient email rate limiter: max 5 emails per recipient per 15 minutes.
 * Prevents inbox flooding and spam abuse independently of IP address.
 */
export const emailRecipientRateLimiter = createRateLimiter({
  name: 'email-rcpt',
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many email requests for this account. Please wait a few minutes before trying again.',
  keyGenerator: (req: Request) => {
    const rawEmail = req.body?.email || req.body?.to || req.body?.newEmail || req.user?.email || '';
    const cleanEmail = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
    if (cleanEmail) return `rcpt:${cleanEmail}`;
    const ip =
      (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown-client';
    return `ip:${ip}`;
  }
});
