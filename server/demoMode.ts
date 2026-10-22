/**
 * Demo Mode & Test Authentication Gates (Server-side)
 * Enforces production lockdown so unauthenticated role switching or passwordless login cannot occur.
 */

export function isDemoAuthEnabled(): boolean {
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }
  return process.env.ALLOW_DEMO_ACCOUNTS === 'true';
}
