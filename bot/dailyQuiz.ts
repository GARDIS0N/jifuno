import { Bot } from 'grammy';
import { bot as defaultBot } from './telegramBot.js';
import { telegramDb } from './telegramDb.js';
import { getPublishedQuestionForGrade } from './questionSelector.js';
import { DailyQuizDispatchResult, gradeIdToGradeNumber, gradeNumberToGradeId } from './types.js';

/**
 * Daily CBC Quiz Dispatch Engine
 * Executed daily via Vercel Cron (GET /jobs/telegram-daily-quiz) or manual POST trigger.
 * 
 * Process:
 * 1. Fetches all active subscribers from live `telegram_subscribers` table (where active = true).
 * 2. Groups them by target CBC `grade_id` ('grade-3', 'grade-4', 'grade-5', 'grade-6').
 * 3. Selects a published CBC question for each grade.
 * 4. Dispatches the quiz poll via Telegram Bot API with `type: 'quiz'` and `is_anonymous: false`.
 * 5. Records each dispatched poll into the live `telegram_polls` table:
 *    (poll_id, chat_id, question_id, correct_index, answered, sent_at).
 */
export async function sendDailyQuizPolls(
  customBot?: Bot,
  options?: { targetGradeId?: string; targetGrade?: number }
): Promise<DailyQuizDispatchResult> {
  const activeBot = customBot || defaultBot;
  const now = new Date().toISOString();

  const filterGradeId = options?.targetGradeId || (options?.targetGrade ? gradeNumberToGradeId(options.targetGrade) : undefined);
  const subscribers = await telegramDb.getActiveSubscribers(filterGradeId);
  const result: DailyQuizDispatchResult = {
    success: true,
    timestamp: now,
    subscribersEvaluated: subscribers.length,
    pollsSent: 0,
    failedCount: 0,
    errors: []
  };

  if (subscribers.length === 0) {
    console.log('[DailyQuiz] No active subscribers found for daily quiz dispatch.');
    return result;
  }

  // Group active subscribers by grade_id
  const subscribersByGrade = new Map<string, typeof subscribers>();
  for (const sub of subscribers) {
    const gradeId = sub.grade_id || 'grade-4';
    const list = subscribersByGrade.get(gradeId) || [];
    list.push(sub);
    subscribersByGrade.set(gradeId, list);
  }

  // Dispatch questions per grade
  for (const [gradeId, gradeSubscribers] of subscribersByGrade.entries()) {
    const gradeNumber = gradeIdToGradeNumber(gradeId);
    const question = await getPublishedQuestionForGrade(gradeId);

    for (const sub of gradeSubscribers) {
      try {
        const sentPoll = await activeBot.api.sendPoll(
          sub.chat_id,
          question.prompt,
          question.options,
          {
            type: 'quiz',
            correct_option_id: question.correctOptionIndex,
            is_anonymous: false,
            explanation: question.explanation
          } as any
        );

        if (sentPoll?.poll?.id) {
          await telegramDb.recordPoll({
            pollId: sentPoll.poll.id,
            chatId: sub.chat_id,
            questionId: question.questionId,
            correctIndex: question.correctOptionIndex
          });
          result.pollsSent++;
        }
      } catch (err: any) {
        result.failedCount++;
        result.errors.push({
          chatId: sub.chat_id,
          error: err.message || String(err)
        });
        console.warn(`[DailyQuiz] Failed to send poll to chat ${sub.chat_id}:`, err.message);
      }
    }
  }

  console.log('[DailyQuiz] Daily dispatch completed:', {
    subscribers: result.subscribersEvaluated,
    pollsSent: result.pollsSent,
    failed: result.failedCount
  });

  return result;
}
