process.env.NODE_ENV = 'test';
const SECRET = 'test-parent-session-secret-0123456789abcdef';
process.env.PARENT_SESSION_SECRET = SECRET;

import express from 'express';
import fs from 'fs';
import path from 'path';
import { AddressInfo } from 'net';
import { apiRouter } from '../server/apiRouter.js';
import {
  issueParentSessionToken,
  verifyParentSessionToken,
  PARENT_SESSION_TTL_MS
} from '../server/parentSession.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}

console.log('===========================================================');
console.log('🧪 PARENT SESSION TOKEN TEST SUITE');
console.log('===========================================================');

console.log('\n--- 1. Token issue and verify ---');
const now = Date.now();
const issued = issueParentSessionToken('user-123', { now });
assert(Boolean(issued) && issued!.token.startsWith('pst.'), 'issues a pst. token');
assert(issued!.expiresAt === new Date(now + PARENT_SESSION_TTL_MS).toISOString(), 'expires after 30 days by default');
const okVerify = verifyParentSessionToken(issued!.token, { now: now + 1000 });
assert(okVerify?.userId === 'user-123', 'valid token returns the user id');

console.log('\n--- 2. Rejected tokens ---');
const [prefix, body, sig] = issued!.token.split('.');
const forgedBody = Buffer.from(JSON.stringify({ uid: 'user-999', exp: now + PARENT_SESSION_TTL_MS })).toString('base64url');
assert(verifyParentSessionToken(`${prefix}.${forgedBody}.${sig}`, { now }) === null, 'tampered payload is rejected');
assert(verifyParentSessionToken(`${prefix}.${body}.${sig.slice(0, -2)}AA`, { now }) === null, 'tampered signature is rejected');
assert(verifyParentSessionToken(issued!.token, { now: now + PARENT_SESSION_TTL_MS + 1 }) === null, 'expired token is rejected');
const otherSecret = 'another-secret-that-is-also-long-enough-123456';
assert(verifyParentSessionToken(issued!.token, { now, secret: otherSecret }) === null, 'token signed with a different secret is rejected');
assert(verifyParentSessionToken('pst.only-two', { now }) === null, 'malformed token is rejected');
assert(verifyParentSessionToken('eyJhbGciOi.JWT.like', { now }) === null, 'non-pst token is rejected');
assert(verifyParentSessionToken(undefined, { now }) === null, 'non-string input is rejected');

console.log('\n--- 3. No default secret ---');
delete process.env.PARENT_SESSION_SECRET;
assert(issueParentSessionToken('user-123') === null, 'refuses to issue a token when the secret is missing');
assert(verifyParentSessionToken(issued!.token, { now }) === null, 'refuses to verify when the secret is missing');
process.env.PARENT_SESSION_SECRET = 'too-short';
assert(issueParentSessionToken('user-123') === null, 'refuses a secret shorter than 32 characters');
process.env.PARENT_SESSION_SECRET = SECRET;

