/**
 * Typed HTTP client for Jifuno Operations API (/api/ops/*).
 */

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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${options.accessToken}`,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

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

      if (response.status === 401 && options.onSessionExpired) {
        options.onSessionExpired();
      }

      throw new OpsApiError(response.status, code, message);
    }

    return payload as T;
  } catch (err) {
    if (err instanceof OpsApiError) {
      throw err;
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new OpsApiError(408, 'TIMEOUT', 'Request timed out contacting Jifuno Operations API.');
    }
    throw new OpsApiError(
      0,
      'NETWORK_ERROR',
      'Unable to connect to the Jifuno Operations API. Check the backend URL and network connectivity.'
    );
  } finally {
    clearTimeout(timeout);
  }
}
