/**
 * Shared Canonical Application URL Builder for Supabase Edge Functions (Deno).
 *
 * Reads `APP_URL` from Deno.env (or explicit override in tests/dry-runs),
 * strips trailing & duplicate slashes, and fails loudly if missing or pointing
 * to `vercel.app` so production emails never leak preview/Vercel URLs.
 */

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface EdgeBuildAppUrlOptions {
  baseUrl?: string;
  allowLocalFallback?: boolean;
}

function getDenoEnv(key: string): string {
  try {
    const d = (globalThis as any).Deno;
    if (d?.env?.get) return (d.env.get(key) || '').trim();
  } catch {
    // ignore
  }
  if (typeof process !== 'undefined' && process.env?.[key]) {
    return String(process.env[key]).trim();
  }
  return '';
}

export function getEdgeCanonicalAppUrl(options?: EdgeBuildAppUrlOptions): string {
  const raw = (options?.baseUrl ?? getDenoEnv('APP_URL')).replace(/^['"]|['"]$/g, '').trim();
  if (!raw) {
    if (options?.allowLocalFallback) return 'http://localhost:5173';
    throw new Error('[appUrl] APP_URL secret is required for email link generation. Refusing to fall back to vercel.app.');
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`[appUrl] Invalid APP_URL value: "${raw}".`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`[appUrl] APP_URL must use http:// or https:// (received "${parsed.protocol}").`);
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'vercel.app' || host.endsWith('.vercel.app')) {
    throw new Error(`[appUrl] APP_URL must point to the canonical custom domain, not "${host}".`);
  }

  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
}

export function buildAppUrl(
  path: string = '/',
  params?: QueryParams,
  options?: EdgeBuildAppUrlOptions
): string {
  const base = getEdgeCanonicalAppUrl(options);
  const rawPath = String(path || '/').trim();
  const [pathAndQuery, hashPart] = rawPath.split('#');
  const [pathOnly, inlineQuery] = pathAndQuery.split('?');

  const cleanSegments = pathOnly
    .replace(/\\/g, '/')
    .replace(/\/{2,}/g, '/')
    .replace(/^\/+|\/+$/g, '');

  const normalizedPath = cleanSegments ? `/${cleanSegments}` : '';
  const searchParams = new URLSearchParams(inlineQuery || '');
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      const str = String(value).trim();
      if (str.length === 0) continue;
      searchParams.set(key, str);
    }
  }

  const queryStr = searchParams.toString();
  const hashStr = hashPart ? `#${hashPart}` : '';
  return `${base}${normalizedPath}${queryStr ? `?${queryStr}` : ''}${hashStr}`;
}
