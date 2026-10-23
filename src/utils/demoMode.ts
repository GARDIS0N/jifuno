/**
 * Client-Side Demo Mode Flag
 * Enabled in Vite local development or when explicitly enabled via VITE_ENABLE_DEMO='true'.
 * In production builds, hides 1-Tap demo accounts and forces real sign-in / onboarding.
 */

export const DEMO_MODE_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO === 'true';
