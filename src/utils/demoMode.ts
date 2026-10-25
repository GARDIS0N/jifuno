/**
 * Client-Side Demo Mode Flag
 * Enabled in Vite local development or when explicitly enabled via VITE_ENABLE_DEMO='true'.
 * In production builds, hides 1-Tap demo accounts and forces real sign-in / onboarding.
 */

export const isDemoMode = (): boolean =>
  Boolean(
    (typeof import.meta !== 'undefined' && import.meta.env?.DEV) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENABLE_DEMO === 'true') ||
    (typeof process !== 'undefined' && (process.env?.VITE_ENABLE_DEMO === 'true' || process.env?.ALLOW_DEMO_ACCOUNTS === 'true'))
  );

export const DEMO_MODE_ENABLED: boolean = isDemoMode();
