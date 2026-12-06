import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { buildAppUrl, peekPendingReturnTo } from '../utils/appUrl.js';

/**
 * Capture the initial browser URL state BEFORE `@supabase/supabase-js` (`detectSessionInUrl: true`)
 * parses and strips `#access_token=...&type=recovery` or `?code=...` from `window.location`.
 */
interface InitialUrlSnapshot {
  pathname: string;
  search: string;
  hash: string;
}

const INITIAL_URL_SNAPSHOT: InitialUrlSnapshot = (() => {
  if (typeof window === 'undefined' || !window.location) {
    return { pathname: '', search: '', hash: '' };
  }
  return {
    pathname: window.location.pathname || '',
    search: window.location.search || '',
    hash: window.location.hash || ''
  };
})();

function detectRecoveryFromUrlParts(search: string, hash: string): boolean {
  const s = (search || '').toLowerCase();
  const h = (hash || '').toLowerCase();
  return (
    s.includes('mode=reset-password') ||
    s.includes('type=recovery') ||
    h.includes('type=recovery') ||
    h.includes('mode=reset-password')
  );
}

function parseInitialRecoveryError(search: string, hash: string): string | null {
  try {
    const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
    const hashParams = new URLSearchParams(rawHash.includes('=') ? rawHash : '');

    const errorCode = searchParams.get('error_code') || hashParams.get('error_code') || '';
    const errorType = searchParams.get('error') || hashParams.get('error') || '';
    const errorDesc = searchParams.get('error_description') || hashParams.get('error_description') || '';

    if (errorCode || errorType === 'access_denied' || errorType === 'unauthorized_client' || errorDesc) {
      if (errorCode === 'otp_expired' || errorDesc.toLowerCase().includes('expired')) {
        return 'This password reset link has expired or has already been used. Please request a new password reset link.';
      }
      if (errorDesc) {
        // Sanitize description so tokens or raw URLs are never echoed
        const cleaned = errorDesc.replace(/\+/g, ' ').replace(/https?:\/\/\S+/gi, '').trim();
        if (cleaned.length > 0 && cleaned.length < 180) {
          return `${cleaned}. Please request a new password reset link.`;
        }
      }
      return 'This password reset link is invalid, expired, or has already been used. Please request a new password reset link.';
    }
  } catch {
    // Ignore malformed query/hash
  }
  return null;
}

let passwordRecoveryPending: boolean = detectRecoveryFromUrlParts(
  INITIAL_URL_SNAPSHOT.search,
  INITIAL_URL_SNAPSHOT.hash
);

let initialRecoveryError: string | null = parseInitialRecoveryError(
  INITIAL_URL_SNAPSHOT.search,
  INITIAL_URL_SNAPSHOT.hash
);

const rawSupabaseUrl = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 
  (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL) : '') ||
  ''
).trim().replace(/^['"]|['"]$/g, '');

const rawSupabaseAnonKey = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 
  (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY) : '') ||
  ''
).trim().replace(/^['"]|['"]$/g, '');

export const isSupabaseConfigured = (): boolean => {
  const url = (
    (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL) : '') ||
    rawSupabaseUrl || ''
  ).trim().replace(/^['"]|['"]$/g, '');

  const key = (
    (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY) : '') ||
    rawSupabaseAnonKey || ''
  ).trim().replace(/^['"]|['"]$/g, '');

  return Boolean(
    url && 
    /^https?:\/\/[a-z0-9.-]+/i.test(url) &&
    !url.includes('your-project') &&
    key && 
    !key.includes('your-key') &&
    key.length > 20
  );
};

function createSafeBrowserSupabaseClient(): SupabaseClient {
  if (isSupabaseConfigured()) {
    try {
      return createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch {
      // Fall through to unconfigured client
    }
  }
  return createClient('https://unconfigured.supabase.co', 'unconfigured-anon-key', {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}

export const supabase: SupabaseClient = createSafeBrowserSupabaseClient();

// Subscribe immediately at module load so PASSWORD_RECOVERY is captured even if emitted before React mounts
if (isSupabaseConfigured() && typeof window !== 'undefined') {
  try {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        passwordRecoveryPending = true;
      }
    });
  } catch {
    // Non-critical listener setup
  }
}

/**
 * Returns true if the current browser session or URL is in a password recovery flow.
 */
export function isPasswordRecoveryFlow(loc?: { pathname?: string; search?: string; hash?: string }): boolean {
  if (loc) {
    return detectRecoveryFromUrlParts(loc.search || '', loc.hash || '');
  }
  if (passwordRecoveryPending) {
    return true;
  }
  if (typeof window !== 'undefined' && window.location) {
    if (detectRecoveryFromUrlParts(window.location.search || '', window.location.hash || '')) {
      passwordRecoveryPending = true;
      return true;
    }
  }
  return false;
}

/**
 * Marks the active password recovery flow as completed or cancelled.
 */
export function clearPasswordRecoveryFlow(): void {
  passwordRecoveryPending = false;
  initialRecoveryError = null;
  INITIAL_URL_SNAPSHOT.search = '';
  INITIAL_URL_SNAPSHOT.hash = '';
}

/**
 * Returns any recovery error captured from the initial URL hash/search (e.g. otp_expired).
 */
export function getInitialRecoveryError(): string | null {
  if (initialRecoveryError) return initialRecoveryError;
  if (typeof window !== 'undefined' && window.location) {
    return parseInitialRecoveryError(window.location.search || '', window.location.hash || '');
  }
  return null;
}

// --- Supabase Authentication Utilities ---

export async function signUpWithEmail(
  email: string,
  password: string,
  userData?: Record<string, any>,
  emailRedirectTo?: string
) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  const pendingReturnTo = peekPendingReturnTo();
  const defaultTargetPath =
    pendingReturnTo ||
    (String(userData?.role || '').toUpperCase() === 'PARENT' ? '/parent/reports' : '/learn');
  const resolvedEmailRedirect =
    emailRedirectTo || buildAppUrl(defaultTargetPath, { verified: '1' });

  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: userData,
      emailRedirectTo: resolvedEmailRedirect
    }
  });
}

