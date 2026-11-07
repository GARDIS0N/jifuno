import crypto from 'crypto';

/**
 * Parent session tokens: issued by POST /api/auth/parent-login so a parent who logs in with phone + PIN
 * can authenticate later API calls. Format: `pst.<base64url payload>.<base64url HMAC-SHA256 signature>`.
 *
 * Deliberately stateless (no server-side revocation list): a stolen token works until it expires.
 * There is no default secret; without PARENT_SESSION_SECRET no token is issued or accepted.
 */

export const PARENT_SESSION_PREFIX = 'pst';
export const PARENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MIN_SECRET_LENGTH = 32;

interface TokenPayload {
  uid: string;
  exp: number; // expiry, ms since epoch
}

function getSecret(secretOverride?: string): string | null {
  const secret = secretOverride ?? (typeof process !== 'undefined' ? process.env?.PARENT_SESSION_SECRET : '');
  const trimmed = (secret || '').trim();
  return trimmed.length >= MIN_SECRET_LENGTH ? trimmed : null;
}

/** True when the server is configured with a usable signing secret. */
export function isParentSessionConfigured(): boolean {
  return getSecret() !== null;
}

function sign(body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(body).digest('base64url');
}

/**
 * Issues a signed token for the user. Returns null when PARENT_SESSION_SECRET is missing or too short,
 * so callers must treat null as "cannot log in right now" rather than fall back to anything weaker.
 */
export function issueParentSessionToken(
  userId: string,
  options: { now?: number; ttlMs?: number; secret?: string } = {}
): { token: string; expiresAt: string } | null {
  const secret = getSecret(options.secret);
  if (!secret || !userId) return null;
  const exp = (options.now ?? Date.now()) + (options.ttlMs ?? PARENT_SESSION_TTL_MS);
  const payload: TokenPayload = { uid: userId, exp };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return {
    token: `${PARENT_SESSION_PREFIX}.${body}.${sign(body, secret)}`,
    expiresAt: new Date(exp).toISOString()
  };
}

/**
 * A PIN session proves only "knows the parent's phone and PIN", so it is limited to learner and parent
 * accounts. Teacher and admin accounts must sign in through Supabase, never through a PIN token.
 */
export function roleCanUseParentSession(role: unknown): boolean {
  return role === 'STUDENT' || role === 'PARENT';
}

export function looksLikeParentSessionToken(token: string): boolean {
  return token.startsWith(`${PARENT_SESSION_PREFIX}.`);
}

/** Returns the user id for a valid, unexpired token signed with the current secret; otherwise null. */
export function verifyParentSessionToken(
  token: unknown,
  options: { now?: number; secret?: string } = {}
): { userId: string; expiresAt: number } | null {
  const secret = getSecret(options.secret);
  if (!secret || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== PARENT_SESSION_PREFIX) return null;
  const [, body, signature] = parts;

  const expected = Buffer.from(sign(body, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<TokenPayload>;
    if (typeof payload.uid !== 'string' || !payload.uid || typeof payload.exp !== 'number') return null;
    if (payload.exp <= (options.now ?? Date.now())) return null;
    return { userId: payload.uid, expiresAt: payload.exp };
  } catch {
    return null;
  }
}
