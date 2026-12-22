import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isValidUuid, ParentService } from '../src/services/parentService.js';

let passed = 0;

function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`  PASS  ${name}`);
    });
}

async function run() {
  console.log('Running Post-P0 Guest-Session & ParentService UUID Guard regression tests...');

  await test('isValidUuid accepts canonical UUIDs and rejects guest learner IDs', () => {
    assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
    assert.equal(isValidUuid('A1B2C3D4-E5F6-4789-ABCD-EF0123456789'), true);
    assert.equal(isValidUuid('student-1797879844704'), false);
    assert.equal(isValidUuid('guest-learner'), false);
    assert.equal(isValidUuid(''), false);
    assert.equal(isValidUuid(null), false);
    assert.equal(isValidUuid(undefined), false);
  });

  await test('getParentControls returns safe defaults for non-UUID guest IDs without querying Supabase', async () => {
    const svc = new ParentService();
    const res = await svc.getParentControls('student-1797879844704');
    assert.equal(res.error, undefined);
    assert.equal(res.controls.learner_id, 'student-1797879844704');
    assert.equal(res.controls.quiet_hours_enabled, false);
    assert.deepEqual(res.controls.hidden_subject_ids, []);
  });

  await test('getMyTodayMinutes returns numeric fallback for non-UUID guest IDs without hitting 404 RPC', async () => {
    const svc = new ParentService();
    const mins = await svc.getMyTodayMinutes('student-1797879844704');
    assert.equal(typeof mins, 'number');
    assert.ok(mins >= 0);
  });

  await test('parentService.ts guards UUID-dependent Supabase queries and calls 0-arg get_my_today_minutes()', () => {
    const src = fs.readFileSync(path.resolve('src/services/parentService.ts'), 'utf8');
    // Must guard parent_controls, parent_rewards, and child progress with isValidUuid
    assert.match(src, /getParentControls[\s\S]*?isValidUuid\(learnerId\)/);
    assert.match(src, /saveParentControls[\s\S]*?isValidUuid\(controls\.learner_id\)/);
    assert.match(src, /getRewards[\s\S]*?isValidUuid\(learnerId\)/);
    assert.match(src, /createReward[\s\S]*?isValidUuid\(reward\.learner_id\)/);
    assert.match(src, /getChildSubjectProgress[\s\S]*?isValidUuid\(childId\)/);
    // Must call 0-arg get_my_today_minutes() only when authenticated session exists
    assert.match(src, /supabase\.rpc\('get_my_today_minutes'\)/);
    assert.doesNotMatch(src, /supabase\.rpc\('get_my_today_minutes',\s*\{/);
    assert.match(src, /sessionData\?\.session\?\.user/);
  });

  await test('parentService.ts preserves authenticated UUID parent/learner flow (no regressions on RPCs)', () => {
    const src = fs.readFileSync(path.resolve('src/services/parentService.ts'), 'utf8');
    assert.match(src, /supabase\.rpc\('parent_get_children_overview'\)/);
    assert.match(src, /supabase\.rpc\('parent_get_child_subject_progress'/);
    assert.match(src, /supabase\.rpc\('create_parent_link_code'\)/);
    assert.match(src, /supabase\.rpc\('redeem_parent_link_code'/);
  });

  console.log(`\nAll ${passed} Post-P0 Guest-Session Guard tests PASSED.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
