process.env.NODE_ENV = 'test';
process.env.PARENT_SESSION_SECRET = 'test-adaptive-parent-secret-0123456789abcdef';

import express from 'express';
import { AddressInfo } from 'net';
import { apiRouter } from '../server/apiRouter.js';
import { issueParentSessionToken } from '../server/parentSession.js';
import { cbeDb } from '../server/cbeDb.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}

console.log('===========================================================');
console.log('🔒 ADAPTIVE DIFFICULTY API: PARENT PROXIMITY ENDPOINT & ACCESS CONTROL');
console.log('===========================================================');

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function call(method: string, urlPath: string, token?: string) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.7.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

async function asProduction<T>(fn: () => Promise<T>): Promise<T> {
  const prevEnv = process.env.NODE_ENV;
  const prevDemo = process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;
  try {
    return await fn();
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevDemo !== undefined) process.env.ALLOW_DEMO_ACCOUNTS = prevDemo;
  }
}

const AMINA = 'student-amina-01';
const AMINA_USER = 'user-student-amina';
const PARENT_USER = 'user-parent-mama';
const OTHER_USER = 'user-student-other-adaptive';
const OTHER = 'student-other-adaptive-01';

if (!cbeDb.findUserById(OTHER_USER)) {
  cbeDb.createUser({
    id: OTHER_USER,
    name: 'Unrelated Learner',
    email: 'other-adaptive@example.com',
    role: 'STUDENT',
    avatar: 'cheetah',
    createdAt: new Date().toISOString(),
    studentProfileId: OTHER
  } as any);
}
if (!cbeDb.getStudentProfile(OTHER)) {
  cbeDb.createStudent({ ...cbeDb.getStudentProfile(AMINA)!, id: OTHER, userId: OTHER_USER, fullName: 'Unrelated Learner' });
}

const aminaToken = issueParentSessionToken(AMINA_USER)!.token;
const parentToken = issueParentSessionToken(PARENT_USER)!.token;
const otherToken = issueParentSessionToken(OTHER_USER)!.token;

async function main() {
  console.log('\n--- Setup ---');
  assert(
    Boolean(cbeDb.getParentProfile(PARENT_USER)?.childrenStudentIds.includes(AMINA)),
    'Seeded parent is linked to Amina'
  );
  // Give Amina enough answers on one skill for proximity to be shown.
  for (let i = 0; i < 6; i++) {
    cbeDb.recordSkillAttempt(AMINA, 'substrand-multiplication', 'EASY', true);
  }
  assert(cbeDb.getSkillRatings(AMINA)[0]?.attempts === 6, 'Amina has six recorded answers on one skill');

  const url = `/parent/child/${AMINA}/skill-proximity`;

  console.log('\n--- Production: who may read a child\'s skill proximity ---');
  await asProduction(async () => {
    const anon = await call('GET', url);
    assert(anon.status === 401, 'Anonymous caller is refused (401)');

    const linkedParent = await call('GET', url, parentToken);
    assert(linkedParent.status === 200, 'A linked parent can read it');
    assert(Array.isArray(linkedParent.json.proximity), 'Response carries a proximity list');
    const skill = linkedParent.json.proximity?.[0];
    assert(Boolean(skill) && skill.skillId === 'substrand-multiplication', 'Proximity is reported for the practised skill');
    assert(typeof skill?.skillName === 'string' && skill.skillName.length > 0, 'Each skill has a readable name');
    assert(skill?.enoughData === true, 'Six answers is enough data to show proximity');
    assert(skill?.percent >= 0 && skill?.percent <= 100, 'Percent is within 0-100');
    assert(
      ['JUST_STARTING', 'BUILDING', 'CLOSE', 'SECURE'].includes(skill?.label),
      'Label is one of the known proximity labels'
    );

    const self = await call('GET', url, aminaToken);
    assert(self.status === 200, 'The learner can read their own proximity');

    const stranger = await call('GET', url, otherToken);
    assert(stranger.status === 403, 'An unrelated learner is refused (403)');
    assert(stranger.json.proximity === undefined, 'A refused request leaks no proximity data');

    const missing = await call('GET', '/parent/child/student-does-not-exist/skill-proximity', parentToken);
    assert(missing.status === 404, 'An unknown learner returns 404');
  });

  console.log('\n--- Adaptive questions endpoint uses ratings ---');
  const adaptive = await call('GET', `/learning/adaptive-questions?learnerId=${AMINA}&gradeId=grade-4&subStrandId=substrand-multiplication&count=4`);
  assert(adaptive.status === 200 && adaptive.json.success === true, 'Adaptive questions endpoint responds');
  assert(adaptive.json.items?.length === 4, 'Returns the requested number of questions');
  const support = adaptive.json.supportBySkill?.['substrand-multiplication'];
  assert(Boolean(support), 'Returns a support plan for the skill being practised');
  assert(support?.state === 'CRUISING' && support?.offerChallengeRound === true, 'Six correct answers in a row puts the skill in a cruising state');
  const leaked = JSON.stringify(adaptive.json.items || []);
  assert(
    !leaked.includes('correctOptionId') && !leaked.includes('fillBlankAnswers') && !leaked.includes('numericAnswer'),
    'Adaptive questions still have their answer keys stripped'
  );

  console.log('\n--- Production: a child\'s learning state is never exposed to strangers ---');
  const adaptiveUrl = `/learning/adaptive-questions?learnerId=${AMINA}&gradeId=grade-4&subStrandId=substrand-multiplication&count=4`;
  await asProduction(async () => {
    const anon = await call('GET', adaptiveUrl);
    assert(anon.status === 200 && anon.json.items?.length === 4, 'Anonymous callers still get a generic set of questions');
    assert(
      Object.keys(anon.json.supportBySkill || {}).length === 0,
      'Anonymous callers get no support plan (no struggling/cruising state leaks)'
    );

    const stranger = await call('GET', adaptiveUrl, otherToken);
    assert(
      Object.keys(stranger.json.supportBySkill || {}).length === 0,
      'An unrelated learner gets no support plan for someone else\'s child'
    );

    const self = await call('GET', adaptiveUrl, aminaToken);
    assert(Boolean(self.json.supportBySkill?.['substrand-multiplication']), 'The learner gets their own support plan');

    const parent = await call('GET', adaptiveUrl, parentToken);
    assert(Boolean(parent.json.supportBySkill?.['substrand-multiplication']), 'A linked parent gets the support plan');
  });

  console.log('\n===========================================================');
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');
  await new Promise<void>((resolve) => {
    server.closeAllConnections?.();
    server.close(() => resolve());
  });
  process.exitCode = failed > 0 ? 1 : 0;
}

main().catch(async err => {
  console.error(err);
  await new Promise<void>((resolve) => {
    server.closeAllConnections?.();
    server.close(() => resolve());
  });
  process.exitCode = 1;
});
