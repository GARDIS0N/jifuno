import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { cbeDb } from '../server/cbeDb.js';
import { isPostgresPersistenceActive } from '../server/postgresStore.js';
import { syncSubscriptionFromPostgres } from '../server/subscriptionSync.js';

console.log('🧪 Server subscriptions: durable table + cross-instance sync\n');

assert.strictEqual(isPostgresPersistenceActive(), false, 'tests must run without Postgres persistence');

console.log('Test 1: sync is a harmless no-op when Postgres persistence is off');
{
  const userId = `user-sync-${Date.now()}`;
  await syncSubscriptionFromPostgres(userId, `student-${userId}`);
  await syncSubscriptionFromPostgres('');
  assert.strictEqual(cbeDb.getSubscriptionForUser(userId), undefined, 'no subscription is invented');
  console.log('  ✓ no-op without Postgres');
}

console.log('Test 2: upsertSubscription({ persist: false }) updates memory and keeps one row per user');
{
  const userId = `user-upsert-${Date.now()}`;
  const first = cbeDb.activateSubscription({ userId, planId: 'MONTHLY', studentIds: [`student-a-${userId}`] }, { persist: false });
  const again = cbeDb.upsertSubscription({ ...first, planId: 'WEEKLY' }, { persist: false });
  assert.strictEqual(again.planId, 'WEEKLY');
  assert.strictEqual(cbeDb.getSubscriptions(userId).length, 1, 'one subscription per user in memory');
  console.log('  ✓ in-memory upsert semantics preserved');
}

console.log('Test 3: migration defines a server-only table that cannot be reached by clients');
{
  const dir = path.resolve(process.cwd(), 'supabase/migrations');
  const file = fs.readdirSync(dir).find(f => f.includes('server_subscriptions'));
  assert.ok(file, 'server_subscriptions migration exists');
  const sql = fs.readFileSync(path.join(dir, file!), 'utf8');
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.server_subscriptions'), 'table defined');
  assert.ok(sql.includes('parent_user_id uuid NOT NULL UNIQUE'), 'one row per parent');
  assert.ok(sql.includes('student_ids text[]'), 'covers multiple learners');
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'), 'RLS enabled');
  assert.ok(sql.includes('REVOKE ALL ON public.server_subscriptions FROM anon, authenticated'), 'no client grants');
  assert.ok(!/CREATE POLICY/i.test(sql), 'no policies: service role only');
  assert.ok(!/DROP TABLE|ALTER TABLE public\.subscriptions|DELETE FROM/i.test(sql), 'additive only');
  console.log('  ✓ migration is additive and server-only');
}

console.log('\n✅ Server subscriptions tests passed');
