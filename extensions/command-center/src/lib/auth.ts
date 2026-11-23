/**
 * Jifuno Command Center — Extension Authentication Client
 *
 * Security invariants:
 * - Uses ONLY the public Supabase anon key (never service-role keys).
 * - Immediately verifies team membership server-side via GET /api/ops/session.
 * - Regular authenticated Jifuno learners are signed out immediately on 403.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CommandCenterConfig, OpsSessionResponse } from '../types/ops';
import { OpsApiError, opsFetch } from './apiClient';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getExtensionSupabaseClient(config: CommandCenterConfig): SupabaseClient | null {
  const url = config.supabaseUrl.trim();
  const anonKey = config.supabaseAnonKey.trim();
  if (!url || !anonKey || !/^https?:\/\//i.test(url)) {
    return null;
  }

  const cacheKey = `${url}::${anonKey}`;
  if (cachedClient && cachedKey === cacheKey) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'jifuno-command-center-auth',
    },
  });
  cachedKey = cacheKey;
  return cachedClient;
}

export interface VerifiedAuthState {
  accessToken: string;
  expiresAt: number | null;
  session: OpsSessionResponse;
}

export type AuthAttemptResult =
  | { ok: true; state: VerifiedAuthState }
  | { ok: false; code: 'CONFIG_MISSING' | 'INVALID_CREDENTIALS' | 'UNAUTHORIZED_TEAM' | 'SESSION_EXPIRED' | 'NETWORK_ERROR'; message: string };

export async function signInAndVerifyTeam(
  config: CommandCenterConfig,
  email: string,
  password: string
): Promise<AuthAttemptResult> {
  const supabase = getExtensionSupabaseClient(config);
  if (!supabase) {
    return {
      ok: false,
      code: 'CONFIG_MISSING',
      message: 'Supabase URL and Public Anon Key must be configured before signing in.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.session?.access_token) {
    return {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: error?.message || 'Invalid email or password.',
    };
  }

  const accessToken = data.session.access_token;
  const expiresAt = data.session.expires_at ? data.session.expires_at * 1000 : null;

  try {
    const verified = await opsFetch<OpsSessionResponse>(config.apiBaseUrl, '/api/ops/session', {
      accessToken,
    });
    return {
      ok: true,
      state: { accessToken, expiresAt, session: verified },
    };
  } catch (err) {
    // Immediately revoke local session if user is not an authorized Jifuno team member
    await supabase.auth.signOut().catch(() => {});

    if (err instanceof OpsApiError) {
      if (err.status === 403) {
        return {
          ok: false,
          code: 'UNAUTHORIZED_TEAM',
          message:
            'Access denied. Your account is not an authorized Jifuno operations team member. Regular learner accounts cannot access Command Center.',
        };
      }
      if (err.status === 401) {
        return {
          ok: false,
          code: 'SESSION_EXPIRED',
          message: 'Session could not be verified by the Jifuno backend. Please sign in again.',
        };
      }
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: err.message,
      };
    }

    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the Jifuno Operations API to verify team membership.',
    };
  }
}

export async function restoreAndVerifySession(
  config: CommandCenterConfig
): Promise<VerifiedAuthState | null> {
  const supabase = getExtensionSupabaseClient(config);
  if (!supabase) return null;

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;

  const expiresAt = data.session?.expires_at ? data.session.expires_at * 1000 : null;
  if (expiresAt && expiresAt <= Date.now()) {
    await supabase.auth.signOut().catch(() => {});
    return null;
  }

  try {
    const verified = await opsFetch<OpsSessionResponse>(config.apiBaseUrl, '/api/ops/session', {
      accessToken: token,
    });
    return { accessToken: token, expiresAt, session: verified };
  } catch {
    await supabase.auth.signOut().catch(() => {});
    return null;
  }
}

export async function signOutCommandCenter(config: CommandCenterConfig): Promise<void> {
  const supabase = getExtensionSupabaseClient(config);
  if (supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
}
