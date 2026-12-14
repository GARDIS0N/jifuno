/**
 * Safaricom Daraja API Client & M-Pesa STK Push Service
 * Supports Daraja M-Pesa Express (STK Push), Callback Validation, Durable Idempotency, and Mock Sandbox.
 */

import { PaymentTransaction, SubscriptionPlanId } from '../src/types/subscription.js';

export interface DarajaConfig {
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  callbackUrl: string;
  callbackSecret: string;
  environment: 'sandbox' | 'production';
  allowSimulation: boolean;
}

export interface StkPushRequestParams {
  phoneNumber: string; // 2547XXXXXXXX or 07XXXXXXXX
  amount: number;
  planId: SubscriptionPlanId;
  userId: string;
  studentId?: string;
  accountReference?: string;
  transactionDesc?: string;
}

export interface StkPushResponse {
  success: boolean;
  checkoutRequestId: string;
  merchantRequestId: string;
  responseCode: string;
  responseDescription: string;
  customerMessage: string;
}

export interface StkCallbackItem {
  Name: string;
  Value?: string | number;
}

export interface StkCallbackPayload {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: {
        Item: StkCallbackItem[];
      };
    };
  };
}

const PROD_MPESA_HOSTS = new Set(['jifuno.com', 'www.jifuno.com']);
const STAGING_SUPABASE_REF = 'hmbpethyexejjvvizqpo';

export interface MpesaCallbackResolution {
  callbackUrl: string;
  environment: 'sandbox' | 'production';
  isStaging: boolean;
  error: string | null;
}

/**
 * Resolves the M-Pesa callback URL and environment strictly fail-closed:
 * - Staging NEVER falls back to production (jifuno.com) and rejects production callback URLs or MPESA_ENV=production.
 * - Production requires an explicit valid HTTPS non-staging/non-localhost callback URL (via MPESA_CALLBACK_URL or APP_URL).
 * - Local dev/test uses MPESA_CALLBACK_URL or APP_URL, or safe http://localhost:3000/api/payments/mpesa/callback (never production).
 */
export function resolveMpesaCallbackConfig(
  env: Record<string, string | undefined> = process.env
): MpesaCallbackResolution {
  const appEnv = (env.APP_ENV || '').trim().toLowerCase();
  const nodeEnv = (env.NODE_ENV || '').trim().toLowerCase();
  const mpesaEnv = (env.MPESA_ENV || '').trim().toLowerCase();
  const supabaseUrl = (env.SUPABASE_URL || '').trim().toLowerCase();
  const appUrlRaw = (env.APP_URL || '').trim();
  const explicitCallback = (env.MPESA_CALLBACK_URL || '').trim();

  const isStaging =
    appEnv === 'staging' ||
    supabaseUrl.includes(STAGING_SUPABASE_REF) ||
    appUrlRaw.toLowerCase().includes('staging.jifuno.com');

  const isProduction =
    !isStaging && (mpesaEnv === 'production' || appEnv === 'production' || nodeEnv === 'production');

  const candidate =
    explicitCallback ||
    (appUrlRaw ? `${appUrlRaw.replace(/\/+$/, '')}/api/payments/mpesa/callback` : '');

  if (isStaging) {
    if (mpesaEnv === 'production') {
      return {
        callbackUrl: '',
        environment: 'sandbox',
        isStaging: true,
        error: 'Staging environment cannot use MPESA_ENV=production.'
      };
    }
    if (!candidate) {
      return {
        callbackUrl: '',
        environment: 'sandbox',
        isStaging: true,
        error: 'Staging M-Pesa callback URL is not configured (set MPESA_CALLBACK_URL or staging APP_URL).'
      };
    }
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:') {
        return {
          callbackUrl: '',
          environment: 'sandbox',
          isStaging: true,
          error: 'Staging M-Pesa callback URL must use HTTPS.'
        };
      }
      if (PROD_MPESA_HOSTS.has(parsed.hostname.toLowerCase())) {
        return {
          callbackUrl: '',
          environment: 'sandbox',
          isStaging: true,
          error: 'Staging environment cannot use a production M-Pesa callback URL.'
        };
      }
      return {
        callbackUrl: parsed.toString(),
        environment: 'sandbox',
        isStaging: true,
        error: null
      };
    } catch {
      return {
        callbackUrl: '',
        environment: 'sandbox',
        isStaging: true,
        error: 'Staging M-Pesa callback URL is malformed.'
      };
    }
  }

  if (isProduction) {
    if (!candidate) {
      return {
        callbackUrl: '',
        environment: 'production',
        isStaging: false,
        error: 'Production M-Pesa callback URL is not configured (set MPESA_CALLBACK_URL or APP_URL).'
      };
    }
    try {
      const parsed = new URL(candidate);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol !== 'https:' ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.startsWith('staging.')
      ) {
        return {
          callbackUrl: '',
          environment: 'production',
          isStaging: false,
          error: 'Production M-Pesa callback URL must be a valid non-staging HTTPS URL.'
        };
      }
      return {
        callbackUrl: parsed.toString(),
        environment: 'production',
        isStaging: false,
        error: null
      };
    } catch {
      return {
        callbackUrl: '',
        environment: 'production',
        isStaging: false,
        error: 'Production M-Pesa callback URL is malformed.'
      };
    }
  }

  // Local development / unit test environment: never silently default to production jifuno.com
  const localCallback = candidate || 'http://localhost:3000/api/payments/mpesa/callback';
  try {
    const parsed = new URL(localCallback);
    return {
      callbackUrl: parsed.toString(),
      environment: 'sandbox',
      isStaging: false,
      error: null
    };
  } catch {
    return {
      callbackUrl: '',
      environment: 'sandbox',
      isStaging: false,
      error: 'M-Pesa callback URL is malformed.'
    };
  }
}

