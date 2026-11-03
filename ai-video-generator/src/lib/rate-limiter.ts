/**
 * In-memory token bucket rate limiter for local and serverless environments.
 * Prevents rapid automated spam and avoids exhausting free quotas unnecessarily.
 */
interface RateLimitBucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, RateLimitBucket>();

const MAX_TOKENS = 10; // Max burst
const REFILL_RATE_PER_SECOND = 10 / 60; // 10 requests per minute

export function checkRateLimit(ipOrId: string = 'global'): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  let bucket = buckets.get(ipOrId);

  if (!bucket) {
    bucket = { tokens: MAX_TOKENS, lastRefill: now };
    buckets.set(ipOrId, bucket);
  }

  // Refill tokens based on elapsed time
  const elapsedSeconds = (now - bucket.lastRefill) / 1000;
  bucket.tokens = Math.min(MAX_TOKENS, bucket.tokens + elapsedSeconds * REFILL_RATE_PER_SECOND);
  bucket.lastRefill = now;

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const waitTime = Math.ceil((1 - bucket.tokens) / REFILL_RATE_PER_SECOND);
  return { allowed: false, retryAfterSeconds: Math.max(1, waitTime) };
}
