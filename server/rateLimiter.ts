import { Request, Response, NextFunction } from 'express';
import { checkAndIncrementRateLimitInPostgres, isPostgresPersistenceActive } from './postgresStore.js';

interface RateLimitOptions {
  windowMs: number;
  max?: number;
  maxRequests?: number;
  message?: string;
  statusCode?: number;
}

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

export function createRateLimiter(options: RateLimitOptions) {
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

    // Key by user ID if authenticated, else IP
    const identity = req.user?.id ? `user:${req.user.id}` : `ip:${ip}`;
    const key = `${req.baseUrl || 'api'}:${identity}`;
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
  windowMs: 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts. For child safety, please wait 1 minute before trying again.'
});

/**
 * Answer check limiter: 60 requests per minute
 * Prevents rapid automated spamming of answers
 */
export const answerCheckLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'You are answering very quickly! Take your time to read Rafiki’s hints and questions.'
});

/**
 * General API limiter: 120 requests per minute per IP
 */
export const generalApiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'API rate limit exceeded. Please wait a moment.'
});

/**
 * Tutor chat limiter: 20 requests per minute per IP / session
 * Safeguards AI tutor endpoint from high-frequency automated flooding
 */
export const tutorChatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Pole! You are sending messages too quickly. Please take a moment to read Mwalimu Rafiki\'s guidance.'
});

/**
 * Payment status polling limiter: 30 requests per minute per authenticated user / IP
 * Preserves legitimate STK Push status polling (every 2-3s) while throttling checkout ID enumeration.
 */
export const paymentStatusRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many payment status checks. Please wait a moment before polling again.'
});
