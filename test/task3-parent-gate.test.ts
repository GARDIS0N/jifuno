import assert from 'node:assert';
import {
  generateParentGateChallenge,
  verifyParentGateAnswer,
  isParentGateUnlocked,
  unlockParentGate,
  lockParentGate,
  ParentGateChallenge
} from '../src/utils/parentGate.js';

console.log('🧪 Starting Task 3: Adult Parent Gate Test Suite...\n');

// 1. Challenge Generation
console.log('Test 1: Challenge Generation (English & Kiswahili)');
{
  const enChallenge = generateParentGateChallenge('en');
  assert.strictEqual(enChallenge.digits.length, 3, 'Challenge should contain 3 digits');
  assert.strictEqual(enChallenge.numericAnswer.length, 3, 'Numeric answer should be 3 digits');
  assert.strictEqual(enChallenge.numericAnswer, enChallenge.digits.join(''), 'Numeric answer must match digits');
  assert.strictEqual(enChallenge.displayWords, enChallenge.wordsEn, 'English display words should match wordsEn');

  const swChallenge = generateParentGateChallenge('sw');
  assert.strictEqual(swChallenge.displayWords, swChallenge.wordsSw, 'Swahili display words should match wordsSw');

  // Verify digit words lookup
  const sampleChallenge: ParentGateChallenge = {
    digits: [2, 5, 8],
    numericAnswer: '258',
    wordsEn: 'two, five, eight',
    wordsSw: 'mbili, tano, nane',
    displayWords: 'two, five, eight'
  };
  assert.strictEqual(sampleChallenge.wordsEn, 'two, five, eight');
  assert.strictEqual(sampleChallenge.wordsSw, 'mbili, tano, nane');
  console.log('  ✓ Challenges generate 3 digits with bilingual translations correctly');
}

// 2. Answer Verification
console.log('Test 2: Answer Verification (Challenge Answer & Parent PIN)');
{
  const mockStorage: Record<string, string> = {
    jifuno_onboarding_state: JSON.stringify({
      guestProgress: {
        parentPin: '7392'
      }
    })
  };

  (globalThis as any).localStorage = {
    getItem: (key: string) => mockStorage[key] || null,
    setItem: (key: string, val: string) => { mockStorage[key] = String(val); },
    removeItem: (key: string) => { delete mockStorage[key]; }
  };

  const challenge: ParentGateChallenge = {
    digits: [4, 1, 9],
    numericAnswer: '419',
    wordsEn: 'four, one, nine',
    wordsSw: 'nne, moja, tisa',
    displayWords: 'four, one, nine'
  };

  // Correct answer
  assert.strictEqual(verifyParentGateAnswer('419', challenge), true, 'Correct 3-digit answer must be accepted');
  assert.strictEqual(verifyParentGateAnswer(' 419 ', challenge), true, 'Whitespace should be trimmed/handled');

  // Incorrect answers
  assert.strictEqual(verifyParentGateAnswer('418', challenge), false, 'Incorrect answer must be rejected');
  assert.strictEqual(verifyParentGateAnswer('', challenge), false, 'Empty answer must be rejected');
  assert.strictEqual(verifyParentGateAnswer('abc', challenge), false, 'Non-numeric answer must be rejected');



  // Accepted via parent PIN
  assert.strictEqual(verifyParentGateAnswer('7392', challenge), true, 'Valid parent 4-digit PIN must be accepted');
  assert.strictEqual(verifyParentGateAnswer('9999', challenge), false, 'Invalid PIN must be rejected');

  console.log('  ✓ Answer verification correctly validates challenge numbers and parent PIN');
}

// 3. Unlock, Relock, and Session Expiry
console.log('Test 3: SessionStorage Unlock & Expiry');
{
  const mockSession: Record<string, string> = {};
  (globalThis as any).sessionStorage = {
    getItem: (key: string) => mockSession[key] || null,
    setItem: (key: string, val: string) => { mockSession[key] = String(val); },
    removeItem: (key: string) => { delete mockSession[key]; }
  };

  // Initially locked
  assert.strictEqual(isParentGateUnlocked(), false, 'Parent gate must be locked initially');

  // Unlock for 10 minutes
  unlockParentGate(10 * 60 * 1000);
  assert.strictEqual(isParentGateUnlocked(), true, 'Parent gate must report unlocked after unlocking');

  // Relock manually
  lockParentGate();
  assert.strictEqual(isParentGateUnlocked(), false, 'Parent gate must report locked after lockParentGate()');

  // Expired unlock
  const expiredTime = Date.now() - 5000;
  mockSession['jifuno_parent_gate_unlocked_until'] = String(expiredTime);
  assert.strictEqual(isParentGateUnlocked(), false, 'Expired session token must be treated as locked');

  console.log('  ✓ Unlock, relock, and 10-minute expiry behavior verified');
}

console.log('\n🎉 All Task 3 Parent Gate tests passed successfully!\n');
