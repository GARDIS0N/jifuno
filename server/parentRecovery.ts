import crypto from 'crypto';
import { cbeDb } from './cbeDb.js';
import { User } from '../src/types/cbe.js';
import { isPostgresPersistenceActive, supabaseServer } from './postgresStore.js';

export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_MS = 15 * 60 * 1000;

/** Normalises a Kenyan phone number to digits only in local form (07XXXXXXXX / 01XXXXXXXX). */
export function normalizeParentPhone(raw: string): string {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length >= 12) digits = `0${digits.slice(3)}`;
  else if (/^[17][0-9]{8}$/.test(digits)) digits = `0${digits}`;
  return digits;
}

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^[0-9]{4}$/.test(pin);
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(pin, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export interface RecoveryRecord {
  phone: string;
  userId: string;
  pinHash: string;
  failedAttempts: number;
  lockedUntil?: string;
}

/** Same derivation the onboarding flow uses for the parent-registered account email. */
export function recoveryEmailForPhone(phone: string): string {
  return `${normalizeParentPhone(phone)}@parent.jifuno.ke`;
}

function findLocalUser(phone: string): User | undefined {
  const normalized = normalizeParentPhone(phone);
  return (
    cbeDb.getUsers().find(u => u.parentPinHash && u.parentPhone && normalizeParentPhone(u.parentPhone) === normalized) ||
    undefined
  );
}

/** Mirrors credentials to the server-only Postgres table (best effort; the local record stays authoritative if this fails). */
export async function mirrorRecoveryToPostgres(rec: RecoveryRecord): Promise<void> {
  if (!isPostgresPersistenceActive()) return;
  try {
    await supabaseServer.from('parent_recovery').upsert({
      parent_phone: rec.phone,
      user_id: rec.userId,
      pin_hash: rec.pinHash,
      failed_attempts: rec.failedAttempts,
      locked_until: rec.lockedUntil || null,
      updated_at: new Date().toISOString()
    });
  } catch (err) {
    console.warn('[ParentRecovery] Postgres mirror failed:', err);
  }
}

async function fetchRecoveryFromPostgres(phone: string): Promise<RecoveryRecord | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('parent_recovery')
      .select('*')
      .eq('parent_phone', phone)
      .maybeSingle();
    if (error || !data) return null;
    return {
      phone: data.parent_phone,
      userId: data.user_id,
      pinHash: data.pin_hash,
      failedAttempts: data.failed_attempts || 0,
      lockedUntil: data.locked_until || undefined
    };
  } catch {
    return null;
  }
}

/** True when this phone already has recovery credentials belonging to a different user. */
export async function isPhoneClaimedByOther(rawPhone: string, userId: string): Promise<boolean> {
  const phone = normalizeParentPhone(rawPhone);
  const local = findLocalUser(phone);
  if (local && local.id !== userId) return true;
  const remote = await fetchRecoveryFromPostgres(phone);
  return Boolean(remote && remote.userId !== userId);
}

export type ParentLoginResult =
  | { ok: true; user: User }
  | { ok: false; status: 400 | 401 | 423; error: string; retryAfterSeconds?: number };

const GENERIC_FAILURE = 'Phone number or PIN is not correct.';

/**
 * Verifies phone + PIN with per-account lockout (5 wrong PINs = 15 minute lock), on top of the IP rate limiter.
 * Unknown phone numbers get the same response as a wrong PIN, so numbers cannot be enumerated.
 */
export async function loginWithParentPin(rawPhone: unknown, rawPin: unknown): Promise<ParentLoginResult> {
  const phone = normalizeParentPhone(String(rawPhone ?? ''));
  if (phone.length < 9 || !isValidPin(rawPin)) {
    return { ok: false, status: 400, error: 'Enter the parent phone number and a 4-digit PIN.' };
  }

  const localUser = findLocalUser(phone);
  let rec: RecoveryRecord | null = localUser
    ? {
        phone,
        userId: localUser.id,
        pinHash: localUser.parentPinHash as string,
        failedAttempts: localUser.pinFailedAttempts || 0,
        lockedUntil: localUser.pinLockedUntil
      }
    : await fetchRecoveryFromPostgres(phone);

  if (!rec) {
    // Burn comparable CPU time so unknown numbers are not distinguishable by timing.
    verifyPin(rawPin, `${'0'.repeat(32)}:${'0'.repeat(64)}`);
    return { ok: false, status: 401, error: GENERIC_FAILURE };
  }

  const now = Date.now();
  if (rec.lockedUntil && new Date(rec.lockedUntil).getTime() > now) {
    const retryAfterSeconds = Math.ceil((new Date(rec.lockedUntil).getTime() - now) / 1000);
    return {
      ok: false,
      status: 423,
      error: 'Too many wrong PINs. Please wait before trying again.',
      retryAfterSeconds
    };
  }

  const matched = verifyPin(rawPin, rec.pinHash);
  const user = localUser || cbeDb.findUserById(rec.userId) || undefined;

  if (!matched) {
    const failedAttempts = rec.failedAttempts + 1;
    const lockedUntil = failedAttempts >= MAX_PIN_ATTEMPTS ? new Date(now + PIN_LOCK_MS).toISOString() : undefined;
    if (localUser) {
      localUser.pinFailedAttempts = lockedUntil ? 0 : failedAttempts;
      localUser.pinLockedUntil = lockedUntil;
      cbeDb.save();
    }
    await mirrorRecoveryToPostgres({ ...rec, failedAttempts: lockedUntil ? 0 : failedAttempts, lockedUntil });
    return { ok: false, status: 401, error: GENERIC_FAILURE };
  }

  // Success: reset counters
  if (localUser) {
    localUser.pinFailedAttempts = 0;
    localUser.pinLockedUntil = undefined;
    cbeDb.save();
  }
  if (rec.failedAttempts > 0 || rec.lockedUntil) {
    await mirrorRecoveryToPostgres({ ...rec, failedAttempts: 0, lockedUntil: undefined });
  }

  if (!user) {
    // Credentials are valid but the account record is not on this server instance.
    return { ok: false, status: 401, error: GENERIC_FAILURE };
  }
  return { ok: true, user };
}