export async function signInWithEmail(email: string, password: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.signInWithPassword({
    email,
    password
  });
}

export async function resetPasswordForEmail(email: string, redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  const resolvedRedirect =
    redirectTo || buildAppUrl('/admin/login', { mode: 'reset-password' });
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: resolvedRedirect
  });
}

// --- One-time-code (OTP) password reset ---
// Reset emails carry a numeric code (template variable {{ .Token }}) instead of a link.
// Codes expire after 10 minutes: set "Email OTP Expiration" to 600 seconds in Supabase
// (Authentication > Providers > Email), which is the server-side enforcement.
export const PASSWORD_RESET_CODE_TTL_MS = 10 * 60 * 1000;
const OTP_RESET_FLAG = 'jifuno_otp_reset_pending';

/** True while a code-verified session exists but the new password has not been set yet. */
export function isOtpResetInProgress(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(OTP_RESET_FLAG) === '1';
  } catch {
    return false;
  }
}

export function setOtpResetInProgress(active: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (active) window.sessionStorage.setItem(OTP_RESET_FLAG, '1');
    else window.sessionStorage.removeItem(OTP_RESET_FLAG);
  } catch {
    // sessionStorage unavailable; the in-memory flow still works
  }
}

/** Emails a one-time reset code (also passes canonical redirectTo if template includes a link). */
export async function sendPasswordResetCode(email: string, redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  const resolvedRedirect =
    redirectTo || buildAppUrl('/login', { mode: 'reset-password' });
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: resolvedRedirect
  });
}

/** Verifies the emailed code. On success a temporary session exists until the password is set. */
export async function verifyPasswordResetCode(email: string, code: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  setOtpResetInProgress(true);
  const result = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: code.trim(),
    type: 'recovery'
  });
  if (result.error || !result.data?.session) setOtpResetInProgress(false);
  return result;
}

/** Sets the new password, then signs the temporary session out so the user logs in fresh. */
export async function completePasswordReset(newPassword: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  const result = await supabase.auth.updateUser({ password: newPassword });
  if (!result.error) {
    setOtpResetInProgress(false);
    await supabase.auth.signOut();
  }
  return result;
}

/** Abandons a reset: drops the temporary session and clears the guard flag. */
export async function cancelPasswordReset() {
  setOtpResetInProgress(false);
  if (isSupabaseConfigured()) await supabase.auth.signOut();
}

export async function updateUserPassword(newPassword: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.updateUser({
    password: newPassword
  });
}

export async function exchangeCodeForSession(authCode: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.exchangeCodeForSession(authCode.trim());
}

export async function verifyRecoveryTokenHash(tokenHash: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.verifyOtp({
    token_hash: tokenHash.trim(),
    type: 'recovery'
  });
}

export async function signOut() {
  if (!isSupabaseConfigured()) return { error: null };
  return supabase.auth.signOut();
}

export async function getSession() {
  if (!isSupabaseConfigured()) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Sign in anonymously for learners taking first lessons without credentials.
 */
export async function signInAnonymously() {
  if (!isSupabaseConfigured()) {
    return { data: { user: { id: `anon-${Date.now()}`, is_anonymous: true } }, error: null };
  }
  try {
    return await supabase.auth.signInAnonymously();
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Upgrade an anonymous account to a real account with email/password.
 */
export async function linkAnonymousAccount(email: string, password: string, metadata?: Record<string, any>) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  try {
    return await supabase.auth.updateUser({
      email,
      password,
      data: metadata
    });
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Merges progress (attempts, review queue, lessons, mastery) from an anonymous learner ID
 * to a target registered learner ID via database function.
 */
export async function mergeAnonymousProgress(anonLearnerId: string, targetLearnerId: string) {
  if (!isSupabaseConfigured()) {
    return { success: true, message: 'Local/mock progress merged' };
  }
  try {
    const { data, error } = await supabase.rpc('merge_anonymous_progress', {
      p_anon_learner_id: anonLearnerId,
      p_target_learner_id: targetLearnerId
    });
    if (error) throw error;
    return data;
  } catch (err: any) {
    console.warn('[mergeAnonymousProgress] RPC warning:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Simple data-deletion path (COPPA, Kenya Data Protection Act).
 * Permanently purges all attempts, review queue items, progress, reports and profile.
 */
export async function deleteLearnerData(learnerId?: string) {
  if (!isSupabaseConfigured()) {
    return { success: true, message: 'Local mock data deleted' };
  }
  try {
    const { data, error } = await supabase.rpc('delete_learner_data', {
      p_learner_id: learnerId || null
    });
    if (error) throw error;
    return data;
  } catch (err: any) {
    console.warn('[deleteLearnerData] RPC warning:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Fetches minimal child profile (grade, optional school name, avatar, role)
 */
export async function getLearnerProfile(userId?: string) {
  if (!isSupabaseConfigured()) return null;
  try {
    const session = await getSession();
    const targetId = userId || session?.user?.id;
    if (!targetId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, display_name, grade_id, school_name, avatar, parent_user_id')
      .eq('id', targetId)
      .maybeSingle();

    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('[getLearnerProfile] Warning:', err);
    return null;
  }
}
