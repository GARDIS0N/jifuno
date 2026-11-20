import assert from 'node:assert/strict';
import {
  getNairobiDateKey,
  getNairobiHour,
  evaluateDailyStreak,
  isStreakAtRiskNairobi,
  calculateLessonRewards,
  spendShilingi,
  applyEnergyWrongAnswer,
  completeEnergyRefillMiniLesson,
  mergeProgressRecords,
  ProgressRecord
} from '../src/services/rewardsEngine.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompt 12: Rewards, Nairobi Streaks, Shilingi & Sparks Tests ===');

check('Africa/Nairobi timezone rolls over at 21:00 UTC (midnight EAT)', () => {
  const beforeMidnightEat = new Date('2026-05-10T20:55:00Z'); // 23:55 EAT on May 10
  const afterMidnightEat = new Date('2026-05-10T21:05:00Z'); // 00:05 EAT on May 11
  assert.equal(getNairobiDateKey(beforeMidnightEat), '2026-05-10');
  assert.equal(getNairobiHour(beforeMidnightEat), 23);
  assert.equal(getNairobiDateKey(afterMidnightEat), '2026-05-11');
  assert.equal(getNairobiHour(afterMidnightEat), 0);
});

check('Daily streak grows on consecutive days, stays same within day, and auto-uses freeze on 1 missed day', () => {
  // Day 1 start
  let st = evaluateDailyStreak(
    { streakDays: 0, lastActiveDateKey: null, streakFreezeAvailable: true, daysSinceFreezeGranted: 0 },
    new Date('2026-05-01T10:00:00Z')
  );
  assert.equal(st.streakDays, 1);
  assert.equal(st.lastActiveDateKey, '2026-05-01');

  // Same Nairobi day -> unchanged
  const sameDay = evaluateDailyStreak(st, new Date('2026-05-01T19:00:00Z'));
  assert.equal(sameDay.streakDays, 1);
  assert.equal(sameDay.incremented, false);

  // Day 2 -> increments to 2
  st = evaluateDailyStreak(sameDay, new Date('2026-05-02T10:00:00Z'));
  assert.equal(st.streakDays, 2);

  // Missed May 3, resumed May 4 with freeze available -> freeze protects streakDays === 2
  st = evaluateDailyStreak(st, new Date('2026-05-04T10:00:00Z'));
  assert.equal(st.streakDays, 2);
  assert.equal(st.freezeUsed, true);
  assert.equal(st.streakFreezeAvailable, false);

  // Missed May 5 with NO freeze left -> resets to 1 on May 6
  const reset = evaluateDailyStreak(st, new Date('2026-05-06T10:00:00Z'));
  assert.equal(reset.streakDays, 1);
  assert.equal(reset.freezeUsed, false);
});

check('Weekly free streak freeze replenishes after 7 consecutive days', () => {
  let st = evaluateDailyStreak(
    { streakDays: 6, lastActiveDateKey: '2026-05-06', streakFreezeAvailable: false, daysSinceFreezeGranted: 6 },
    new Date('2026-05-07T10:00:00Z')
  );
  assert.equal(st.streakDays, 7);
  assert.equal(st.streakFreezeAvailable, true);
});

check('isStreakAtRiskNairobi warns only at 18:00+ EAT if no lesson completed today', () => {
  const morningEat = new Date('2026-05-10T06:00:00Z'); // 09:00 EAT
  const eveningEat = new Date('2026-05-10T16:30:00Z'); // 19:30 EAT
  assert.equal(isStreakAtRiskNairobi('2026-05-09', morningEat), false);
  assert.equal(isStreakAtRiskNairobi('2026-05-09', eveningEat), true);
  assert.equal(isStreakAtRiskNairobi('2026-05-10', eveningEat), false);
});

check('XP & Shilingi rewards, Shilingi spend guard, and 3-question Spark refill work cleanly', () => {
  assert.deepEqual(calculateLessonRewards({ correctCount: 5, wrongCount: 0 }), {
    xpEarned: 55,
    shilingiEarned: 12,
    perfectBonus: 5
  });
  assert.deepEqual(calculateLessonRewards({ correctCount: 5, wrongCount: 1 }), {
    xpEarned: 50,
    shilingiEarned: 10,
    perfectBonus: 0
  });
  assert.deepEqual(spendShilingi(12, 5), { ok: true, balance: 7 });
  assert.deepEqual(spendShilingi(2, 5), { ok: false, balance: 2 });

  const zeroSparks = applyEnergyWrongAnswer(1);
  assert.deepEqual(zeroSparks, { sparks: 0, needsRefill: true });
  assert.equal(completeEnergyRefillMiniLesson(2).refilled, false);
  assert.deepEqual(completeEnergyRefillMiniLesson(3), {
    refilled: true,
    sparks: 5,
    requiredQuestions: 3
  });
});

check('mergeProgressRecords resolves sync conflicts per field by timestamp and unions completed lessons', () => {
  const local: ProgressRecord = {
    studentId: 's1',
    xp: 120,
    shilingi: 35,
    streakDays: 4,
    sparks: 3,
    streakFreezeAvailable: false,
    lastActiveDateKey: '2026-05-10',
    completedLessonIds: ['l1', 'l2'],
    fieldTimestamps: {
      xp: '2026-05-10T12:00:00Z', // newer locally
      shilingi: '2026-05-10T10:00:00Z',
      streakDays: '2026-05-10T12:00:00Z',
      sparks: '2026-05-10T09:00:00Z',
      streakFreezeAvailable: '2026-05-10T09:00:00Z',
      lastActiveDateKey: '2026-05-10T12:00:00Z',
      completedLessonIds: '2026-05-10T12:00:00Z'
    }
  };
  const remote: ProgressRecord = {
    studentId: 's1',
    xp: 90,
    shilingi: 50,
    streakDays: 3,
    sparks: 5,
    streakFreezeAvailable: true,
    lastActiveDateKey: '2026-05-09',
    completedLessonIds: ['l1', 'l3'],
    fieldTimestamps: {
      xp: '2026-05-10T08:00:00Z',
      shilingi: '2026-05-10T11:30:00Z', // newer remotely
      streakDays: '2026-05-09T18:00:00Z',
      sparks: '2026-05-10T12:30:00Z', // newer remotely
      streakFreezeAvailable: '2026-05-10T12:30:00Z',
      lastActiveDateKey: '2026-05-09T18:00:00Z',
      completedLessonIds: '2026-05-10T11:00:00Z'
    }
  };

  const merged = mergeProgressRecords(local, remote);
  assert.equal(merged.xp, 120);
  assert.equal(merged.shilingi, 50);
  assert.equal(merged.streakDays, 4);
  assert.equal(merged.sparks, 5);
  assert.equal(merged.streakFreezeAvailable, true);
  assert.deepEqual(merged.completedLessonIds.sort(), ['l1', 'l2', 'l3']);
});

console.log(`ALL ${passed} REWARDS ENGINE CHECKS PASSED.`);
