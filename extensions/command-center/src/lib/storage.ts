/**
 * Safe extension storage wrapper.
 * Uses chrome.storage.local in extension context, with localStorage fallback
 * for local Vite development and Vitest tests.
 *
 * Security: Never stores service-role keys, passwords, or payment credentials.
 */

import type { CommandCenterConfig } from '../types/ops';

const CONFIG_KEY = 'jifuno_cc_config_v1';

export const DEFAULT_CONFIG: CommandCenterConfig = {
  apiBaseUrl: (import.meta.env?.VITE_JIFUNO_API_URL as string) || 'http://localhost:3000',
  supabaseUrl: (import.meta.env?.VITE_SUPABASE_URL as string) || '',
  supabaseAnonKey: (import.meta.env?.VITE_SUPABASE_ANON_KEY as string) || '',
};

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export async function loadConfig(): Promise<CommandCenterConfig> {
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(CONFIG_KEY);
      const saved = result[CONFIG_KEY] as Partial<CommandCenterConfig> | undefined;
      if (saved && typeof saved === 'object') {
        return {
          apiBaseUrl: (saved.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl).replace(/\/+$/, ''),
          supabaseUrl: (saved.supabaseUrl || DEFAULT_CONFIG.supabaseUrl).trim(),
          supabaseAnonKey: (saved.supabaseAnonKey || DEFAULT_CONFIG.supabaseAnonKey).trim(),
        };
      }
    } else if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<CommandCenterConfig>;
        return {
          apiBaseUrl: (saved.apiBaseUrl || DEFAULT_CONFIG.apiBaseUrl).replace(/\/+$/, ''),
          supabaseUrl: (saved.supabaseUrl || DEFAULT_CONFIG.supabaseUrl).trim(),
          supabaseAnonKey: (saved.supabaseAnonKey || DEFAULT_CONFIG.supabaseAnonKey).trim(),
        };
      }
    }
  } catch {
    // Fall back to defaults
  }
  return { ...DEFAULT_CONFIG };
}

export async function saveConfig(config: CommandCenterConfig): Promise<void> {
  const sanitized: CommandCenterConfig = {
    apiBaseUrl: config.apiBaseUrl.trim().replace(/\/+$/, ''),
    supabaseUrl: config.supabaseUrl.trim().replace(/\/+$/, ''),
    supabaseAnonKey: config.supabaseAnonKey.trim(),
  };

  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [CONFIG_KEY]: sanitized });
  } else if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(sanitized));
  }
}
