/**
 * Android Trusted Web Activity (TWA) Shell Detection & Google Play Compliance
 *
 * Rules (Google Play Families & Payments Policy):
 * - If running inside Google Play TWA shell:
 *   1. Hide all M-Pesa forms, phone inputs, STK push triggers, and external billing links.
 *   2. Do not steer users to external payment websites or mention lower off-store pricing.
 *   3. Expose Digital Goods API integration hook for Play Billing.
 * - On open web and installed desktop/mobile PWA:
 *   Keep standard M-Pesa Daraja payment options active.
 */

const TWA_STORAGE_KEY = 'jifuno_is_twa_session';

export function isTwaEnvironment(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    // 1. Session storage cache (maintains detection across in-app navigations)
    if (sessionStorage.getItem(TWA_STORAGE_KEY) === 'true') {
      return true;
    }

    // 2. Query parameter check (e.g., Bubblewrap start_url /?source=twa)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('source') === 'twa' || urlParams.get('platform') === 'android_twa') {
      sessionStorage.setItem(TWA_STORAGE_KEY, 'true');
      return true;
    }

    // 3. Document referrer check for Android application origin
    if (document.referrer && document.referrer.startsWith('android-app://')) {
      sessionStorage.setItem(TWA_STORAGE_KEY, 'true');
      return true;
    }
  } catch (_) {
    // Ignore storage/url parsing errors in constrained environments
  }

  return false;
}

/**
 * Generates the canonical referral sharing URL using the custom domain.
 */
export function getReferralShareUrl(referralCode: string): string {
  const base =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_URL) ||
    'https://jifuno.ke';
  return `${base}/?ref=${encodeURIComponent(referralCode.trim())}`;
}

/**
 * Digital Goods API hook for Google Play Billing in Trusted Web Activities (TWA).
 *
 * NOTE: Kenya is not eligible for Google Play Alternative Billing.
 * Digital subscriptions inside the Android app must use Google Play Billing.
 * Product IDs must NOT be guessed until configured in Google Play Console.
 */
export async function getPlayBillingDigitalGoodsService(): Promise<any | null> {
  if (typeof window === 'undefined') return null;

  try {
    // Check W3C Digital Goods API support (Chromium/Android TWA)
    const nav: any = window.navigator;
    if ('getDigitalGoodsService' in nav && typeof nav.getDigitalGoodsService === 'function') {
      // In a real TWA shell with Play Billing enabled in twa-manifest.json:
      // return await nav.getDigitalGoodsService('https://play.google.com/billing');
      return null; // TODO: Activate once in-app subscription SKUs are created in Google Play Console
    }
  } catch (err) {
    console.warn('[Play Billing] Digital Goods service lookup warning:', err);
  }

  return null;
}
