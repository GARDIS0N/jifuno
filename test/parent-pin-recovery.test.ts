process.env.NODE_ENV = 'test';
process.env.PARENT_SESSION_SECRET = 'test-parent-session-secret-0123456789abcdef';

import express from 'express';
import { AddressInfo } from 'net';
import { apiRouter } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';
import { normalizeParentPhone, hashPin, verifyPin, MAX_PIN_ATTEMPTS } from '../server/parentRecovery.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}

console.log('===========================================================');
console.log('🧪 PARENT PIN RECOVERY TEST SUITE');
console.log('===========================================================');

console.log('\n--- 1. Phone normalisation and PIN hashing ---');
assert(normalizeParentPhone('0712 345 678') === '0712345678', 'strips spaces');
assert(normalizeParentPhone('+254712345678') === '0712345678', '+254 prefix becomes local 07...');
assert(normalizeParentPhone('254712345678') === '0712345678', '254 prefix becomes local 07...');
const h = hashPin('1234');
assert(!h.includes('1234') && h.includes(':'), 'hash is salted and does not contain the PIN');
assert(verifyPin('1234', h) && !verifyPin('4321', h), 'verifyPin accepts the right PIN only');
assert(hashPin('1234') !== h, 'same PIN hashes differently each time (random salt)');

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function post(path: string, body: any) {
  ipCounter++;
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.9.${ipCounter}.1` },
    body: JSON.stringify(body)
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

const phone = '0712000111';
const payload = {
  name: 'Wanjiru',
  email: `${phone}@parent.jifuno.ke`,
  role: 'STUDENT',
  gradeId: 'grade-4',
  consentAgreedAt: new Date().toISOString(),
  parentPhone: phone,
  parentPin: '2468'
};

try {
  console.log('\n--- 2. Registration stores credentials but never returns them ---');
  const reg = await post('/auth/register', payload);
  assert(reg.status === 200 && reg.json.success === true, 'registration succeeds');
  assert(!('parentPinHash' in reg.json.user), 'response has no parentPinHash');
  assert(!JSON.stringify(reg.json).includes('2468'), 'response never contains the raw PIN');
  const stored = cbeDb.findUserByEmail(payload.email);
  assert(Boolean(stored?.parentPinHash) && stored?.parentPhone === phone, 'server stored phone and a PIN hash');
  assert(stored?.parentPinHash !== '2468', 'stored value is a hash, not the PIN');

  console.log('\n--- 3. Registration validation ---');
  const badPin = await post('/auth/register', { ...payload, email: 'x1@parent.jifuno.ke', parentPhone: '0712999000', parentPin: '12' });
  assert(badPin.status === 400, 'rejects a PIN that is not 4 digits');
  const badPhone = await post('/auth/register', { ...payload, email: 'x2@parent.jifuno.ke', parentPhone: '071', parentPin: '1234' });
  assert(badPhone.status === 400, 'rejects a too-short phone number');
  const dup = await post('/auth/register', payload);
  assert(dup.status === 409, 'second registration with the same phone is a 409');

  console.log('\n--- 4. Login with phone + PIN ---');
  const ok = await post('/auth/parent-login', { parentPhone: '+254712000111', parentPin: '2468' });
  assert(ok.status === 200 && ok.json.user?.name === 'Wanjiru', 'correct phone (any format) + PIN logs in');
  assert(!('parentPinHash' in (ok.json.user || {})), 'login response has no PIN hash');
  const unknown = await post('/auth/parent-login', { parentPhone: '0799999999', parentPin: '2468' });
  const wrong = await post('/auth/parent-login', { parentPhone: phone, parentPin: '0000' });
  assert(unknown.status === 401 && wrong.status === 401 && unknown.json.error === wrong.json.error,
    'unknown phone and wrong PIN give the same response');
  const malformed = await post('/auth/parent-login', { parentPhone: phone, parentPin: 'abcd' });
  assert(malformed.status === 400, 'non-numeric PIN is rejected');

  console.log('\n--- 5. Lockout after repeated wrong PINs ---');
  // one wrong PIN already used above; use up the rest of the allowance
  let last: { status: number; json: any } = wrong;
  for (let i = 1; i < MAX_PIN_ATTEMPTS; i++) {
    last = await post('/auth/parent-login', { parentPhone: phone, parentPin: '1111' });
  }
  assert(last.status === 401, `wrong PINs stay 401 up to attempt ${MAX_PIN_ATTEMPTS}`);
  const locked = await post('/auth/parent-login', { parentPhone: phone, parentPin: '2468' });
  assert(locked.status === 423, 'account is locked even for the correct PIN');
  assert(typeof locked.json.retryAfterSeconds === 'number' && locked.json.retryAfterSeconds > 0, 'lockout reports retryAfterSeconds');

  console.log('\n--- 6. Lock expires ---');
  const u = cbeDb.findUserByEmail(payload.email)!;
  u.pinLockedUntil = new Date(Date.now() - 1000).toISOString();
  const after = await post('/auth/parent-login', { parentPhone: phone, parentPin: '2468' });
  assert(after.status === 200, 'login works again once the lock has expired');
  assert((cbeDb.findUserByEmail(payload.email)!.pinFailedAttempts || 0) === 0, 'failure counter resets after success');
} finally {
  server.close();
}

console.log(`\nRESULTS: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
console.log('🎉 PARENT PIN RECOVERY TESTS PASSED');
