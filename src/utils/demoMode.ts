/**
 * Client-Side Demo Mode Flag
 *
 * Uses a build-time constant (__JIFUNO_DEMO_MODE__ / import.meta.env.VITE_DEMO_MODE,
 * defined in vite.config.ts) so the production bundler dead-code-eliminates all
 * demo accounts, sample users, and demo emails from the production bundle.
 * Keeps demo mode working in local Vite development and Node/tsx test runs.
 */

declare const __JIFUNO_DEMO_MODE__: boolean | undefined;

export const isDemoMode = (): boolean =>
  typeof __JIFUNO_DEMO_MODE__ === 'boolean'
    ? __JIFUNO_DEMO_MODE__
    : Boolean(
        (typeof import.meta !== 'undefined' &&
          (import.meta.env?.DEV ||
            import.meta.env?.VITE_DEMO_MODE === 'true' ||
            import.meta.env?.VITE_ENABLE_DEMO === 'true')) ||
          (typeof process !== 'undefined' &&
            (process.env?.VITE_DEMO_MODE === 'true' ||
              process.env?.VITE_ENABLE_DEMO === 'true' ||
              process.env?.ALLOW_DEMO_ACCOUNTS === 'true'))
      );

export const DEMO_MODE_ENABLED: boolean =
  typeof __JIFUNO_DEMO_MODE__ === 'boolean'
    ? __JIFUNO_DEMO_MODE__
    : isDemoMode();