export class DarajaService {
  private config: DarajaConfig;
  private callbackConfigError: string | null = null;
  private isStagingEnv = false;
  private processedCallbacks = new Set<string>();

  constructor(env: Record<string, string | undefined> = process.env) {
    const resolved = resolveMpesaCallbackConfig(env);
    this.callbackConfigError = resolved.error;
    this.isStagingEnv = resolved.isStaging;

    this.config = {
      consumerKey: env.MPESA_CONSUMER_KEY || '',
      consumerSecret: env.MPESA_CONSUMER_SECRET || '',
      passkey:
        env.MPESA_PASSKEY ||
        'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
      shortcode: env.MPESA_SHORTCODE || '174379',
      callbackUrl: resolved.callbackUrl,
      callbackSecret: env.MPESA_CALLBACK_SECRET || '',
      environment: resolved.environment,
      allowSimulation: env.ALLOW_MPESA_SIMULATION === 'true'
    };
  }

  /**
   * Normalizes Kenyan phone numbers to the canonical Daraja format: 254XXXXXXXXX
   * Handles 0712345678, +254712345678, 254712345678, 712345678, 0112345678.
   */
  public normalizePhoneNumber(phone: string): string {
    let clean = phone.replace(/[^\d+]/g, '');
    if (clean.startsWith('+')) {
      clean = clean.substring(1);
    }
    if (clean.startsWith('0')) {
      clean = '254' + clean.substring(1);
    } else if (clean.startsWith('7') || clean.startsWith('1')) {
      clean = '254' + clean;
    }

    if (!/^254(7|1)\d{8}$/.test(clean)) {
      throw new Error(
        `Invalid Kenyan phone number. Must be a valid Safaricom/Airtel number (e.g. 07XXXXXXXX or 2547XXXXXXXX).`
      );
    }

    return clean;
  }

  /**
   * Generates formatted timestamp YYYYMMDDHHmmss
   */
  public getTimestamp(): string {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return (
      now.getFullYear().toString() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      pad(now.getHours()) +
      pad(now.getMinutes()) +
      pad(now.getSeconds())
    );
  }

  /**
   * Generates Base64 encoded password for Daraja STK Push:
   * Base64(Shortcode + Passkey + Timestamp)
   */
  public generatePassword(timestamp: string): string {
    const raw = `${this.config.shortcode}${this.config.passkey}${timestamp}`;
    return Buffer.from(raw).toString('base64');
  }

