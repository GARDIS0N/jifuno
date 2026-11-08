/**
 * Plain-language messages for sign-in and sign-up problems.
 *
 * Provider error text is never shown to learners or guardians. It can name the auth provider,
 * describe password rules, or reveal whether an email already has an account. Everything here is
 * worded the same whether or not the account exists.
 */

export type AuthMessageContext = 'signin' | 'signup';

const RATE_LIMITED = 'Too many attempts. Please wait a minute and try again.';
const OFFLINE = 'We could not reach Jifuno. Check your connection and try again.';

export function friendlyAuthError(raw: unknown, context: AuthMessageContext): string {
  const text = (typeof raw === 'string' ? raw : (raw as { message?: string } | null)?.message || '').toLowerCase();

  if (/rate limit|too many|over_request|try again later|wait/.test(text)) return RATE_LIMITED;
  if (/failed to fetch|network|timeout|offline|unreachable/.test(text)) return OFFLINE;

  if (context === 'signin') {
    if (/email not confirmed|not confirmed/.test(text)) {
      return 'Please confirm your email address, then sign in.';
    }
    return 'Invalid email or password. Please try again.';
  }

  if (/password/.test(text) && !/already/.test(text)) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  return 'We could not create this account. If you already have one, sign in or reset your password.';
}
