/**
 * Bounded Post-Deployment Dynamic Import / Chunk Load Recovery
 *
 * When a new deployment replaces hashed Vite JS/CSS chunks while a browser tab
 * holds an older entry script, dynamic imports fail with errors such as:
 *   "TypeError: Failed to fetch dynamically imported module: .../assets/App-*.js"
 *
 * This module performs at most ONE automatic page reload within a 30-second
 * cooldown window (tracked in sessionStorage) so users seamlessly receive the
 * latest build without ever entering an infinite reload loop.
 */

import React from 'react';

export const CHUNK_RECOVERY_STORAGE_KEY = 'jifuno_chunk_recovery_ts';
export const CHUNK_RECOVERY_COOLDOWN_MS = 30_000;

const CHUNK_ERROR_PATTERNS: RegExp[] = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /loading chunk [\w-]+ failed/i,
  /loading css chunk [\w-]+ failed/i,
  /chunkloaderror/i,
  /unable to preload css/i
];

export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const name = typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  const message =
    typeof err === 'string'
      ? err
      : typeof err === 'object' && 'message' in err
      ? String((err as { message?: unknown }).message || '')
      : String(err);

  const combined = `${name} ${message}`;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(combined));
}

export interface ChunkRecoveryOptions {
  now?: number;
  cooldownMs?: number;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  reload?: () => void;
}

export interface ChunkRecoveryResult {
  recovered: boolean;
  reason: 'reloaded' | 'not-chunk-error' | 'cooldown' | 'no-reload-fn';
}

/**
 * Attempts a single bounded reload when a dynamic-import chunk fails to load.
 * Never reloads more than once within `cooldownMs` (default 30s).
 */
export function attemptChunkRecovery(
  err: unknown,
  options: ChunkRecoveryOptions = {}
): ChunkRecoveryResult {
  if (!isChunkLoadError(err)) {
    return { recovered: false, reason: 'not-chunk-error' };
  }

  const now = options.now ?? Date.now();
  const cooldownMs = options.cooldownMs ?? CHUNK_RECOVERY_COOLDOWN_MS;
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== 'undefined'
      ? window.sessionStorage
      : null;
  const reload =
    options.reload ??
    (typeof window !== 'undefined' && typeof window.location?.reload === 'function'
      ? () => window.location.reload()
      : undefined);

  if (!reload) {
    return { recovered: false, reason: 'no-reload-fn' };
  }

  try {
    const rawLast = storage?.getItem(CHUNK_RECOVERY_STORAGE_KEY);
    if (rawLast) {
      const lastTs = Number(rawLast);
      if (Number.isFinite(lastTs) && now - lastTs < cooldownMs) {
        return { recovered: false, reason: 'cooldown' };
      }
    }
    storage?.setItem(CHUNK_RECOVERY_STORAGE_KEY, String(now));
  } catch {
    // If sessionStorage is unavailable (e.g. strict privacy mode), avoid looping
    return { recovered: false, reason: 'cooldown' };
  }

  reload();
  return { recovered: true, reason: 'reloaded' };
}

/**
 * Executes a dynamic import with bounded stale-chunk recovery.
 */
export async function retryDynamicImport<T>(
  importer: () => Promise<T>,
  options?: ChunkRecoveryOptions
): Promise<T> {
  try {
    return await importer();
  } catch (err) {
    const result = attemptChunkRecovery(err, options);
    if (result.recovered) {
      // Keep Suspense pending briefly while the browser reloads
      return await new Promise<T>(() => {});
    }
    throw err;
  }
}

/**
 * Wraps React.lazy() so stale-chunk failures trigger bounded recovery before
 * propagating to an ErrorBoundary.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options?: ChunkRecoveryOptions
): React.LazyExoticComponent<T> {
  return React.lazy(() => retryDynamicImport(importer, options));
}

let listenersInstalled = false;

/**
 * Installs Vite's built-in `vite:preloadError` listener so stale CSS/JS preloads
 * recover automatically with the same 30-second loop guard.
 */
export function installGlobalChunkRecoveryListeners(options?: ChunkRecoveryOptions): void {
  if (typeof window === 'undefined' || listenersInstalled) return;
  listenersInstalled = true;

  window.addEventListener('vite:preloadError', (event: Event) => {
    const payload =
      (event as Event & { payload?: unknown }).payload ??
      (event as CustomEvent).detail ??
      event;
    const result = attemptChunkRecovery(payload, options);
    if (result.recovered && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
  });
}
