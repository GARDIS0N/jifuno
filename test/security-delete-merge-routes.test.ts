/**
 * Regression tests for the pre-launch security audit (2026-10-27):
 *  - POST /api/privacy/delete-data and POST /api/auth/merge-anonymous must never
 *    answer "success" for work that was not done when a real backend is configured.
 *  - Without a valid session in production, both routes must answer 401.
 *  - Both routes must run the database call as the signed-in caller (token-scoped
 *    client), not through the shared anon-key client.
 *  - The hardening migration must contain the authorization checks it promises.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import express from 'express';

console.log('🧪 Security: delete-data / merge-anonymous route hardening\n');

const savedEnv = { ...process.env };
function restoreEnv() {
  for (const k of Object.keys(process.env)) if (!(k in savedEnv)) delete process.env[k];
  Object.assign(process.env, savedEnv);
}

async function withServer(fn: (base: string) => Promise<void>) {
  const { apiRouter } = await import('../server/apiRouter.js');
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);
  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

async function post(base: string, path: string, body: unknown) {
  const res = await fetch(`${base}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  let json: any = null;
  try { json = await res.json(); } catch { /* non-JSON body */ }
  return { status: res.status, json };
}

// ---------------------------------------------------------------
// 1. Static checks on the router source
// ---------------------------------------------------------------
console.log('Test 1: Router uses token-scoped client, not the shared anon client');
{
  const src = fs.readFileSync('server/apiRouter.ts', 'utf8');
  assert(!/supabase\.rpc\(\s*'delete_learner_data'/.test(src), 'delete route must not call the RPC through the shared anon client');
  assert(!/supabase\.rpc\(\s*'merge_anonymous_progress'/.test(src), 'merge route must not call the RPC through the shared anon client');
  assert(/scoped\.rpc\(\s*'delete_learner_data'/.test(src), 'delete route must call the RPC as the signed-in caller');
  assert(/scoped\.rpc\(\s*'merge_anonymous_progress'/.test(src), 'merge route must call the RPC as the signed-in caller');
  const deleteBlock = src.slice(src.indexOf("apiRouter.post('/privacy/delete-data'"), src.indexOf("apiRouter.post('/auth/merge-anonymous'"));
  assert(!/isParent/.test(deleteBlock), 'delete route must not authorize every PARENT to delete any learner');
  console.log('  ✓ Routes run database calls as the caller; no blanket parent authorization');
}

// ---------------------------------------------------------------
// 2. Production + configured backend + no session => 401, never fake success
// ---------------------------------------------------------------
console.log('Test 2: Production without a session answers 401 (no fabricated success)');
await (async () => {
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.SUPABASE_URL = 'https://testproject.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'a'.repeat(40);
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.VITE_SUPABASE_ANON_KEY;
  try {
    await withServer(async base => {
      const del = await post(base, '/privacy/delete-data', { learnerId: '00000000-0000-4000-8000-000000000001' });
      assert.strictEqual(del.status, 401, 'delete-data must be 401 without a session in production');
      assert.notStrictEqual(del.json?.success, true, 'delete-data must not claim success');

      const merge = await post(base, '/auth/merge-anonymous', {
        anonLearnerId: '00000000-0000-4000-8000-000000000002',
        targetLearnerId: '00000000-0000-4000-8000-000000000003'
      });
      assert.strictEqual(merge.status, 401, 'merge-anonymous must be 401 without a session in production');
      assert.notStrictEqual(merge.json?.success, true, 'merge-anonymous must not claim success');
    });
  } finally {
    restoreEnv();
  }
  console.log('  ✓ delete-data and merge-anonymous both return 401 and no success flag');
})();

// ---------------------------------------------------------------
// 3. Demo / local mode still works and is labelled as demo
// ---------------------------------------------------------------
console.log('Test 3: Demo mode keeps working and is labelled demo');
await (async () => {
  process.env.NODE_ENV = 'development';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.VITE_SUPABASE_ANON_KEY;
  try {
    await withServer(async base => {
      const del = await post(base, '/privacy/delete-data', { learnerId: 'student-does-not-exist' });
      assert.strictEqual(del.status, 200);
      assert.strictEqual(del.json?.demo, true, 'demo delete must be labelled demo');

      const merge = await post(base, '/auth/merge-anonymous', { anonLearnerId: 'guest-1', targetLearnerId: 'user-1' });
      assert.strictEqual(merge.status, 200);
      assert.strictEqual(merge.json?.demo, true, 'demo merge must be labelled demo');

      const missing = await post(base, '/auth/merge-anonymous', { anonLearnerId: 'guest-1' });
      assert.strictEqual(missing.status, 400, 'merge must still validate required fields');
    });
  } finally {
    restoreEnv();
  }
  console.log('  ✓ Demo mode unchanged apart from the demo flag');
})();

// ---------------------------------------------------------------
// 4. Migration contents
// ---------------------------------------------------------------
console.log('Test 4: Hardening migration contains the promised checks');
{
  const sql = fs.readFileSync('supabase/migrations/20261027_01_security_definer_hardening.sql', 'utf8');
  assert(/only guest progress can be merged/.test(sql), 'merge must refuse registered source accounts');
  assert(/u\.is_anonymous/.test(sql), 'merge must check auth.users.is_anonymous');
  for (const table of [
    'attempts', 'review_queue', 'skill_mastery', 'lesson_progress', 'reports', 'learner_stats',
    'learner_badges', 'onboarding_state', 'weekly_learner_summaries', 'analytics_events',
    'parent_link_codes', 'parent_controls', 'family_rewards', 'profiles'
  ]) {
    assert(new RegExp(`DELETE FROM public\\.${table}\\b`).test(sql), `delete_learner_data must purge ${table}`);
  }
  assert(/is_parent_of_learner\(v_target_id\)/.test(sql), 'delete must allow the linked parent');
  assert(/Access denied: you may only delete/.test(sql), 'delete must refuse other learners instead of redirecting');
  assert(/p_parent = \(select auth\.uid\(\)\) or public\.is_admin\(\)/.test(sql), 'subscription probe must be limited to self or admin');
  assert(!/DROP\s+(TABLE|COLUMN|POLICY)/i.test(sql), 'migration must not drop tables, columns or policies');
  console.log('  ✓ Migration contents verified');
}

console.log('\n✅ ALL SECURITY ROUTE TESTS PASSED');
process.exit(0);
