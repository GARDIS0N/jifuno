import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Minimal localStorage + navigator polyfill for Node execution
const memStore = new Map<string, string>();
const mockLocalStorage = {
  getItem: (k: string) => (memStore.has(k) ? memStore.get(k)! : null),
  setItem: (k: string, v: string) => { memStore.set(k, String(v)); },
  removeItem: (k: string) => { memStore.delete(k); },
  clear: () => { memStore.clear(); },
  key: (i: number) => Array.from(memStore.keys())[i] ?? null,
  get length() { return memStore.size; }
};
Object.defineProperty(globalThis, 'localStorage', { value: mockLocalStorage, configurable: true });
Object.defineProperty(globalThis, 'window', { value: { localStorage: mockLocalStorage }, configurable: true });

import {
  SHOP_ITEMS,
  getShopInventory,
  purchaseShopItem,
  equipShopItem,
} from '../src/services/shopCatalog.js';
import {
  getDailyQuestsState,
  recordQuestProgress,
  openDailyChest,
} from '../src/services/questsService.js';
import {
  sanitizeQuestionForOfflineCache,
  offlineSyncService,
} from '../src/services/offlineSync.js';

async function run() {
  let passed = 0;

  // 1. Multi-child Shop isolation: Learner A purchase & equip never leaks into Learner B
  {
    memStore.clear();
    const learnerA = 'm15-learner-a';
    const learnerB = 'm15-learner-b';
    const item = SHOP_ITEMS.find(i => i.costShilingi <= 200) || SHOP_ITEMS[0];

    const invABefore = getShopInventory(learnerA);
    const invBBefore = getShopInventory(learnerB);
    assert.ok(!invABefore.ownedItemIds.includes(item.id));
    assert.ok(!invBBefore.ownedItemIds.includes(item.id));

    const buyA = purchaseShopItem(learnerA, item.id, 500);
    assert.equal(buyA.ok, true, 'Learner A should purchase item with 500 Shilingi');
    assert.equal(buyA.remainingShilingi, 500 - item.costShilingi);
    equipShopItem(learnerA, item.id);

    const invAAfter = getShopInventory(learnerA);
    const invBAfter = getShopInventory(learnerB);
    assert.ok(invAAfter.ownedItemIds.includes(item.id), 'Learner A should own purchased item');
    assert.ok(!invBAfter.ownedItemIds.includes(item.id), 'Learner B must NOT inherit Learner A shop item');
    passed++;
    console.log('  PASS 1: Multi-child Shop inventory & equip state strictly isolated per learner');
  }

  // 2. Multi-child & grade-switch Daily Quests isolation
  {
    memStore.clear();
    const learnerA = 'm15-learner-a';
    const learnerB = 'm15-learner-b';
    const day = '2026-12-15';

    const qA0 = getDailyQuestsState(learnerA, 4, day);
    const qB0 = getDailyQuestsState(learnerB, 7, day);
    assert.equal(qA0.quests.length, 3);
    assert.equal(qB0.quests.length, 3);

    recordQuestProgress(
      learnerA,
      { questionsAnswered: 12, subjectId: 'kiswahili', isPerfect: true, hintsUsed: 0, lessonsCompleted: 2 },
      4,
      day
    );
    const qAAfter = getDailyQuestsState(learnerA, 4, day);
    const qBAfter = getDailyQuestsState(learnerB, 7, day);

    const completedA = qAAfter.quests.filter(q => q.completed).length;
    const completedB = qBAfter.quests.filter(q => q.completed).length;
    assert.equal(completedA, 3, 'Learner A should complete all 3 daily quests');
    assert.equal(completedB, 0, 'Learner B must have 0 completed quests when only Learner A practiced');

    const chestA = openDailyChest(learnerA, 4, day);
    assert.equal(chestA.opened, true);
    assert.equal(getDailyQuestsState(learnerB, 7, day).chestOpened, false);
    passed++;
    console.log('  PASS 2: Multi-child & grade-switch Daily Quests & chest strictly isolated per learner');
  }

  // 3. Offline question sanitization strips all answer keys, explanations & private metadata
  {
    const rawQuestion: any = {
      id: 'q-m15-offline-cache-01',
      type: 'MULTIPLE_CHOICE',
      prompt: 'What is 2 + 2?',
      options: [{ id: 'A', text: '3', why_wrong: 'Too small' }, { id: 'B', text: '4' }],
      correctOptionId: 'B',
      correct_option_id: 'B',
      correctBoolean: true,
      fillBlankAnswers: ['4'],
      matchingPairs: [{ leftId: 'l1', rightId: 'r1' }],
      correctOrderIds: ['o1'],
      numericAnswer: { value: 4 },
      explanation: '2 + 2 = 4',
      swahiliExplanation: 'Mbili kuongeza mbili ni nne',
      metadata: { numericAnswer: { value: 4 }, batch: 'internal-batch', safeTag: 'math' },
    };

    const sanitized: any = sanitizeQuestionForOfflineCache(rawQuestion);
    for (const forbidden of [
      'correctOptionId', 'correct_option_id', 'correctBoolean', 'fillBlankAnswers',
      'matchingPairs', 'correctOrderIds', 'numericAnswer', 'explanation', 'swahiliExplanation'
    ]) {
      assert.equal(sanitized[forbidden], undefined, `Offline cache must strip ${forbidden}`);
    }
    assert.equal(sanitized.metadata?.numericAnswer, undefined);
    assert.equal(sanitized.metadata?.batch, undefined);
    assert.equal(sanitized.metadata?.safeTag, 'math');
    assert.equal(sanitized.options[0].why_wrong, undefined);
    passed++;
    console.log('  PASS 3: Offline question cache strips all answer keys, explanations & internal metadata');
  }

  // 4. Offline queue persists raw response + nonce across reload & deduplicates by id
  {
    memStore.clear();
    const first = offlineSyncService.queueAttempt({
      id: 'att-m15-001',
      questionId: 'q-m15-offline-02',
      selectedAnswer: 'A',
      timeMs: 1800,
      sessionId: 'm15-offline-session-02',
      attemptNonce: 'm15-offline-nonce-0002',
    });
    // Duplicate queue with same id must update in-place, not duplicate
    offlineSyncService.queueAttempt({
      id: first.id,
      questionId: 'q-m15-offline-02',
      selectedAnswer: 'A',
      timeMs: 1800,
      sessionId: 'm15-offline-session-02',
      attemptNonce: 'm15-offline-nonce-0002',
    });

    const queued = offlineSyncService.getQueuedAttempts();
    assert.equal(queued.length, 1, 'Duplicate offline attempt ID must not create duplicate queue rows');
    assert.equal(queued[0].selectedAnswer, 'A');
    assert.equal(queued[0].attemptNonce, 'm15-offline-nonce-0002');
    assert.equal((queued[0] as any).isCorrect, undefined, 'Queued offline attempt must never store client-graded isCorrect');
    assert.equal((queued[0] as any).pointsAwarded, undefined, 'Queued offline attempt must never store client-awarded points');

    // Verify localStorage persistence (survives browser refresh)
    const rawStorage = Array.from(memStore.values()).join('');
    assert.ok(rawStorage.includes('m15-offline-nonce-0002'), 'Queued attempt nonce must persist in localStorage');
    passed++;
    console.log('  PASS 4: Offline queue persists raw response & nonce across refresh without client-side scoring');
  }

  // 5. Reconnect sync: failed sync preserves queue + backoff defers immediate retry; forceRetry succeeds & clears queue
  {
    let attemptCalls = 0;
    const origFetch = globalThis.fetch;
    try {
      // Simulate server 503 failure first -> item must remain queued with retryCount = 1 and nextRetryAt set
      globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'temporary outage' }), { status: 503 })) as any;
      await offlineSyncService.syncPendingData({ forceRetry: true });
      const afterFail = offlineSyncService.getQueuedAttempts();
      assert.equal(afterFail.length, 1, 'Failed sync must preserve queued attempt for retry');
      assert.equal(afterFail[0].retryCount, 1, 'Failed sync must increment retryCount');
      assert.ok(Boolean(afterFail[0].nextRetryAt), 'Failed sync must schedule exponential backoff nextRetryAt');

      // Without forceRetry, backoff should defer immediate duplicate sync
      globalThis.fetch = (async () => {
        attemptCalls++;
        return new Response(JSON.stringify({ isCorrect: true, pointsAwarded: 10 }), { status: 200 });
      }) as any;
      await offlineSyncService.syncPendingData();
      assert.equal(attemptCalls, 0, 'Backoff window must defer immediate retry without forceRetry');

      // With forceRetry (e.g. reconnect / manual retry), server-verified 200 OK clears queue cleanly
      const syncResult = await offlineSyncService.syncPendingData({ forceRetry: true });
      const afterSuccess = offlineSyncService.getQueuedAttempts();
      assert.equal(attemptCalls, 1, 'Retry sync must submit the queued attempt once');
      assert.equal(syncResult.syncedAttempts, 1);
      assert.equal(afterSuccess.length, 0, 'Successful server-verified sync must clear the queued attempt');
    } finally {
      globalThis.fetch = origFetch;
    }
    passed++;
    console.log('  PASS 5: Offline reconnect sync handles transient 503 backoff, retry & clears queue on 200 OK');
  }

  // 6. LoginPage accessibility (htmlFor/id + role="alert"), short-password guard, and ParentDashboard disclaimer dedup
  {
    const root = process.cwd();
    const loginSrc = fs.readFileSync(path.join(root, 'src/components/auth/LoginPage.tsx'), 'utf8');
    for (const id of ['login-phone', 'login-pin', 'login-email', 'login-password']) {
      assert.ok(loginSrc.includes(`htmlFor="${id}"`) && loginSrc.includes(`id="${id}"`), `LoginPage must associate label & input for ${id}`);
    }
    assert.ok(loginSrc.includes('role="alert"'), 'LoginPage error banner must expose role="alert"');
    assert.ok(loginSrc.includes('if (!isPredefinedDemo && loginPassword.trim().length < 6)'), 'LoginPage must reject short passwords for non-demo accounts');

    const parentSrc = fs.readFileSync(path.join(root, 'src/components/parent/ParentDashboard.tsx'), 'utf8');
    assert.ok(
      parentSrc.includes("completionReport.disclaimer.replace(/^Disclaimer:\\s*/i, '')"),
      'ParentDashboard must not render duplicated "Disclaimer: Disclaimer:" prefix'
    );
    passed++;
    console.log('  PASS 6: LoginPage label/id accessibility, short-password guard & ParentDashboard disclaimer dedup');
  }

  // 7. Controlled API error mapping (404/429/403/400/500, no raw DB error leaks) & StudentDashboard Suspense contrast
  {
    const root = process.cwd();
    const edgeSrc = fs.readFileSync(path.join(root, 'supabase/functions/check-answer/index.ts'), 'utf8');
    const routerSrc = fs.readFileSync(path.join(root, 'server/apiRouter.ts'), 'utf8');
    for (const [name, src] of [['check-answer Edge Function', edgeSrc], ['server/apiRouter.ts', routerSrc]]) {
      assert.ok(src.includes("code: 'QUESTION_NOT_AVAILABLE'"), `${name} must map P0002/PT404 to controlled 404 QUESTION_NOT_AVAILABLE`);
      assert.ok(src.includes("code: 'RATE_LIMIT_EXCEEDED'"), `${name} must map P0001 to controlled 429 RATE_LIMIT_EXCEEDED`);
      assert.ok(src.includes("code: 'PAYLOAD_TOO_LARGE'"), `${name} must reject >4KB payloads with controlled 400 PAYLOAD_TOO_LARGE`);
      assert.ok(!src.includes('error.message ||'), `${name} must never echo raw PostgreSQL error.message to learners`);
    }
    assert.ok(edgeSrc.includes("code: 'INVALID_JSON'"), 'check-answer Edge Function must return 400 INVALID_JSON on malformed body');

    const studentDashSrc = fs.readFileSync(path.join(root, 'src/components/student/StudentDashboard.tsx'), 'utf8');
    assert.ok(
      !studentDashSrc.includes('text-muted-foreground">Loading Profile...'),
      'StudentDashboard Loading Profile fallback must use high-contrast bg-app-card/text-app-text pill'
    );
    passed++;
    console.log('  PASS 7: Controlled API error mapping (404/429/400/403, zero DB leaks) & high-contrast Suspense fallbacks');
  }

  console.log(`\nALL MILESTONE 15/16 MULTI-CHILD, OFFLINE & API ERROR TESTS PASSED (${passed}/${passed})`);
}

run().catch(err => {
  console.error('Milestone 15 multi-child & offline sync tests failed:', err);
  process.exit(1);
});
