import { Bot, Context } from 'grammy';
import { telegramDb } from './telegramDb.js';
import { getPublishedQuestionForGrade } from './questionSelector.js';
import { gradeIdToGradeNumber, gradeNumberToGradeId } from './types.js';
import { getActiveGrades, getGradesGroupedByStage } from '../src/config/gradesConfig.js';

/**
 * Jifuno Telegram Bot (CBC Daily Quizzes)
 * Implements:
 * - /start: Subscribes user (default grade_id = 'grade-4')
 * - /stop: Unsubscribes user (active = false)
 * - /grade 3-6: Sets user's target CBC grade ('grade-3' to 'grade-6')
 * - /quiz: Sends an on-demand quiz question
 * - poll_answer: Records user answer, checks correctness, updates streak and score counters
 */

export function createBot(customToken?: string, options?: { mockApi?: boolean; botInfo?: any }): Bot {
  const token = customToken || process.env.TELEGRAM_BOT_TOKEN || 'MOCK_BOT_TOKEN_FOR_TESTS';
  const defaultBotInfo = {
    id: 123456789,
    is_bot: true,
    first_name: 'JifunoBot',
    username: 'jifuno_bot',
    can_join_groups: true,
    can_read_all_group_messages: false,
    supports_inline_queries: false,
    can_connect_to_business: false,
    has_main_web_app: false
  };

  const bot = new Bot(token, {
    botInfo: options?.botInfo || defaultBotInfo
  });

  // If using a test/mock token or mockApi flag, intercept outgoing API calls
  if (options?.mockApi || token.includes('MOCK')) {
    bot.api.config.use(async (prev, method, payload) => {
      if (method === 'sendPoll') {
        const pollId = `mock-poll-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        return {
          ok: true,
          result: {
            message_id: Math.floor(Math.random() * 10000),
            poll: {
              id: pollId,
              question: (payload as any).question,
              options: (payload as any).options,
              total_voter_count: 0,
              is_closed: false,
              is_anonymous: false,
              type: 'quiz',
              allows_multiple_answers: false,
              correct_option_id: (payload as any).correct_option_id
            }
          }
        } as any;
      }
      return {
        ok: true,
        result: {
          message_id: Math.floor(Math.random() * 10000),
          date: Math.floor(Date.now() / 1000),
          chat: { id: (payload as any).chat_id || 0, type: 'private' },
          text: (payload as any).text || ''
        }
      } as any;
    });
  }

  // --- /start Command ---
  bot.command('start', async (ctx: Context) => {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const firstName = ctx.from?.first_name || null;

    const subscriber = await telegramDb.subscribe({
      chatId,
      firstName,
      gradeId: 'grade-4'
    });

    const gradeNumber = gradeIdToGradeNumber(subscriber.grade_id);
    const welcomeMessage = [
      `👋 Jambo ${firstName || 'learner'}! Welcome to Jifuno CBC Daily Quiz! 🇰🇪`,
      '',
      'Learn. Play. Grow.',
      '',
      `You are now subscribed to receive daily CBC quiz questions for *Grade ${gradeNumber}*.`,
      '',
      '📚 *Available Commands:*',
      '• `/grade 1` .. `/grade 9` — change your CBC grade',
      '• `/quiz` — take a quiz question right now',
      '• `/stop` — unsubscribe from daily quizzes',
      '• `/help` — view instructions and commands',
      '',
      'Stay curious and keep practicing!'
    ].join('\n');

    await ctx.reply(welcomeMessage, { parse_mode: 'Markdown' });
  });

  // --- /stop Command ---
  bot.command('stop', async (ctx: Context) => {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    await telegramDb.unsubscribe(chatId);

    await ctx.reply(
      '👋 You have been unsubscribed from Jifuno daily quizzes.\n\nSend /start anytime to resubscribe! Asante sana.'
    );
  });

  // --- /grade Command ---
  bot.command('grade', async (ctx: Context) => {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const match = ctx.match;
    const rawInput = typeof match === 'string' ? match.trim() : '';
    const gradeNumber = parseInt(rawInput, 10);

    const activeGradeNumbers = getActiveGrades().map(g => g.gradeNumber);

    if (isNaN(gradeNumber) || !activeGradeNumbers.includes(gradeNumber)) {
      const subscriber = await telegramDb.getSubscriber(chatId);
      const currentGradeNum = gradeIdToGradeNumber(subscriber?.grade_id || 'grade-4');
      const groupedLines = getGradesGroupedByStage().map(({ stage, grades }) => {
        const nums = grades.map(g => `\`/grade ${g.gradeNumber}\``).join(', ');
        return `• *${stage.name}*: ${nums}`;
      });

      await ctx.reply(
        [
          `ℹ️ *Grade Selection*`,
          `Your current grade is: *Grade ${currentGradeNum}*`,
          '',
          'Choose any active CBC grade:',
          ...groupedLines
        ].join('\n'),
        { parse_mode: 'Markdown' }
      );
      return;
    }

    const gradeId = gradeNumberToGradeId(gradeNumber);
    await telegramDb.setGrade(chatId, gradeId);
    await ctx.reply(
      `✅ Grade updated to *Grade ${gradeNumber}*!\n\nYour daily CBC quizzes will now be tailored to Grade ${gradeNumber}.`,
      { parse_mode: 'Markdown' }
    );
  });

  // --- /quiz Command (On-Demand Practice) ---
  bot.command('quiz', async (ctx: Context) => {
    const chatId = ctx.chat?.id;
    if (!chatId) return;

    const subscriber = await telegramDb.getSubscriber(chatId);
    const gradeNumber = gradeIdToGradeNumber(subscriber?.grade_id || 'grade-4');
    const question = await getPublishedQuestionForGrade(gradeNumber);

    try {
      const sentPoll = await ctx.api.sendPoll(
        chatId,
        question.prompt,
        question.options,
        {
          type: 'quiz',
          correct_option_id: question.correctOptionIndex,
          is_anonymous: false,
          explanation: question.explanation
        } as any
      );

      // Record poll in telegram_polls table
      if (sentPoll?.poll?.id) {
        await telegramDb.recordPoll({
          pollId: sentPoll.poll.id,
          chatId,
          questionId: question.questionId,
          correctIndex: question.correctOptionIndex
        });
      }
    } catch (err: any) {
      console.warn('[TelegramBot] Failed to send on-demand quiz poll:', err.message);
      await ctx.reply('⚠️ Unable to load quiz question right now. Please try again in a few moments.');
    }
  });

  // --- /help Command ---
  bot.command('help', async (ctx: Context) => {
    await ctx.reply(
      [
        '🇰🇪 *Jifuno CBC Learning Bot Help*',
        '',
        'Learn. Play. Grow.',
        '',
        'Commands:',
        '• `/start` — Subscribe to daily CBC questions',
        '• `/stop` — Unsubscribe from daily quizzes',
        '• `/grade <3-6>` — Set your CBC grade (e.g. `/grade 4`)',
        '• `/quiz` — Get a practice question right now',
        '• `/help` — Show this message',
        '',
        '🌐 Visit [Jifuno](https://jifuno.ke) for the full interactive learning experience!'
      ].join('\n'),
      { parse_mode: 'Markdown' }
    );
  });

  // --- poll_answer Update Handler ---
  bot.on('poll_answer', async (ctx: Context) => {
    const pollAnswer = ctx.pollAnswer;
    if (!pollAnswer) return;

    const pollId = pollAnswer.poll_id;
    const selectedOption = pollAnswer.option_ids?.[0];

    if (typeof selectedOption === 'number') {
      const result = await telegramDb.recordAnswer(pollId, selectedOption);
      console.log(
        `[TelegramBot] Recorded answer for poll ${pollId}. Correct: ${result.isCorrect}. Streak: ${result.subscriber?.streak || 0}`
      );
    }
  });

  return bot;
}

// Default singleton bot instance
export const bot = createBot();
