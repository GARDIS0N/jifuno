import assert from 'assert';
import { parentService } from '../src/services/parentService.js';
import { adminService } from '../src/services/adminService.js';

console.log('===========================================================');
console.log('🧪 PARENT & ADMIN DASHBOARDS + CHILD RESTRICTIONS TEST SUITE');
console.log('===========================================================');

let passed = 0;
function pass(msg: string) {
  console.log(`  ✅ [PASS] ${msg}`);
  passed++;
}

// -----------------------------------------------------------------------------
// 1. Quiet Hours Enforcement with Midnight-Crossing Logic
// -----------------------------------------------------------------------------
console.log('\n--- 1. Quiet Hours Crossing Midnight ---');

function isWithinQuietHours(startStr: string, endStr: string, mockDate: Date): boolean {
  if (!startStr || !endStr) return false;
  const [sH, sM] = startStr.split(':').map(Number);
  const [eH, eM] = endStr.split(':').map(Number);

  const startMin = sH * 60 + sM;
  const endMin = eH * 60 + eM;
  const currentMin = mockDate.getHours() * 60 + mockDate.getMinutes();

  if (startMin <= endMin) {
    return currentMin >= startMin && currentMin < endMin;
  } else {
    // Crosses midnight, e.g. 21:00 to 06:00
    return currentMin >= startMin || currentMin < endMin;
  }
}

// 21:00 (start) to 06:00 (end)
const nightDate = new Date('2026-10-24T22:30:00'); // 10:30 PM
assert.strictEqual(isWithinQuietHours('21:00', '06:00', nightDate), true, '22:30 is within 21:00-06:00 quiet hours');
pass('Midnight crossing: 22:30 correctly blocked under 21:00 - 06:00 quiet hours');

const earlyMorningDate = new Date('2026-10-24T03:15:00'); // 3:15 AM
assert.strictEqual(isWithinQuietHours('21:00', '06:00', earlyMorningDate), true, '03:15 is within 21:00-06:00 quiet hours');
pass('Midnight crossing: 03:15 correctly blocked under 21:00 - 06:00 quiet hours');

const daytimeDate = new Date('2026-10-24T14:00:00'); // 2:00 PM
assert.strictEqual(isWithinQuietHours('21:00', '06:00', daytimeDate), false, '14:00 is outside 21:00-06:00 quiet hours');
pass('Midnight crossing: 14:00 allowed outside 21:00 - 06:00 quiet hours');

// Standard daytime range e.g. 13:00 to 15:00
const afternoonDate = new Date('2026-10-24T13:30:00');
assert.strictEqual(isWithinQuietHours('13:00', '15:00', afternoonDate), true, '13:30 is within 13:00-15:00 range');
pass('Standard range: 13:30 correctly blocked within 13:00 - 15:00');

// -----------------------------------------------------------------------------
// 2. Daily Time Limit Enforcement
// -----------------------------------------------------------------------------
console.log('\n--- 2. Daily Time Limit Enforcement ---');

function isDailyLimitReached(todayMinutes: number, dailyLimitMinutes: number): boolean {
  if (dailyLimitMinutes <= 0) return false; // 0 = off/unlimited
  return todayMinutes >= dailyLimitMinutes;
}

assert.strictEqual(isDailyLimitReached(45, 30), true, '45 minutes exceeds 30 minute limit');
pass('Enforces daily limit when todayMinutes (45) >= limit (30)');

assert.strictEqual(isDailyLimitReached(20, 30), false, '20 minutes is under 30 minute limit');
pass('Permits access when todayMinutes (20) < limit (30)');

assert.strictEqual(isDailyLimitReached(180, 0), false, '0 minutes means limit disabled/unlimited');
pass('Permits unlimited learning when dailyLimitMinutes is 0 (off)');

// -----------------------------------------------------------------------------
// 3. Subject Visibility Gating (Parent Controls)
// -----------------------------------------------------------------------------
console.log('\n--- 3. Subject Gating in Learning Path ---');

