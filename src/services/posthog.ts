/**
 * Jifuno PostHog Analytics Integration
 * 
 * Configured with strict privacy defaults for Kenyan CBE learners (Grades 3–6)
 * in accordance with the Kenya Data Protection Act 2019 and COPPA standards:
 * - Disabled autocapture to prevent recording form inputs, child names, or parent PINs/phones
 * - Strict session replay masking: maskAllInputs = true, maskTextSelector = '*'
 * - Graceful no-op when VITE_POSTHOG_KEY is not configured (offline / local dev tolerance)
 * - Safe identify and reset methods
 */
import posthog, { PostHog } from 'posthog-js';

const rawKey = (
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_POSTHOG_KEY) ||
  (typeof process !== 'undefined' ? process.env?.VITE_POSTHOG_KEY : '') ||
  ''
);
const POSTHOG_KEY = (typeof rawKey === 'string' ? rawKey : '').trim().replace(/^['"]|['"]$/g, '');

const rawHost = (
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_POSTHOG_HOST) ||
  (typeof process !== 'undefined' ? process.env?.VITE_POSTHOG_HOST : '') ||
  'https://us.i.posthog.com'
);
const POSTHOG_HOST = (typeof rawHost === 'string' && rawHost.trim() ? rawHost.trim() : 'https://us.i.posthog.com').replace(/^['"]|['"]$/g, '');

let isPostHogInitialized = false;

export function isPostHogConfigured(): boolean {
  return Boolean(
    POSTHOG_KEY &&
    POSTHOG_KEY.startsWith('phc_') &&
    !POSTHOG_KEY.includes('your-key') &&
    POSTHOG_KEY.length > 10
  );
}

export function initPostHog(): PostHog | null {
  if (typeof window === 'undefined') return null;
  if (isPostHogInitialized) return posthog;

  if (!isPostHogConfigured()) {
    return null;
  }

  try {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      autocapture: false, // Strict child privacy: no automated click/keystroke recording
      capture_pageview: true,
      capture_pageleave: true,
      persistence: 'localStorage+cookie',
      person_profiles: 'identified_only',
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*' // Mask all on-screen text in recordings for student privacy
      }
    });
    isPostHogInitialized = true;
    return posthog;
  } catch (err) {
    console.warn('[PostHog] Initialization error:', err);
    return null;
  }
}

/**
 * Capture a custom event in PostHog if configured.
 * Automatically sanitizes properties to prevent accidental PII leakage.
 */
export function capturePostHogEvent(
  event: string,
  properties: Record<string, any> = {}
): void {
  if (!isPostHogInitialized || !isPostHogConfigured()) return;
  try {
    const sanitized: Record<string, any> = {};
    for (const [k, v] of Object.entries(properties)) {
      if (/password|pin|phone|secret|token|email/i.test(k)) continue;
      sanitized[k] = v;
    }
    posthog.capture(event, sanitized);
  } catch (_) {}
}

/**
 * Identify a logged-in learner or parent with non-sensitive metadata.
 */
export function identifyPostHogUser(
  userId: string,
  traits: { role?: string; gradeId?: string } = {}
): void {
  if (!isPostHogInitialized || !isPostHogConfigured()) return;
  try {
    posthog.identify(userId, {
      role: traits.role || 'student',
      gradeId: traits.gradeId || undefined
    });
  } catch (_) {}
}

/**
 * Reset user identity upon logout.
 */
export function resetPostHogUser(): void {
  if (!isPostHogInitialized || !isPostHogConfigured()) return;
  try {
    posthog.reset();
  } catch (_) {}
}

export { posthog };
