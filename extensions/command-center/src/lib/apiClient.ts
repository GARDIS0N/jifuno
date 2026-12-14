/**
 * Typed HTTP client for Jifuno Operations API (/api/ops/*).
 */

import { logOpsEvent } from './logger';

export class OpsApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'OpsApiError';
    this.status = status;
    this.code = code;
  }
}

export interface OpsFetchOptions {
  accessToken: string;
  method?: 'GET' | 'POST' | 'PATCH';
  body?: Record<string, unknown>;
  onSessionExpired?: () => void;
  onSlowResponse?: (slow: boolean) => void;
  timeoutMs?: number;
}

export async function opsFetch<T>(
  apiBaseUrl: string,
  path: string,
  options: OpsFetchOptions
): Promise<T> {
  const cleanBase = apiBaseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${cleanBase}${cleanPath}`;
  const method = options.method ?? 'GET';
  const startedAt = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);
  const slowTimer = options.onSlowResponse
    ? setTimeout(() => options.onSlowResponse?.(true), 2500)
    : null;

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${options.accessToken}`,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const durationMs = Date.now() - startedAt;

    let payload: any = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const code = payload?.code || `HTTP_${response.status}`;
      const message =
        payload?.error ||
        (response.status === 401
          ? 'Your session has expired. Please sign in again.'
          : response.status === 403
            ? 'Access denied: insufficient permissions.'
            : response.status === 429
              ? 'Rate limit exceeded. Please wait before retrying.'
              : `Operations API request failed (${response.status}).`);

      logOpsEvent(response.status >= 500 ? 'error' : 'warn', 'api', `${method} ${cleanPath.split('?')[0]} -> ${code}`, {
        statusCode: response.status,
        durationMs,
      });

      if (response.status === 401 && options.onSessionExpired) {
        options.onSessionExpired();
      }

      throw new OpsApiError(response.status, code, message);
    }

    logOpsEvent('info', 'api', `${method} ${cleanPath.split('?')[0]} OK`, {
      statusCode: response.status,
      durationMs,
    });

    return payload as T;
  } catch (err) {
    if (err instanceof OpsApiError) {
      throw err;
    }
    const durationMs = Date.now() - startedAt;
    if ((err as Error)?.name === 'AbortError') {
      logOpsEvent('error', 'api', `${method} ${cleanPath.split('?')[0]} TIMEOUT`, { statusCode: 408, durationMs });
      throw new OpsApiError(408, 'TIMEOUT', 'Request timed out contacting Jifuno Operations API.');
    }
    logOpsEvent('error', 'api', `${method} ${cleanPath.split('?')[0]} NETWORK_ERROR`, { statusCode: 0, durationMs });
    throw new OpsApiError(
      0,
      'NETWORK_ERROR',
      'Unable to connect to the Jifuno Operations API. Check the backend URL and network connectivity.'
    );
  } finally {
    clearTimeout(timeout);
    if (slowTimer) clearTimeout(slowTimer);
    options.onSlowResponse?.(false);
  }
}
