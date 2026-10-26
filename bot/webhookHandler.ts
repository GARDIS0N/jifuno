import { Bot } from 'grammy';
import { bot as defaultBot } from './telegramBot.js';
import crypto from 'node:crypto';

/**
 * Webhook Verification & Request Handler
 * Verifies `X-Telegram-Bot-Api-Secret-Token` header on EVERY incoming request.
 */

export function verifyTelegramWebhookSecret(req: { headers: Record<string, string | string[] | undefined> }): {
  isValid: boolean;
  reason?: string;
} {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  // In production, TELEGRAM_WEBHOOK_SECRET must be configured
  if (!expectedSecret) {
    // If not configured in development or test, allow if no secret was required
    if (process.env.NODE_ENV === 'production') {
      return { isValid: false, reason: 'TELEGRAM_WEBHOOK_SECRET is not configured on server.' };
    }
    return { isValid: true };
  }

  const receivedSecret = (
    req.headers['x-telegram-bot-api-secret-token'] ||
    req.headers['X-Telegram-Bot-Api-Secret-Token']
  );

  const secretStr = Array.isArray(receivedSecret) ? receivedSecret[0] : receivedSecret;
  if (!secretStr) {
    return { isValid: false, reason: 'Missing X-Telegram-Bot-Api-Secret-Token header.' };
  }

  // Constant-time comparison to prevent timing attacks
  const bufExpected = Buffer.from(expectedSecret);
  const bufReceived = Buffer.from(secretStr);

  if (bufExpected.length !== bufReceived.length) {
    return { isValid: false, reason: 'Invalid secret token length.' };
  }

  const isMatch = crypto.timingSafeEqual(bufExpected, bufReceived);
  if (!isMatch) {
    return { isValid: false, reason: 'Webhook secret token mismatch.' };
  }

  return { isValid: true };
}

/**
 * Webhook request handler compatible with Express and Vercel serverless Node.js functions.
 */
export async function handleTelegramWebhook(
  req: any,
  res: any,
  customBot?: Bot
): Promise<void> {
  // Only accept POST requests
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method Not Allowed. Telegram webhooks require POST.' }));
    return;
  }

  // 1. Verify webhook secret on every request
  const verification = verifyTelegramWebhookSecret(req);
  if (!verification.isValid) {
    console.warn('[Telegram Webhook] Unauthorized request:', verification.reason);
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Unauthorized: Invalid Telegram webhook secret.', reason: verification.reason }));
    return;
  }

  // 2. Process Telegram Update
  const activeBot = customBot || defaultBot;
  try {
    const update = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!update || typeof update !== 'object') {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Bad Request: Missing or invalid update payload.' }));
      return;
    }

    await activeBot.handleUpdate(update);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true }));
  } catch (err: any) {
    console.error('[Telegram Webhook] Error processing update:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Internal server error processing update.', message: err.message }));
  }
}