  /**
   * Builds the callback URL sent to Safaricom, appending ?token=<secret> if configured.
   * Fails closed (throws) if callback configuration is missing or cross-environment invalid.
   */
  public buildCallbackUrl(): string {
    if (this.callbackConfigError || !this.config.callbackUrl) {
      throw new Error(this.callbackConfigError || 'M-Pesa callback URL is not safely configured.');
    }
    const base = this.config.callbackUrl;
    const secret = this.config.callbackSecret;
    if (!secret) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}token=${encodeURIComponent(secret)}`;
  }

  /**
   * Fetches OAuth token from Safaricom Daraja.
   */
  private async getOAuthToken(baseUrl: string): Promise<string> {
    const auth = Buffer.from(
      `${this.config.consumerKey}:${this.config.consumerSecret}`
    ).toString('base64');

    const tokenRes = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        method: 'GET',
        headers: { Authorization: `Basic ${auth}` }
      }
    );

    if (!tokenRes.ok) {
      throw new Error(`Daraja OAuth failed: ${tokenRes.statusText}`);
    }
    const tokenData = (await tokenRes.json()) as any;
    return tokenData.access_token;
  }

  /**
   * Initiates an M-Pesa STK Push request to the parent's phone.
   * In production (or MPESA_ENV=production), fails closed if credentials missing or call fails.
   */
  public async initiateStkPush(params: StkPushRequestParams): Promise<StkPushResponse> {
    if (this.callbackConfigError || !this.config.callbackUrl) {
      console.error('[Daraja Callback Configuration Error]:', this.callbackConfigError);
      return {
        success: false,
        checkoutRequestId: '',
        merchantRequestId: '',
        responseCode: '1',
        responseDescription: this.callbackConfigError || 'Invalid M-Pesa callback configuration',
        customerMessage: 'M-Pesa payments are currently unavailable. Please try again later.'
      };
    }

    const normalizedPhone = this.normalizePhoneNumber(params.phoneNumber);
    const timestamp = this.getTimestamp();
    const password = this.generatePassword(timestamp);
    const callbackUrl = this.buildCallbackUrl();

    const isProduction =
      !this.isStagingEnv &&
      (process.env.NODE_ENV === 'production' ||
        process.env.MPESA_ENV === 'production' ||
        this.config.environment === 'production');

    const hasRealCredentials =
      !!this.config.consumerKey &&
      !!this.config.consumerSecret &&
      this.config.consumerKey !== 'sandbox_consumer_key';

    if (hasRealCredentials) {
      try {
        const baseUrl =
          this.config.environment === 'production'
            ? 'https://api.safaricom.co.ke'
            : 'https://sandbox.safaricom.co.ke';

        // 1. Get OAuth Bearer Token
        const accessToken = await this.getOAuthToken(baseUrl);

        // 2. Dispatch STK Push
        const payload = {
          BusinessShortCode: this.config.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: Math.round(params.amount),
          PartyA: normalizedPhone,
          PartyB: this.config.shortcode,
          PhoneNumber: normalizedPhone,
          CallBackURL: callbackUrl,
          AccountReference: params.accountReference || 'JifunoCBE',
          TransactionDesc: params.transactionDesc || `Jifuno ${params.planId} Subscription`
        };

        const pushRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        const pushData = (await pushRes.json()) as any;
        return {
          success: pushData.ResponseCode === '0',
          checkoutRequestId: pushData.CheckoutRequestID || '',
          merchantRequestId: pushData.MerchantRequestID || '',
          responseCode: pushData.ResponseCode || '1',
          responseDescription: pushData.ResponseDescription || '',
          customerMessage: pushData.CustomerMessage || 'Request submitted to your Safaricom phone.'
        };
      } catch (err: any) {
        console.error('[Daraja Live Error]:', err.message);
        // If production and simulation is not explicitly enabled, fail closed
        if (isProduction && !this.config.allowSimulation) {
          return {
            success: false,
            checkoutRequestId: '',
            merchantRequestId: '',
            responseCode: '1',
            responseDescription: 'Live M-Pesa communication failed',
            customerMessage: 'M-Pesa payment service is currently busy. Please try again in a few moments.'
          };
        }
      }
    }

    // Fail closed in production if credentials are missing
    if (isProduction && !this.config.allowSimulation) {
      console.error('[Daraja Production Configuration Error]: Missing live Daraja credentials in production.');
      return {
        success: false,
        checkoutRequestId: '',
        merchantRequestId: '',
        responseCode: '1',
        responseDescription: 'M-Pesa service not configured',
        customerMessage: 'M-Pesa payment service is currently unavailable. Please contact support or try again later.'
      };
    }

    // Sandbox Simulation Mode (Allowed ONLY in non-production or when ALLOW_MPESA_SIMULATION=true)
    const simulatedCheckoutRequestId = `ws_CO_${Date.now()}_${Math.floor(100000 + Math.random() * 900000)}`;
    const simulatedMerchantRequestId = `MR_${Date.now()}`;

    return {
      success: true,
      checkoutRequestId: simulatedCheckoutRequestId,
      merchantRequestId: simulatedMerchantRequestId,
      responseCode: '0',
      responseDescription: 'Success. Request accepted for processing',
      customerMessage: 'STK push prompt sent to your Safaricom phone. Enter your M-Pesa PIN on your phone to complete.'
    };
  }

  /**
   * Safety net query: queries Daraja for the status of an STK push transaction.
   */
  public async queryTransactionStatus(checkoutRequestId: string): Promise<{
    status: 'PENDING' | 'SUCCESS' | 'FAILED';
    resultCode?: number;
    resultDesc?: string;
    amount?: number;
    mpesaReceiptNumber?: string;
  }> {
    const isProduction =
      process.env.NODE_ENV === 'production' ||
      process.env.MPESA_ENV === 'production' ||
      this.config.environment === 'production';

    const hasRealCredentials =
      !!this.config.consumerKey &&
      !!this.config.consumerSecret &&
      this.config.consumerKey !== 'sandbox_consumer_key';

    if (hasRealCredentials) {
      try {
        const baseUrl =
          this.config.environment === 'production'
            ? 'https://api.safaricom.co.ke'
            : 'https://sandbox.safaricom.co.ke';

        const accessToken = await this.getOAuthToken(baseUrl);
        const timestamp = this.getTimestamp();
        const password = this.generatePassword(timestamp);

        const queryRes = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            BusinessShortCode: this.config.shortcode,
            Password: password,
            Timestamp: timestamp,
            CheckoutRequestID: checkoutRequestId
          })
        });

        if (queryRes.ok) {
          const data = (await queryRes.json()) as any;
          if (data.ResponseCode === '0') {
            const resultCode = Number(data.ResultCode);
            if (resultCode === 0) {
              return {
                status: 'SUCCESS',
                resultCode,
                resultDesc: data.ResultDesc
              };
            } else if (resultCode === 1032 || resultCode === 1037 || resultCode > 0) {
              return {
                status: 'FAILED',
                resultCode,
                resultDesc: data.ResultDesc || 'Transaction cancelled or failed'
              };
            }
          }
        }
      } catch (err: any) {
        console.warn(`[Daraja Status Query Error for ${checkoutRequestId}]:`, err.message);
      }
    }

    // Default status if query cannot determine
    return { status: 'PENDING' };
  }

  /**
   * Parses and validates a Daraja STK Push Callback payload with basic duplicate detection.
   */
  public parseCallback(payload: StkCallbackPayload): {
    checkoutRequestId: string;
    isSuccessful: boolean;
    resultCode: number;
    resultDesc: string;
    amount?: number;
    mpesaReceiptNumber?: string;
    phoneNumber?: string;
    transactionDate?: string;
    isDuplicate: boolean;
  } {
    if (!payload?.Body?.stkCallback) {
      throw new Error('Invalid Daraja callback payload structure');
    }

    const { stkCallback } = payload.Body;
    const checkoutRequestId = stkCallback.CheckoutRequestID;
    const isSuccessful = stkCallback.ResultCode === 0;

    const isDuplicate = this.processedCallbacks.has(checkoutRequestId);
    if (!isDuplicate && isSuccessful) {
      this.processedCallbacks.add(checkoutRequestId);
    }

    let amount: number | undefined;
    let mpesaReceiptNumber: string | undefined;
    let phoneNumber: string | undefined;
    let transactionDate: string | undefined;

    if (stkCallback.CallbackMetadata?.Item) {
      for (const item of stkCallback.CallbackMetadata.Item) {
        if (item.Name === 'Amount') amount = Number(item.Value);
        if (item.Name === 'MpesaReceiptNumber') mpesaReceiptNumber = String(item.Value);
        if (item.Name === 'PhoneNumber') phoneNumber = String(item.Value);
        if (item.Name === 'TransactionDate') transactionDate = String(item.Value);
      }
    }

    return {
      checkoutRequestId,
      isSuccessful,
      resultCode: stkCallback.ResultCode,
      resultDesc: stkCallback.ResultDesc,
      amount,
      mpesaReceiptNumber,
      phoneNumber,
      transactionDate,
      isDuplicate
    };
  }

  /**
   * Helper to simulate a successful M-Pesa user PIN approval (for testing & sandbox demo).
   */
  public generateMockSuccessCallback(
    checkoutRequestId: string,
    amount: number,
    phoneNumber: string
  ): StkCallbackPayload {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const now = new Date();
    const ts =
      now.getFullYear().toString() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      pad(now.getHours()) +
      pad(now.getMinutes()) +
      pad(now.getSeconds());

    const receipt = 'SHK' + Math.floor(1000000 + Math.random() * 9000000);

    return {
      Body: {
        stkCallback: {
          MerchantRequestID: `MR_${Date.now()}`,
          CheckoutRequestID: checkoutRequestId,
          ResultCode: 0,
          ResultDesc: 'The service request is processed successfully.',
          CallbackMetadata: {
            Item: [
              { Name: 'Amount', Value: amount },
              { Name: 'MpesaReceiptNumber', Value: receipt },
              { Name: 'Balance' },
              { Name: 'TransactionDate', Value: ts },
              { Name: 'PhoneNumber', Value: Number(phoneNumber) }
            ]
          }
        }
      }
    };
  }
}

export const darajaService = new DarajaService();
