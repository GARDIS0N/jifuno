/**
 * Canonical Application URL Builder & Safe Deep-Link (`returnTo`) Utilities
 *
 * Single source of truth for generating links in emails, auth redirects, and share flows:
 * - Reads `APP_URL` (server / Node) or `VITE_APP_URL` (browser Vite bundle).
 * - Normalizes trailing and duplicate slashes.
 * - Fails loudly in production if the canonical URL is missing or points to `vercel.app`.
 * - Validates `returnTo` destinations to prevent open redirects (`https://evil.com`, `//evil.com`, etc.).
 */

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface BuildAppUrlOptions {
  /** Explicit env override (primarily for tests / dry-run rendering). */
  env?: Record<string, string | undefined>;
  /** Explicit production flag override (primarily for tests). */
  isProd?: boolean;
  /** Explicit base URL override (still validated for trailing slashes & vercel.app in prod). */
  baseUrl?: string;
}

const DEV_FALLBACK_URL = 'https://jifuno.ke';
const PENDING_RETURN_TO_KEY = 'jifuno_pending_return_to';

function detectIsProduction(options?: BuildAppUrlOptions): boolean {
  if (typeof options?.isProd === 'boolean') return options.isProd;
  const envObj = options?.env ?? (typeof process !== 'undefined' ? process.env : undefined);
  if (envObj?.NODE_ENV === 'production' || envObj?.VERCEL_ENV === 'production') {
    return true;
  }
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.PROD === true) {
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function readRawCanonicalEnv(options?: BuildAppUrlOptions): string {
  if (typeof options?.baseUrl === 'string') return options.baseUrl.trim();

  if (options?.env) {
    return (options.env.APP_URL || options.env.VITE_APP_URL || '').trim();
  }

  // Browser / Vite env
  try {
    const viteVal = typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_APP_URL : undefined;
    if (typeof viteVal === 'string' && viteVal.trim()) return viteVal.trim();
  } catch {
    // ignore
  }

  // Node / Server env
  if (typeof process !== 'undefined' && process.env) {
    const nodeVal = process.env.APP_URL || process.env.VITE_APP_URL || '';
    if (nodeVal.trim()) return nodeVal.trim();
  }

  return '';
}

function isVercelAppHost(url: URL): boolean {
  return url.hostname.toLowerCase().endsWith('.vercel.app') || url.hostname.toLowerCase() === 'vercel.app';
}

/**
 * Resolves and validates the canonical application base URL (without trailing slash).
 * Fails loudly in production if `APP_URL` / `VITE_APP_URL` is missing or points to `vercel.app`.
 */
export function getCanonicalAppUrl(options?: BuildAppUrlOptions): string {
  const isProd = detectIsProduction(options);
  const raw = readRawCanonicalEnv(options).replace(/^['"]|['"]$/g, '').trim();

  if (!raw) {
    if (isProd) {
      throw new Error(
        '[appUrl] APP_URL (or VITE_APP_URL in browser) must be configured in production. Refusing to fall back to vercel.app.'
      );
    }
    if (
      !options?.env &&
      typeof window !== 'undefined' &&
      window.location?.origin &&
      /^https?:\/\//i.test(window.location.origin)
    ) {
      return window.location.origin.replace(/\/+$/, '');
    }
    return DEV_FALLBACK_URL;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`[appUrl] Invalid APP_URL value: "${raw}". Expected an http(s) URL.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`[appUrl] APP_URL must use http:// or https:// (received "${parsed.protocol}").`);
  }

  if (isProd && isVercelAppHost(parsed)) {
    throw new Error(
      `[appUrl] APP_URL must point to the canonical custom domain in production, not "${parsed.hostname}".`
    );
  }

  // Strip trailing slashes and preserve origin + any base pathname without trailing slash
  const basePath = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.origin}${basePath}`;
}

/**
 * Builds a canonical absolute URL for Jifuno emails, auth redirects, and share links.
 * Removes duplicate slashes and cleanly encodes query parameters.
 */
export function buildAppUrl(
  path: string = '/',
  params?: QueryParams,
  options?: BuildAppUrlOptions
): string {
  const base = getCanonicalAppUrl(options);

  // Split path from any inline query/hash if caller passed one
  const rawPath = String(path || '/').trim();
  const [pathAndQuery, hashPart] = rawPath.split('#');
  const [pathOnly, inlineQuery] = pathAndQuery.split('?');

  // Collapse duplicate slashes and ensure leading slash when non-empty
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

const AUTH_LOOP_PATHS = new Set(['/login', '/signup', '/register', '/admin/login']);

/**
 * Validates and normalizes an in-app `returnTo` path.
 * Returns null for any external URL, protocol-relative URL (`//evil.com`),
 * backslash bypass (`/\evil.com`), dangerous scheme (`javascript:`, `data:`),
 * encoded slash bypass (`/%2fevil.com`), control characters, or auth-loop paths.
 */
export function sanitizeReturnTo(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject control characters, whitespace inside URL, and backslashes
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return null;

  // Must start with a single leading slash (reject http://, https://, javascript:, //evil.com)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;

  // Reject encoded slash/backslash tricks right after leading slash (e.g. /%2f, /%5c)
  if (/^\/%(?:2f|5c)/i.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'https://jifuno.internal');
  } catch {
    return null;
  }

  // Ensure origin did not escape the dummy internal host
  if (parsed.origin !== 'https://jifuno.internal') return null;

  // Normalize duplicate slashes in pathname
  const cleanPath = parsed.pathname.replace(/\/{2,}/g, '/');
  if (!cleanPath.startsWith('/') || cleanPath.startsWith('//')) return null;

  // Avoid redirecting back into login/signup loops or bare root without params
  const lowerPath = cleanPath.toLowerCase().replace(/\/+$/, '') || '/';
  if (AUTH_LOOP_PATHS.has(lowerPath)) return null;
  if (lowerPath === '/' && !parsed.search && !parsed.hash) return null;

  return `${cleanPath}${parsed.search}${parsed.hash}`;
}

export function isSafeReturnTo(raw: string | null | undefined): boolean {
  return sanitizeReturnTo(raw) !== null;
}

export interface ParsedDeepLink {
  kind: 'LESSON' | 'PARENT_REPORTS' | 'ADMIN' | 'LEARN' | 'BILLING' | 'REFERRAL' | 'OTHER';
  path: string;
  missionId?: string;
  learnerId?: string;
  week?: string;
  referralCode?: string;
  tab?: string;
  mode?: string;
}

export function parseDeepLinkTarget(rawPath: string | null | undefined): ParsedDeepLink | null {
  const safe = sanitizeReturnTo(rawPath);
  if (!safe) return null;

  const url = new URL(safe, 'https://jifuno.internal');
  const pathname = url.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const params = url.searchParams;

  const refCode = params.get('ref') || undefined;
  const missionParam = params.get('mission') || params.get('lesson') || params.get('quiz') || undefined;

  const lessonMatch = url.pathname.match(/^\/(?:lesson|quiz|mission)\/([^/?#]+)/i);
  if (lessonMatch?.[1] || missionParam) {
    return {
      kind: 'LESSON',
      path: safe,
      missionId: decodeURIComponent(lessonMatch?.[1] || missionParam || ''),
      referralCode: refCode
    };
  }

  if (pathname === '/parent' || pathname.startsWith('/parent/')) {
    return {
      kind: 'PARENT_REPORTS',
      path: safe,
      learnerId: params.get('learner') || undefined,
      week: params.get('week') || undefined,
      tab: params.get('tab') || undefined
    };
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return {
      kind: 'ADMIN',
      path: safe,
      tab: params.get('tab') || undefined,
      mode: params.get('mode') || undefined
    };
  }

  if (pathname === '/billing' || pathname.startsWith('/billing/') || pathname === '/payments') {
    return {
      kind: 'BILLING',
      path: safe,
      tab: params.get('tab') || undefined
    };
  }

  if (pathname === '/learn' || pathname.startsWith('/learn/')) {
    return {
      kind: 'LEARN',
      path: safe,
      referralCode: refCode
    };
  }

  if (refCode) {
    return {
      kind: 'REFERRAL',
      path: safe,
      referralCode: refCode
    };
  }

  return { kind: 'OTHER', path: safe };
}

export function savePendingReturnTo(raw: string | null | undefined): string | null {
  const safe = sanitizeReturnTo(raw);
  if (!safe) return null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(PENDING_RETURN_TO_KEY, safe);
    }
  } catch {
    // sessionStorage unavailable
  }
  return safe;
}

export function peekPendingReturnTo(): string | null {
  try {
    if (typeof window !== 'undefined') {
      const urlReturnTo = new URLSearchParams(window.location.search).get('returnTo');
      const safeUrl = sanitizeReturnTo(urlReturnTo);
      if (safeUrl) return safeUrl;
      if (window.sessionStorage) {
        return sanitizeReturnTo(window.sessionStorage.getItem(PENDING_RETURN_TO_KEY));
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function consumePendingReturnTo(): string | null {
  const target = peekPendingReturnTo();
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(PENDING_RETURN_TO_KEY);
    }
  } catch {
    // ignore
  }
  return target;
}

/**
 * Captures the current browser URL (pathname + search + hash) as a validated `returnTo`
 * if it represents a meaningful in-app deep link.
 */
export function captureCurrentDeepLink(): string | null {
  if (typeof window === 'undefined' || !window.location) return null;
  const params = new URLSearchParams(window.location.search);
  const explicitReturnTo = sanitizeReturnTo(params.get('returnTo'));
  if (explicitReturnTo) {
    return savePendingReturnTo(explicitReturnTo);
  }
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  return savePendingReturnTo(current);
}

const DIRECT_USER_AUTH_PATHS = new Set(['/login', '/signup', '/register']);

/**
 * Returns true when the browser URL explicitly targets the user authentication route
 * (`/login`, `/signup`, `/register`), excluding `/admin/login`.
 */
export function isDirectAuthRoute(pathname: string, hash = ''): boolean {
  const cleanPath = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (cleanPath === '/admin/login' || cleanPath.startsWith('/admin/login/')) return false;
  if (DIRECT_USER_AUTH_PATHS.has(cleanPath)) return true;

  const cleanHash = (hash || '').trim().toLowerCase().split('?')[0].replace(/\/+$/, '');
  return cleanHash === '#login' || cleanHash === '#signup' || cleanHash === '#register';
}

export interface UnauthenticatedRouteInput {
  pathname: string;
  search?: string;
  hash?: string;
  isReturningUser: boolean;
  hasPersistedProfile: boolean;
  hasLegalDoc: boolean;
  pendingReturnTo?: string | null;
}

export interface UnauthenticatedRouteDecision {
  view: 'LOGIN' | 'ONBOARDING' | 'DASHBOARD';
  sanitizedReturnTo: string | null;
  normalizeLoginUrl: boolean;
}

/**
 * Deterministic route resolution for initial load & initApp() when no active
 * Supabase session or admin route applies.
 *
 * Guarantees:
 * - Explicit `/login` (or `/signup`, `/register`) ALWAYS renders `LOGIN` for
 *   unauthenticated visitors even when guest onboarding is incomplete.
 * - Valid internal `returnTo` destinations (e.g. `/dashboard`) are preserved.
 * - External/invalid `returnTo` values are stripped (`normalizeLoginUrl: true`)
 *   to prevent open redirects.
 * - Returning users with an active persisted profile go to `DASHBOARD` and clean
 *   `/login` out of the URL.
 */
export function resolveUnauthenticatedRoute(
  input: UnauthenticatedRouteInput
): UnauthenticatedRouteDecision {
  if (input.hasLegalDoc) {
    return { view: 'ONBOARDING', sanitizedReturnTo: null, normalizeLoginUrl: false };
  }

  const params = new URLSearchParams(input.search || '');
  const rawReturnToParam = params.get('returnTo');
  const safeUrlReturnTo = sanitizeReturnTo(rawReturnToParam);
  const safePendingReturnTo = sanitizeReturnTo(input.pendingReturnTo);
  const currentUrl = `${input.pathname || '/'}${input.search || ''}${input.hash || ''}`;
  const safeCurrentDeepLink = sanitizeReturnTo(currentUrl);
  const directAuth = isDirectAuthRoute(input.pathname, input.hash);

  if (input.isReturningUser && input.hasPersistedProfile) {
    return {
      view: 'DASHBOARD',
      sanitizedReturnTo: safeUrlReturnTo || safePendingReturnTo || safeCurrentDeepLink,
      normalizeLoginUrl: directAuth
    };
  }

  if (directAuth) {
    return {
      view: 'LOGIN',
      sanitizedReturnTo: safeUrlReturnTo || safePendingReturnTo,
      normalizeLoginUrl: Boolean(rawReturnToParam && !safeUrlReturnTo)
    };
  }

  if (input.isReturningUser) {
    return {
      view: 'LOGIN',
      sanitizedReturnTo: safeUrlReturnTo || safeCurrentDeepLink || safePendingReturnTo,
      normalizeLoginUrl: true
    };
  }

  const deepLink = safeUrlReturnTo || safeCurrentDeepLink || safePendingReturnTo;
  if (deepLink && !deepLink.includes('ref=')) {
    return {
      view: 'LOGIN',
      sanitizedReturnTo: deepLink,
      normalizeLoginUrl: true
    };
  }

  return { view: 'ONBOARDING', sanitizedReturnTo: null, normalizeLoginUrl: false };
}
