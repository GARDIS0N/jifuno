import { createClient, SupabaseClient } from '@supabase/supabase-js';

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
          flowType: 'pkce',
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
      flowType: 'pkce',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });
}

export const supabase: SupabaseClient = createSafeBrowserSupabaseClient();

// --- Supabase Authentication Utilities ---

export async function signUpWithEmail(email: string, password: string, userData?: Record<string, any>) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  const safeMetadata: Record<string, any> = { ...(userData || {}) };
  if (typeof safeMetadata.role === 'string' && safeMetadata.role.toLowerCase().trim() === 'admin') {
    safeMetadata.role = 'STUDENT';
  }
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: safeMetadata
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

export async function signInWithGoogle(redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return {
      data: null,
      error: new Error('Google sign-in requires Supabase authentication to be configured.')
    };
  }
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectTo || (typeof window !== 'undefined' ? window.location.origin : 'https://jifuno.ke')
    }
  });
}

export async function signOut() {
  if (!isSupabaseConfigured()) return { error: null };
  return supabase.auth.signOut();
}

export async function resetPasswordForEmail(email: string, redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo:
      redirectTo ||
      (typeof window !== 'undefined'
        ? `${window.location.origin}/login?mode=reset-password`
        : 'https://jifuno.com/login?mode=reset-password')
  });
}

export async function signInWithMagicLink(email: string, redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo:
        redirectTo ||
        (typeof window !== 'undefined'
          ? `${window.location.origin}/login?mode=magic-link`
          : 'https://jifuno.com/login?mode=magic-link')
    }
  });
}

export async function updateUserPassword(newPassword: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.updateUser({ password: newPassword });
}

export async function updateUserEmail(newEmail: string, redirectTo?: string) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.updateUser(
    { email: newEmail },
    {
      emailRedirectTo:
        redirectTo ||
        (typeof window !== 'undefined'
          ? `${window.location.origin}/login?mode=email-change`
          : 'https://jifuno.com/login?mode=email-change')
    }
  );
}

export async function getSession() {
  if (!isSupabaseConfigured()) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Exchanges PKCE authorization code for a session on redirect callback.
 */
export async function exchangeCodeForSession(authCode: string) {
  if (!isSupabaseConfigured()) {
    return { data: { session: null, user: null }, error: new Error('Supabase is not configured') };
  }
  return supabase.auth.exchangeCodeForSession(authCode);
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
    const safeMetadata: Record<string, any> = { ...(metadata || {}) };
    if (typeof safeMetadata.role === 'string' && safeMetadata.role.toLowerCase().trim() === 'admin') {
      safeMetadata.role = 'STUDENT';
    }
    return await supabase.auth.updateUser({
      email,
      password,
      data: safeMetadata
    });
  } catch (err: any) {
    return { data: null, error: err };
  }
}

/**
 * Merges progress (attempts, review queue, lessons, mastery) from an anonymous learner ID
 * to a target registered learner ID via database function.
 */
export async function mergeAnonymousProgress(
  anonLearnerId: string,
  targetLearnerId: string,
  sessionProof?: string
) {
  if (
    typeof anonLearnerId !== 'string' ||
    typeof targetLearnerId !== 'string' ||
    !anonLearnerId.trim() ||
    !targetLearnerId.trim()
  ) {
    return { success: false, error: 'Invalid input: anonLearnerId and targetLearnerId are required.' };
  }

  const cleanSource = anonLearnerId.trim();
  const cleanTarget = targetLearnerId.trim();

  if (cleanSource === cleanTarget) {
    return { success: false, error: 'Self-merge rejected: source and target learner IDs must be distinct.' };
  }

  if (
    /^student-/i.test(cleanSource) ||
    /^user-/i.test(cleanSource) ||
    /^usr-/i.test(cleanSource) ||
    /^stu-/i.test(cleanSource) ||
    !/^(guest|anon)-[a-zA-Z0-9_-]{8,64}$/.test(cleanSource)
  ) {
    return {
      success: false,
      error: 'Unauthorized source ID: source must be a valid anonymous guest session identifier.'
    };
  }

  if (!isSupabaseConfigured()) {
    return { success: true, message: 'Local/mock progress merged', merged_from: cleanSource, merged_to: cleanTarget };
  }
  try {
    const { data, error } = await supabase.rpc('merge_anonymous_progress', {
      p_anon_learner_id: cleanSource,
      p_target_learner_id: cleanTarget,
      p_session_proof: sessionProof ? sessionProof.trim() : null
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

