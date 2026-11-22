process.env.NODE_ENV = 'test';

import express from 'express';
import fs from 'fs';
import path from 'path';
import { AddressInfo } from 'net';
import { apiRouter, ONBOARDING_EVENT_NAMES } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}

console.log('===========================================================');
console.log('📈 FRONT END / BACK END ALIGNMENT: ANALYTICS + RESPONSE SHAPES');
console.log('===========================================================');

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function call(method: string, urlPath: string, body?: unknown) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.9.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

async function main() {
  console.log('\n--- Event names stay in sync with src/services/analytics.ts ---');
  const analyticsSource = fs.readFileSync(path.join(process.cwd(), 'src', 'services', 'analytics.ts'), 'utf8');
  const unionBlock = analyticsSource.match(/export type OnboardingAnalyticsEventName =([\s\S]*?);/)?.[1] ?? '';
  const frontEndNames = [...unionBlock.matchAll(/'([a-z_]+)'/g)].map(m => m[1]).sort();
  const backEndNames = [...ONBOARDING_EVENT_NAMES].sort();
  assert(frontEndNames.length > 0, 'Parsed the front-end event union');
  assert(JSON.stringify(frontEndNames) === JSON.stringify(backEndNames), 'Back-end allowed events equal the front-end event union');

  console.log('\n--- POST /api/analytics ---');
  const before = cbeDb.getOnboardingEvents(5000).length;
  const payload = {
    event: 'grade_selected',
    timestamp: new Date().toISOString(),
    epochMs: Date.now(),
    anonymousUserId: 'anon-test-1',
    properties: { gradeId: 'grade-4' }
  };
  const ok = await call('POST', '/analytics', payload);
  assert(ok.status === 202 && ok.json.success === true, 'Accepts the exact payload trackEvent() sends (no auth needed)');
  const stored = cbeDb.getOnboardingEvents(1)[0];
  assert(cbeDb.getOnboardingEvents(5000).length === before + 1, 'Event is stored');
  assert(stored?.event === 'grade_selected' && stored.properties.gradeId === 'grade-4', 'Stored event keeps name and properties');

  const unknown = await call('POST', '/analytics', { ...payload, event: 'drop_table' });
  assert(unknown.status === 400, 'Rejects unknown event names');
  const notObject = await call('POST', '/analytics', [1, 2, 3]);
  assert(notObject.status === 400, 'Rejects non-object payloads');

  const huge = await call('POST', '/analytics', { ...payload, properties: { blob: 'x'.repeat(5000) } });
  assert(huge.status === 202, 'Oversized properties do not fail the request');
  assert(Object.keys(cbeDb.getOnboardingEvents(1)[0].properties).length === 0, 'Oversized properties are dropped, not stored');

  const badTime = await call('POST', '/analytics', { ...payload, timestamp: 'not-a-date', epochMs: 'x', anonymousUserId: 42 });
  assert(badTime.status === 202, 'Malformed timestamp / epochMs / id are tolerated');
  const last = cbeDb.getOnboardingEvents(1)[0];
  assert(!Number.isNaN(Date.parse(last.timestamp)) && typeof last.epochMs === 'number' && last.anonymousUserId === 'anon-learner', 'Malformed fields fall back to safe values');

  console.log('\n--- GET /api/learning/recommended-lesson ---');
  const rec = await call('GET', '/learning/recommended-lesson?learnerId=student-amina&gradeId=grade-4');
  assert(rec.status === 200 && rec.json.success === true && Boolean(rec.json.recommendation), 'Still returns { success, recommendation }');
  assert(rec.json.recommended_lesson_id === rec.json.recommendation.questId, 'Adds flat recommended_lesson_id the client expects');
  assert(rec.json.grade_id === 'grade-4', 'Adds flat grade_id the client expects');

  console.log('\n--- POST /api/reports ---');
  const report = await call('POST', '/reports', { questionId: 'q-test-1', learnerId: 'student-amina', note: 'Typo in option B' });
  assert(report.status === 200 && report.json.success === true, 'Report accepted');
  assert(typeof report.json.id === 'string' && report.json.id === report.json.report.id, 'Top-level id matches report.id');

  console.log('\n--- POST /api/privacy/delete-data ---');
  const del = await call('POST', '/privacy/delete-data', { learnerId: 'student-analytics-test-nobody' });
  assert(del.status === 200 && del.json.success === true && typeof del.json.message === 'string', 'Delete response always carries a message');

  console.log('\n===========================================================');
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');
  server.close();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  server.close();
  process.exit(1);
});