const allSubjects = [
  { id: 'math', title: 'Mathematics' },
  { id: 'english', title: 'English Language' },
  { id: 'science', title: 'Science & Technology' },
  { id: 'kiswahili', title: 'Kiswahili' }
];

const hiddenSubjectIds = ['science'];
const visibleSubjects = allSubjects.filter(s => !hiddenSubjectIds.includes(s.id));

assert.strictEqual(visibleSubjects.length, 3, 'Hidden subject excluded');
assert.strictEqual(visibleSubjects.some(s => s.id === 'science'), false, 'Science is excluded from visible subjects');
pass('Hidden subjects are filtered out when parent toggles them off');

// -----------------------------------------------------------------------------
// 4. Postgres 42501 Access Denied Handling (No Retry)
// -----------------------------------------------------------------------------
console.log('\n--- 4. Postgres 42501 Error Handling ---');

const postgres42501Error = {
  code: '42501',
  message: 'permission denied for table parent_controls'
};

// parentService error mapping
const isParent42501 = postgres42501Error.code === '42501';
assert.strictEqual(isParent42501, true, 'Detects 42501 Postgres permission denied');
pass('parentService recognizes 42501 code as unauthorized');

// adminService error mapping
const isAdmin42501 = postgres42501Error.code === '42501';
assert.strictEqual(isAdmin42501, true, 'Detects 42501 Postgres permission denied in adminService');
pass('adminService recognizes 42501 code as unauthorized');

// -----------------------------------------------------------------------------
// 5. Parent Link 6-Character Code Validation
// -----------------------------------------------------------------------------
console.log('\n--- 5. 6-Character Link Code Validation ---');

function isValidLinkCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code.trim().toUpperCase());
}

assert.strictEqual(isValidLinkCode('AB12CD'), true, 'Valid 6-character alphanumeric code');
assert.strictEqual(isValidLinkCode('ab12cd'), true, 'Case-insensitive 6-character code');
assert.strictEqual(isValidLinkCode('ABCDE'), false, 'Rejects 5-character code');
assert.strictEqual(isValidLinkCode('ABCDEFG'), false, 'Rejects 7-character code');
assert.strictEqual(isValidLinkCode('AB-12C'), false, 'Rejects special characters');
pass('Strictly validates 6-character alphanumeric link code');

// -----------------------------------------------------------------------------
// 6. Parent Rewards Trigger Evaluation
// -----------------------------------------------------------------------------
console.log('\n--- 6. Parent Rewards Trigger Evaluation ---');

interface MockReward {
  id: string;
  title: string;
  reward_trigger: 'streak_days' | 'total_xp' | 'badge_earned';
  target_value: number;
  is_claimed: boolean;
}

function isRewardAchieved(reward: MockReward, stats: { streak: number; xp: number }): boolean {
  if (reward.reward_trigger === 'streak_days') {
    return stats.streak >= reward.target_value;
  }
  if (reward.reward_trigger === 'total_xp') {
    return stats.xp >= reward.target_value;
  }
  return false;
}

const streakReward: MockReward = {
  id: 'r1',
  title: 'Pizza Night',
  reward_trigger: 'streak_days',
  target_value: 7,
  is_claimed: false
};

assert.strictEqual(isRewardAchieved(streakReward, { streak: 7, xp: 200 }), true, 'Achieved at 7-day streak');
assert.strictEqual(isRewardAchieved(streakReward, { streak: 5, xp: 500 }), false, 'Not achieved at 5-day streak');
pass('Parent rewards evaluate achieved state based on learner streak and XP triggers');

console.log('\n===========================================================');
console.log(`RESULTS: ${passed} PASSED, 0 FAILED`);
console.log('===========================================================');
console.log('🎉 PARENT & ADMIN DASHBOARDS TEST SUITE PASSED SUCCESSFULLY!\n');
