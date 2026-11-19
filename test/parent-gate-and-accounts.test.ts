import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  generateParentMathChallenge,
  verifyParentMathAnswer,
  recordParentGateFailure,
  getParentGateLockoutRemainingMs,
  resetParentGateFailures,
  PARENT_GATE_LOCKOUT_MS
} from '../src/utils/parentGate.js';
import {
  addChildProfile,
  getManagedChildProfiles,
  switchActiveChildProfile,
  getActiveChildProfile,
  recordParentConsent,
  shouldShowGuestDay3Reminder
} from '../src/services/parentAccountsService.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompts 15-16: Parent Gate, Accounts & Dashboard Tests ===');

check('generateParentMathChallenge + verifyParentMathAnswer validate arithmetic checks cleanly', () => {
  const ch = generateParentMathChallenge();
  assert.ok(ch.expression.includes('×'), 'Challenge must use multiplication expression');
  assert.equal(verifyParentMathAnswer(ch.numericAnswer, ch), true);
  assert.equal(verifyParentMathAnswer('0', ch), false);
});

check('Three wrong ParentGate tries trigger a 60-second lockout that expires cleanly after 60s', () => {
  resetParentGateFailures();
  const t0 = 1_700_000_000_000;
  const f1 = recordParentGateFailure(t0);
  assert.equal(f1.failedAttempts, 1);
  assert.equal(f1.remainingMs, 0);

  const f2 = recordParentGateFailure(t0 + 1000);
  assert.equal(f2.failedAttempts, 2);
  assert.equal(f2.remainingMs, 0);

  const f3 = recordParentGateFailure(t0 + 2000);
  assert.equal(f3.failedAttempts, 3);
  assert.equal(f3.remainingMs, PARENT_GATE_LOCKOUT_MS);

  // Mid-lockout (30s later) -> still locked
  assert.ok(getParentGateLockoutRemainingMs(t0 + 32_000) > 0);
  // After 61s -> unlocked
  assert.equal(getParentGateLockoutRemainingMs(t0 + 63_000), 0);
});

check('Multi-child profiles switch cleanly and never store phone numbers or emails', () => {
  const c1 = addChildProfile({ nickname: 'Amina', gradeId: 'grade-3', buddyAccessory: 'scarf' });
  const c2 = addChildProfile({ nickname: 'Kamau', gradeId: 'grade-5', buddyAccessory: 'cap' });

  const all = getManagedChildProfiles();
  assert.ok(all.length >= 2);
  for (const child of all) {
    assert.equal('phone' in child, false, 'Child profile must never contain phone');
    assert.equal('email' in child, false, 'Child profile must never contain email');
  }

  switchActiveChildProfile(c2.id);
  assert.equal(getActiveChildProfile()?.id, c2.id);
  switchActiveChildProfile(c1.id);
  assert.equal(getActiveChildProfile()?.id, c1.id);
});

check('Parent consent records timestamp and Day 3 guest reminder activates after 72h', () => {
  const consent = recordParentConsent({ parentMethod: 'phone_otp' });
  assert.ok(Date.parse(consent.consentedAt) > 0);
  assert.equal(consent.parentMethod, 'phone_otp');

  const now = new Date('2026-05-15T12:00:00Z');
  assert.equal(shouldShowGuestDay3Reminder('2026-05-14T12:00:00Z', now), false);
  assert.equal(shouldShowGuestDay3Reminder('2026-05-12T10:00:00Z', now), true);
});

check('ParentDashboard includes Relaxed/Regular/Serious goals, 20:00-06:00 EAT quiet hours, league toggle & data privacy controls', () => {
  const src = fs.readFileSync(path.resolve('src/components/parent/ParentDashboard.tsx'), 'utf8');
  assert.ok(src.includes('Relaxed (5 min)'));
  assert.ok(src.includes('Regular (10 min)'));
  assert.ok(src.includes('Serious (15 min)'));
  assert.ok(src.includes('20:00') && src.includes('06:00'));
  assert.ok(src.includes('Weekly Class League'));
  assert.ok(src.includes('Download Child Data'));
  assert.ok(src.includes('Delete Child Profile'));
});

console.log(`ALL ${passed} PARENT GATE & ACCOUNTS CHECKS PASSED.`);
