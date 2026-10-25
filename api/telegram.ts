import { handleTelegramWebhook } from '../bot/webhookHandler.js';

/**
 * Vercel Serverless Function: /api/telegram
 * Handles incoming Telegram Bot webhook updates.
 * Verifies X-Telegram-Bot-Api-Secret-Token on every request.
 */
export default async function handler(req: any, res: any) {
  return handleTelegramWebhook(req, res);
}
