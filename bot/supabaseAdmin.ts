import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-Side Supabase Admin Client
 * Exclusively uses SUPABASE_SERVICE_ROLE_KEY to bypass Row Level Security
 * for telegram_subscribers and telegram_polls tables.
 * 
 * NEVER expose this client, URL, or service-role key to browser bundles or VITE_ variables.
 */

function getAdminUrl(): string {
  if (typeof process !== 'undefined') {
    return (process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL || '').trim();
  }
  return '';
}

function getServiceRoleKey(): string {
  if (typeof process !== 'undefined') {
    return (process.env?.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  }
  return '';
}

export function isSupabaseAdminConfigured(): boolean {
  const url = getAdminUrl();
  const key = getServiceRoleKey();
  return Boolean(
    url &&
    /^https?:\/\/[a-z0-9.-]+/i.test(url) &&
    !url.includes('your-project') &&
    key &&
    !key.includes('your-key') &&
    key.length > 20
  );
}

let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  const url = getAdminUrl();
  const key = getServiceRoleKey();
  cachedAdminClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  return cachedAdminClient;
}

export function setSupabaseAdminClient(client: SupabaseClient | null): void {
  cachedAdminClient = client;
}
