import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createBot } from '../bot/telegramBot.js';
import { telegramDb } from '../bot/telegramDb.js';
import { getPublishedQuestionForGrade } from '../bot/questionSelector.js';
import { sendDailyQuizPolls } from '../bot/dailyQuiz.js';
import { verifyTelegramWebhookSecret, handleTelegramWebhook } from '../bot/webhookHandler.js';
import { gradeNumberToGradeId, gradeIdToGradeNumber } from '../bot/types.js';
import { apiRouter } from '../server/apiRouter.js';

console.log('===========================================================');
console.log('🧪 JIFUNO TELEGRAM BOT & CRON TEST SUITE (LIVE SCHEMA & JOBS)');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function it(name: string, fn: () => void | Promise<void>) {
  try {
    const res = fn();
    if (res instanceof Promise) {
      return res.then(() => {
        console.log(`  ✅ [PASS] ${name}`);
        passedCount++;
      }).catch((err) => {
        console.error(`  ❌ [FAIL] ${name}:`, err.message);
        failedCount++;
      });
    } else {
      console.log(`  ✅ [PASS] ${name}`);
      passedCount++;
    }
  } catch (err: any) {
    console.error(`  ❌ [FAIL] ${name}:`, err.message);
    failedCount++;
  }
}

async function runTestSuite() {
  telegramDb.clearInMemoryState();

  // ---------------------------------------------------------------------------
  // 1. Live Schema: telegram_subscribers Exact Columns & Grade Mapping
  // ---------------------------------------------------------------------------
  console.log('\n--- 1. Live Schema: telegram_subscribers Exact Columns & Grade Mapping ---');

  await it('gradeNumberToGradeId and gradeIdToGradeNumber correctly map Grades 3-6', () => {
    assert.strictEqual(gradeNumberToGradeId(3), 'grade-3');
    assert.strictEqual(gradeNumberToGradeId(4), 'grade-4');
    assert.strictEqual(gradeNumberToGradeId(5), 'grade-5');
    assert.strictEqual(gradeNumberToGradeId(6), 'grade-6');

    assert.strictEqual(gradeIdToGradeNumber('grade-3'), 3);
    assert.strictEqual(gradeIdToGradeNumber('grade-4'), 4);
    assert.strictEqual(gradeIdToGradeNumber('grade-5'), 5);
    assert.strictEqual(gradeIdToGradeNumber('grade-6'), 6);
  });

  await it('subscribe() registers user with LIVE columns exactly', async () => {
    const sub = await telegramDb.subscribe({
      chatId: 1001,
      firstName: 'Kwame'
    });

    // Check exact live schema property names
    assert.strictEqual(typeof sub.chat_id, 'number');
    assert.strictEqual(sub.chat_id, 1001);
    assert.strictEqual(sub.first_name, 'Kwame');
    assert.strictEqual(sub.grade_id, 'grade-4', 'Defaults to grade-4');
    assert.strictEqual(sub.active, true);
    assert.strictEqual(sub.streak, 0);
    assert.strictEqual(sub.best_streak, 0);
    assert.strictEqual(sub.answered_total, 0);
    assert.strictEqual(sub.correct_total, 0);
    assert.strictEqual(sub.last_answered_date, null);
    assert.ok(sub.created_at);

    // Verify no legacy columns exist on the object
    assert.strictEqual((sub as any).user_id, undefined);
    assert.strictEqual((sub as any).grade, undefined);
    assert.strictEqual((sub as any).is_active, undefined);

    const retrieved = await telegramDb.getSubscriber(1001);
    assert.ok(retrieved);
    assert.strictEqual(retrieved?.active, true);
    assert.strictEqual(retrieved?.grade_id, 'grade-4');
  });

  await it('setGrade() updates subscriber grade_id to grade-3, grade-5, grade-6', async () => {
    await telegramDb.setGrade(1001, 5);
    let sub = await telegramDb.getSubscriber(1001);
    assert.strictEqual(sub?.grade_id, 'grade-5');

    await telegramDb.setGrade(1001, 6);
    sub = await telegramDb.getSubscriber(1001);
    assert.strictEqual(sub?.grade_id, 'grade-6');

    await telegramDb.setGrade(1001, 'grade-3');
    sub = await telegramDb.getSubscriber(1001);
    assert.strictEqual(sub?.grade_id, 'grade-3');
  });

  await it('setGrade() rejects invalid grades (< 3 or > 6)', async () => {
    let errorCaught = false;
    try {
      await telegramDb.setGrade(1001, 2);
    } catch {
      errorCaught = true;
    }
    assert.ok(errorCaught, 'Should reject grade 2');

    errorCaught = false;
    try {
      await telegramDb.setGrade(1001, 7);
    } catch {
      errorCaught = true;
    }
    assert.ok(errorCaught, 'Should reject grade 7');
  });

  await it('unsubscribe() sets active to false', async () => {
    await telegramDb.unsubscribe(1001);
    const sub = await telegramDb.getSubscriber(1001);
    assert.strictEqual(sub?.active, false);

    const activeList = await telegramDb.getActiveSubscribers();
    assert.strictEqual(activeList.length, 0);
  });

  await it('resubscribe() reactivates subscriber preserving grade_id and history', async () => {
    const reactivated = await telegramDb.subscribe({
      chatId: 1001,
      firstName: 'Kwame'
    });

    assert.strictEqual(reactivated.active, true);
    assert.strictEqual(reactivated.grade_id, 'grade-3', 'Retains previously configured grade-3');

    const activeList = await telegramDb.getActiveSubscribers();
    assert.strictEqual(activeList.length, 1);
  });

  // ---------------------------------------------------------------------------
  // 2. Live Schema: telegram_polls Exact Columns & Streak / Counter Updates
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Live Schema: telegram_polls & Streak / Counter Updates ---');

  await it('recordPoll() records poll using LIVE schema columns exactly', async () => {
    const poll = await telegramDb.recordPoll({
      pollId: 'poll-mock-live-1',
      chatId: 1001,
      questionId: 'q-live-math-01',
      correctIndex: 2
    });

    // Check exact live schema property names
    assert.strictEqual(poll.poll_id, 'poll-mock-live-1');
    assert.strictEqual(poll.chat_id, 1001);
    assert.strictEqual(poll.question_id, 'q-live-math-01');
    assert.strictEqual(poll.correct_index, 2);
    assert.strictEqual(poll.answered, false);
    assert.ok(poll.sent_at);

    // Verify no legacy column names exist
    assert.strictEqual((poll as any).correct_option_id, undefined);
    assert.strictEqual((poll as any).selected_option_id, undefined);
    assert.strictEqual((poll as any).is_correct, undefined);
  });

  await it('recordAnswer() updates answered = true, streak, and counters on CORRECT answer', async () => {
    const todayStr = new Date().toISOString().split('T')[0];

    const result = await telegramDb.recordAnswer('poll-mock-live-1', 2);
    assert.strictEqual(result.isCorrect, true);
    assert.strictEqual(result.pollRecord?.answered, true);

    const sub = result.subscriber;
    assert.ok(sub);
    assert.strictEqual(sub?.answered_total, 1, 'answered_total increments to 1');
    assert.strictEqual(sub?.correct_total, 1, 'correct_total increments to 1');
    assert.strictEqual(sub?.streak, 1, 'streak begins at 1');
    assert.strictEqual(sub?.best_streak, 1, 'best_streak updates to 1');
    assert.strictEqual(sub?.last_answered_date, todayStr, 'last_answered_date set to today');
  });

  await it('recordAnswer() updates answered = true and counters on INCORRECT answer without incrementing correct_total', async () => {
    await telegramDb.recordPoll({
      pollId: 'poll-mock-live-2',
      chatId: 1001,
      questionId: 'q-live-math-02',
      correctIndex: 1
    });

    const result = await telegramDb.recordAnswer('poll-mock-live-2', 3); // wrong option
    assert.strictEqual(result.isCorrect, false);
    assert.strictEqual(result.pollRecord?.answered, true);

    const sub = result.subscriber;
    assert.ok(sub);
    assert.strictEqual(sub?.answered_total, 2, 'answered_total increments to 2');
    assert.strictEqual(sub?.correct_total, 1, 'correct_total remains 1 on incorrect answer');
  });

  // ---------------------------------------------------------------------------
  // 3. CBC Question Selector (Live Supabase & Fallback)
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. CBC Question Selector for Telegram Polls ---');

  await it('getPublishedQuestionForGrade queries live public.questions with filters: grade_id, content_status, type', async () => {
    let queriedTable = '';
    const filters: Record<string, any> = {};

    const mockSupabase = {
      from: (table: string) => {
        queriedTable = table;
        const builder: any = {
          select: () => builder,
          eq: (col: string, val: any) => {
            filters[col] = val;
            return builder;
          },
          then: (resolve: any) => {
            resolve({
              data: [
                {
                  id: 'mock-q-live-401',
                  grade_id: 'grade-4',
                  type: 'MULTIPLE_CHOICE',
                  content_status: 'PUBLISHED',
                  prompt: 'What is the capital city of Kenya?',
                  story_scenario: 'Amina is traveling across Kenya.',
                  options: [
                    { id: 'opt_a', text: 'Mombasa' },
                    { id: 'opt_b', text: 'Nairobi' },
                    { id: 'opt_c', text: 'Kisumu' },
                    { id: 'opt_d', text: 'Nakuru' }
                  ],
                  correct_option_id: 'opt_b',
                  explanation: 'Nairobi is the capital city of Kenya.'
                }
              ],
              error: null
            });
          }
        };
        return builder;
      }
    };

    const q = await getPublishedQuestionForGrade(4, mockSupabase);

    assert.strictEqual(queriedTable, 'questions', 'Queries public.questions table');
    assert.strictEqual(filters['grade_id'], 'grade-4', 'Filters by grade_id = grade-4');
    assert.strictEqual(filters['content_status'], 'PUBLISHED', 'Filters by content_status = PUBLISHED');
    assert.strictEqual(filters['type'], 'MULTIPLE_CHOICE', 'Filters by type = MULTIPLE_CHOICE');

    assert.strictEqual(q.questionId, 'mock-q-live-401');
    assert.strictEqual(q.gradeNumber, 4);
    assert.strictEqual(q.gradeId, 'grade-4');
    assert.strictEqual(q.correctOptionIndex, 1, 'Resolves opt_b as index 1');
    assert.deepStrictEqual(q.options, ['Mombasa', 'Nairobi', 'Kisumu', 'Nakuru']);
    assert.ok(q.prompt.includes('Amina is traveling across Kenya. What is the capital city of Kenya?'));
    assert.strictEqual(q.explanation, 'Nairobi is the capital city of Kenya.');
  });

  await it('getPublishedQuestionForGrade falls back to verified questions when Supabase errors', async () => {
    const errorSupabase = {
      from: () => {
        const builder: any = {
          select: () => builder,
          eq: () => builder,
          then: (resolve: any) => {
            resolve({ data: null, error: new Error('Simulated database error') });
          }
        };
        return builder;
      }
    };

    for (const grade of [3, 4, 5, 6]) {
      const q = await getPublishedQuestionForGrade(grade, errorSupabase);
      assert.strictEqual(q.gradeNumber, grade);
      assert.strictEqual(q.gradeId, `grade-${grade}`);
      assert.ok(q.prompt.length >= 5 && q.prompt.length <= 300, `Prompt length ${q.prompt.length} within Telegram limits`);
      assert.ok(q.options.length >= 2 && q.options.length <= 10, 'Options count between 2 and 10');
      assert.ok(q.correctOptionIndex >= 0 && q.correctOptionIndex < q.options.length, 'Valid correctOptionIndex');
      for (const opt of q.options) {
        assert.ok(opt.length >= 1 && opt.length <= 100, `Option length ${opt.length} <= 100 chars`);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 4. Bot Command Handlers (/start, /stop, /grade) & Poll Answer Updates
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Bot Command Handlers & Poll Answer Event ---');

  const testBot = createBot('123456:MOCK_TOKEN_FOR_TESTS');

  await it('/start command registers subscriber with live columns and grade-4 default', async () => {
    await testBot.handleUpdate({
      update_id: 1,
      message: {
        message_id: 101,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 2002, type: 'private' },
        from: { id: 7002, is_bot: false, first_name: 'Amina', username: 'amina_k' },
        text: '/start',
        entities: [{ offset: 0, length: 6, type: 'bot_command' }]
      }
    } as any);

    const sub = await telegramDb.getSubscriber(2002);
    assert.ok(sub);
    assert.strictEqual(sub?.chat_id, 2002);
    assert.strictEqual(sub?.active, true);
    assert.strictEqual(sub?.grade_id, 'grade-4');
  });

  await it('/grade 5 updates subscriber grade_id to grade-5', async () => {
    await testBot.handleUpdate({
      update_id: 2,
      message: {
        message_id: 102,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 2002, type: 'private' },
        from: { id: 7002, is_bot: false, first_name: 'Amina' },
        text: '/grade 5',
        entities: [{ offset: 0, length: 6, type: 'bot_command' }]
      }
    } as any);

    const sub = await telegramDb.getSubscriber(2002);
    assert.strictEqual(sub?.grade_id, 'grade-5');
  });

  await it('/stop command sets active = false', async () => {
    await testBot.handleUpdate({
      update_id: 3,
      message: {
        message_id: 103,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 2002, type: 'private' },
        from: { id: 7002, is_bot: false, first_name: 'Amina' },
        text: '/stop',
        entities: [{ offset: 0, length: 5, type: 'bot_command' }]
      }
    } as any);

    const sub = await telegramDb.getSubscriber(2002);
    assert.strictEqual(sub?.active, false);
  });

  await it('poll_answer update event triggers recordAnswer and updates subscriber counters', async () => {
    // Re-subscribe Amina
    await telegramDb.subscribe({ chatId: 2002, firstName: 'Amina', gradeId: 'grade-5' });

    // Send a poll
    await telegramDb.recordPoll({
      pollId: 'poll-bot-event-99',
      chatId: 2002,
      questionId: 'q-event-01',
      correctIndex: 1
    });

    // Simulate poll_answer update
    await testBot.handleUpdate({
      update_id: 4,
      poll_answer: {
        poll_id: 'poll-bot-event-99',
        user: { id: 7002, is_bot: false, first_name: 'Amina' },
        option_ids: [1] // Correct option
      }
    } as any);

    const updatedSub = await telegramDb.getSubscriber(2002);
    assert.ok(updatedSub);
    assert.strictEqual(updatedSub?.answered_total, 1);
    assert.strictEqual(updatedSub?.correct_total, 1);
    assert.strictEqual(updatedSub?.streak, 1);

    const updatedPoll = await telegramDb.getPoll('poll-bot-event-99');
    assert.strictEqual(updatedPoll?.answered, true);
  });

  // ---------------------------------------------------------------------------
  // 5. Daily CBC Quiz Cron Engine
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Daily CBC Quiz Cron Engine ---');

  await it('sendDailyQuizPolls() dispatches polls to active subscribers and records with live columns', async () => {
    telegramDb.clearInMemoryState();

    await telegramDb.subscribe({ chatId: 3001, gradeId: 'grade-3', firstName: 'Zawadi' });
    await telegramDb.subscribe({ chatId: 3002, gradeId: 'grade-6', firstName: 'Baraka' });

    const sentPolls: any[] = [];
    const mockBot = {
      api: {
        sendPoll: async (chatId: number, question: string, options: string[], extra: any) => {
          const pollId = `poll-mock-${chatId}-${Date.now()}`;
          sentPolls.push({ chatId, question, options, extra, pollId });
          return { poll: { id: pollId } };
        }
      }
    } as any;

    const result = await sendDailyQuizPolls(mockBot);
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.pollsSent, 2);
    assert.strictEqual(result.failedCount, 0);

    for (const poll of sentPolls) {
      const dbPoll = await telegramDb.getPoll(poll.pollId);
      assert.ok(dbPoll, `Poll ${poll.pollId} recorded in telegram_polls`);
      assert.strictEqual(dbPoll?.chat_id, poll.chatId);
      assert.strictEqual(dbPoll?.answered, false);
      assert.strictEqual(typeof dbPoll?.correct_index, 'number');
    }
  });

  // ---------------------------------------------------------------------------
  // 6. Webhook Secret Verification
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. Webhook Secret Verification ---');

  const originalSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  process.env.TELEGRAM_WEBHOOK_SECRET = 'super-secret-telegram-webhook-token-12345';

  await it('verifyTelegramWebhookSecret validates correct secret header and rejects invalid/missing', () => {
    const validReq = {
      headers: {
        'x-telegram-bot-api-secret-token': 'super-secret-telegram-webhook-token-12345'
      }
    };
    assert.strictEqual(verifyTelegramWebhookSecret(validReq).isValid, true);

    const missingReq = { headers: {} };
    assert.strictEqual(verifyTelegramWebhookSecret(missingReq).isValid, false);

    const wrongReq = {
      headers: {
        'x-telegram-bot-api-secret-token': 'wrong-token'
      }
    };
    assert.strictEqual(verifyTelegramWebhookSecret(wrongReq).isValid, false);
  });

  await it('handleTelegramWebhook returns 401 on bad secret and 405 on non-POST', async () => {
    let statusCode = 0;
    const mockRes401 = {
      setHeader: () => {},
      set statusCode(val: number) { statusCode = val; },
      end: () => {}
    };
    await handleTelegramWebhook({
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'wrong' }
    }, mockRes401, testBot);
    assert.strictEqual(statusCode, 401);

    const mockRes405 = {
      setHeader: () => {},
      set statusCode(val: number) { statusCode = val; },
      end: () => {}
    };
    await handleTelegramWebhook({
      method: 'GET',
      headers: { 'x-telegram-bot-api-secret-token': 'super-secret-telegram-webhook-token-12345' }
    }, mockRes405, testBot);
    assert.strictEqual(statusCode, 405);
  });

  process.env.TELEGRAM_WEBHOOK_SECRET = originalSecret;

  // ---------------------------------------------------------------------------
  // 7. Migration Schema Live Column Assertions
  // ---------------------------------------------------------------------------
  console.log('\n--- 7. Migration Schema Live Column Assertions ---');

  await it('supabase/migrations/20261025000001_telegram_bot_tables.sql matches live schema exactly', () => {
    const migrationPath = path.join(process.cwd(), 'supabase', 'migrations', '20261025000001_telegram_bot_tables.sql');
    assert.ok(fs.existsSync(migrationPath), 'Migration file exists');
    const content = fs.readFileSync(migrationPath, 'utf8');

    // Assert exact table definitions and columns
    assert.ok(content.includes('chat_id BIGINT PRIMARY KEY'), 'Has chat_id BIGINT PRIMARY KEY');
    assert.ok(content.includes('first_name TEXT'), 'Has first_name TEXT');
    assert.ok(content.includes('grade_id TEXT'), 'Has grade_id TEXT');
    assert.ok(content.includes('active BOOLEAN'), 'Has active BOOLEAN');
    assert.ok(content.includes('streak INT'), 'Has streak INT');
    assert.ok(content.includes('best_streak INT'), 'Has best_streak INT');
    assert.ok(content.includes('answered_total INT'), 'Has answered_total INT');
    assert.ok(content.includes('correct_total INT'), 'Has correct_total INT');
    assert.ok(content.includes('last_answered_date DATE'), 'Has last_answered_date DATE');
    assert.ok(content.includes('created_at TIMESTAMPTZ'), 'Has created_at TIMESTAMPTZ');

    assert.ok(content.includes('poll_id TEXT PRIMARY KEY'), 'Has poll_id TEXT PRIMARY KEY');
    assert.ok(content.includes('correct_index INT'), 'Has correct_index INT');
    assert.ok(content.includes('answered BOOLEAN'), 'Has answered BOOLEAN');
    assert.ok(content.includes('sent_at TIMESTAMPTZ'), 'Has sent_at TIMESTAMPTZ');
  });

  // ---------------------------------------------------------------------------
  // 8. Vercel Cron Jobs: Accept GET & POST with Bearer CRON_SECRET in Production
  // ---------------------------------------------------------------------------
  console.log('\n--- 8. Vercel Cron Jobs: Accept GET & POST with Bearer CRON_SECRET ---');

  const testJobs = [
    '/jobs/nightly-maintenance',
    '/jobs/weekly-summary',
    '/jobs/ai-question-generation',
    '/jobs/telegram-daily-quiz'
  ];

  const savedNodeEnv = process.env.NODE_ENV;
  const savedCronSecret = process.env.CRON_SECRET;
  const savedAppEnv = process.env.APP_ENV;
  const savedAppUrl = process.env.APP_URL;
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  process.env.CRON_SECRET = 'secret-cron-token-xyz';
  process.env.APP_ENV = 'production';
  process.env.APP_URL = 'https://jifuno.com';
  process.env.SUPABASE_URL = 'https://gvddvgscydjzpqffwxrn.supabase.co';

  // Helper to execute mock express request on apiRouter
  async function invokeRouter(pathStr: string, method: 'GET' | 'POST', headers: Record<string, string> = {}) {
    return new Promise<{ status: number; body: any }>((resolve) => {
      let resolvedStatus = 200;
      let bodyData: any = null;

      const req: any = {
        method,
        url: pathStr,
        headers: { ...headers },
        body: {},
        query: {}
      };

      const res: any = {
        setHeader: () => {},
        status: (code: number) => {
          resolvedStatus = code;
          return res;
        },
        json: (data: any) => {
          bodyData = data;
          resolve({ status: resolvedStatus, body: bodyData });
        },
        end: (data: any) => {
          resolve({ status: resolvedStatus, body: data });
        }
      };

      (apiRouter as any)(req, res, () => {
        resolve({ status: 404, body: { error: 'Not found' } });
      });
    });
  }

  await it('Every /jobs/* route rejects unauthorized callers with 401 in production', async () => {
    process.env.NODE_ENV = 'production';

    for (const jobPath of testJobs) {
      // 1. Missing Authorization header (GET)
      const resGetNoAuth = await invokeRouter(jobPath, 'GET', {});
      assert.strictEqual(
        resGetNoAuth.status,
        401,
        `GET ${jobPath} must reject without auth header in production`
      );

      // 2. Missing Authorization header (POST)
      const resPostNoAuth = await invokeRouter(jobPath, 'POST', {});
      assert.strictEqual(
        resPostNoAuth.status,
        401,
        `POST ${jobPath} must reject without auth header in production`
      );

      // 3. Wrong Authorization header
      const resWrongAuth = await invokeRouter(jobPath, 'GET', {
        authorization: 'Bearer wrong-secret'
      });
      assert.strictEqual(
        resWrongAuth.status,
        401,
        `GET ${jobPath} must reject invalid Bearer token in production`
      );
    }
  });

  await it('Every /jobs/* route accepts valid Authorization: Bearer CRON_SECRET for both GET and POST', async () => {
    process.env.NODE_ENV = 'production';

    for (const jobPath of testJobs) {
      const headers = { authorization: 'Bearer secret-cron-token-xyz' };

      // Test GET
      const resGet = await invokeRouter(jobPath, 'GET', headers);
      assert.ok(
        resGet.status === 200 || resGet.status === 500,
        `GET ${jobPath} should authorize with Bearer CRON_SECRET (got ${resGet.status})`
      );

      // Test POST
      const resPost = await invokeRouter(jobPath, 'POST', headers);
      assert.ok(
        resPost.status === 200 || resPost.status === 500,
        `POST ${jobPath} should authorize with Bearer CRON_SECRET (got ${resPost.status})`
      );
    }
  });

  // Restore env
  process.env.NODE_ENV = savedNodeEnv;
  process.env.CRON_SECRET = savedCronSecret;
  if (savedAppEnv !== undefined) process.env.APP_ENV = savedAppEnv;
  else delete process.env.APP_ENV;
  if (savedAppUrl !== undefined) process.env.APP_URL = savedAppUrl;
  else delete process.env.APP_URL;
  if (savedSupabaseUrl !== undefined) process.env.SUPABASE_URL = savedSupabaseUrl;
  else delete process.env.SUPABASE_URL;

  console.log('\n===========================================================');
  console.log(`TOTAL TESTS: ${passedCount + failedCount} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
  console.log('===========================================================');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL TELEGRAM BOT & CRON TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  }
}

runTestSuite().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