console.log('\n--- 4. End to end through the API ---');
const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function call(method: string, urlPath: string, body?: any, token?: string) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.8.${ipCounter}.1`,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

const phone = '0712555222';
// With demo auth on (test env), /auth/me falls back to a demo user instead of 401, so check it is never the parent.
const notParent = (r: { status: number; json: any }) => r.status === 401 || r.json.user?.name !== 'Achieng';
try {
  const reg = await call('POST', '/auth/register', {
    name: 'Achieng',
    email: `${phone}@parent.jifuno.ke`,
    role: 'STUDENT',
    gradeId: 'grade-4',
    consentAgreedAt: new Date().toISOString(),
    parentPhone: phone,
    parentPin: '1357'
  });
  assert(reg.status === 200, 'registered a learner with a parent PIN');

  const login = await call('POST', '/auth/parent-login', { parentPhone: phone, parentPin: '1357' });
  assert(login.status === 200 && typeof login.json.token === 'string', 'parent-login returns a token');
  assert(typeof login.json.expiresAt === 'string', 'parent-login returns expiresAt');
  assert(!JSON.stringify(login.json).includes('parentPinHash'), 'login response still has no PIN hash');

  const me = await call('GET', '/auth/me', undefined, login.json.token);
  assert(me.status === 200 && me.json.user?.name === 'Achieng', 'token authenticates /auth/me as the parent account');
  assert(!('parentPinHash' in (me.json.user || {})), '/auth/me does not leak the PIN hash');

  const tampered = login.json.token.slice(0, -3) + 'AAA';
  const bad = await call('GET', '/auth/me', undefined, tampered);
  assert(notParent(bad), 'tampered token does not authenticate as the parent');

  const expired = issueParentSessionToken(login.json.user.id, { now: Date.now() - PARENT_SESSION_TTL_MS - 1000 })!;
  const exp = await call('GET', '/auth/me', undefined, expired.token);
  assert(notParent(exp), 'expired token does not authenticate as the parent');

  const wrongSecret = issueParentSessionToken(login.json.user.id, { secret: otherSecret })!;
  const ws = await call('GET', '/auth/me', undefined, wrongSecret.token);
  assert(notParent(ws), 'token signed with the wrong secret does not authenticate as the parent');

  const ghost = issueParentSessionToken('user-that-does-not-exist')!;
  const gh = await call('GET', '/auth/me', undefined, ghost.token);
  assert(notParent(gh), 'validly signed token for an unknown user does not authenticate');

  console.log('\n--- 4b. Teacher and admin accounts can never get a PIN session ---');
  const { cbeDb } = await import('../server/cbeDb.js');
  const { hashPin } = await import('../server/parentRecovery.js');
  for (const [role, privPhone] of [['ADMIN', '0712888001'], ['TEACHER', '0712888002']] as const) {
    const privUser = {
      id: `user-priv-${role.toLowerCase()}`,
      name: `Priv ${role}`,
      email: `${privPhone}@parent.jifuno.ke`,
      role: role as any,
      avatar: 'eagle',
      createdAt: new Date().toISOString(),
      parentPhone: privPhone,
      parentPinHash: hashPin('2580')
    };
    cbeDb.createUser(privUser as any);
    const privLogin = await call('POST', '/auth/parent-login', { parentPhone: privPhone, parentPin: '2580' });
    assert(privLogin.status === 401 && !privLogin.json.token, `${role} account with a PIN gets no token from parent-login`);
    const forged = issueParentSessionToken(privUser.id)!;
    const privMe = await call('GET', '/auth/me', undefined, forged.token);
    assert(notParent(privMe) && privMe.json.user?.role !== role, `a validly signed token for a ${role} account is not accepted`);
  }

  console.log('\n--- 5. Login refuses without a secret ---');
  delete process.env.PARENT_SESSION_SECRET;
  const noSecret = await call('POST', '/auth/parent-login', { parentPhone: phone, parentPin: '1357' });
  assert(noSecret.status === 503 && !noSecret.json.token, 'parent-login returns 503 and no token when the secret is missing');
  process.env.PARENT_SESSION_SECRET = SECRET;
} finally {
  server.close();
}

console.log('\n--- 6. Client wiring ---');
const root = process.cwd();
const apiSrc = fs.readFileSync(path.join(root, 'src/services/cbeApi.ts'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
const mwSrc = fs.readFileSync(path.join(root, 'server/authMiddleware.ts'), 'utf8');
assert(apiSrc.includes('jifuno_parent_session') && apiSrc.includes('Bearer ${parentSession.token}'), 'cbeApi stores the token and sends it as a Bearer header');
assert(apiSrc.includes('clearParentSession'), 'cbeApi exposes clearParentSession');
assert(/handleLogout[\s\S]*cbeApi\.clearParentSession\(\)/.test(appSrc), 'logout clears the parent session');
assert(mwSrc.includes('verifyParentSessionToken'), 'authMiddleware verifies parent session tokens');

console.log(`\nRESULTS: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
console.log('🎉 PARENT SESSION TESTS PASSED');
