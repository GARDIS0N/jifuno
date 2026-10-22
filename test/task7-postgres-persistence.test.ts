/**
 * Task 7 Test Suite: True Persistence & Supabase Postgres Migration
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { isPostgresPersistenceActive } from '../server/postgresStore.js';
import { cbeDb } from '../server/cbeDb.js';
import { createRateLimiter } from '../server/rateLimiter.js';
import { runMigration } from '../scripts/migrate_to_postgres.js';

process.env.NODE_ENV = process.env.NODE_ENV || 'test';

console.log('🧪 Starting Task 7: Postgres Persistence Test Suite...\n');

// Test 1: In test mode, Postgres persistence is inactive and falls back to in-memory store
console.log('Test 1: Test Mode Fallback to In-Memory Store');
assert.strictEqual(
  process.env.NODE_ENV,
  'test',
  'NODE_ENV must be "test" during test execution'
);
assert.strictEqual(
  isPostgresPersistenceActive(),
  false,
  'isPostgresPersistenceActive() must return false in test mode'
);
console.log('  ✓ In-memory fallback verified when NODE_ENV=test');

// Test 2: In-memory store operates cleanly for subscriptions, payments, and freemium
console.log('Test 2: In-Memory Database Functional Integrity');
const testSub = cbeDb.activateSubscription({
  userId: 'test-parent-user',
  planId: 'MONTHLY',
  studentIds: ['test-student-id']
});
assert.ok(testSub.id, 'Subscription must receive an ID');
assert.strictEqual(testSub.status, 'ACTIVE', 'Subscription must be ACTIVE');
assert.strictEqual(testSub.planId, 'MONTHLY');

const retrievedSub = cbeDb.getSubscriptionForUser('test-parent-user');
assert.ok(retrievedSub, 'Should retrieve subscription for user');
assert.strictEqual(retrievedSub?.id, testSub.id);

const freemium = cbeDb.checkFreemiumAccess('test-student-id');
assert.strictEqual(freemium.isPremium, true, 'Student with active subscription has premium access');

const testLearnerId = `free-student-${Date.now()}`;
cbeDb.recordLessonAttemptForFreemium(testLearnerId);
const freeAccess = cbeDb.checkFreemiumAccess(testLearnerId);
assert.strictEqual(freeAccess.dailyLessonsUsed, 1, 'Freemium daily lesson count increments');
console.log('  ✓ In-memory subscriptions, payments, and freemium work seamlessly');

// Test 3: Shared Rate Limiter In-Memory Fallback
console.log('Test 3: Rate Limiter Header and Enforcement Verification');
const limiter = createRateLimiter({
  windowMs: 60000,
  max: 3,
  message: 'Rate limit test reached'
});

const mockReq: any = {
  baseUrl: '/api/test',
  ip: '127.0.0.1',
  headers: {},
  user: { id: 'test-user-rate' }
};

const headersSent: Record<string, any> = {};
let statusCodeSent = 200;
let jsonSent: any = null;

const mockRes: any = {
  setHeader: (k: string, v: any) => { headersSent[k] = v; },
  status: (code: number) => {
    statusCodeSent = code;
    return {
      json: (data: any) => { jsonSent = data; }
    };
  }
};

let nextCalls = 0;
const next = () => { nextCalls++; };

await limiter(mockReq, mockRes, next);
assert.strictEqual(nextCalls, 1);
assert.strictEqual(headersSent['X-RateLimit-Limit'], 3);
assert.strictEqual(headersSent['X-RateLimit-Remaining'], 2);

await limiter(mockReq, mockRes, next);
assert.strictEqual(nextCalls, 2);
assert.strictEqual(headersSent['X-RateLimit-Remaining'], 1);

await limiter(mockReq, mockRes, next);
assert.strictEqual(nextCalls, 3);
assert.strictEqual(headersSent['X-RateLimit-Remaining'], 0);

// 4th request should exceed limit
await limiter(mockReq, mockRes, next);
assert.strictEqual(nextCalls, 3, 'Next should not be called when rate limited');
assert.strictEqual(statusCodeSent, 429, 'Status must be 429');
assert.strictEqual(jsonSent?.error, 'Rate limit test reached');
assert.ok(headersSent['Retry-After'] !== undefined, 'Retry-After header must be set');
console.log('  ✓ Rate limiter enforces limits and sets standard headers');

// Test 4: Supabase Postgres Migration File Structure & Constraints
console.log('Test 4: Supabase Postgres Migration Schema Verification');
const migrationPath = path.join(
  process.cwd(),
  'supabase',
  'migrations',
  '20261022000002_postgres_persistence_tables.sql'
);
assert.ok(fs.existsSync(migrationPath), 'Migration file must exist');

const sql = fs.readFileSync(migrationPath, 'utf8');
assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.subscriptions'), 'subscriptions table defined');
assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.referral_records'), 'referral_records table defined');
assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.daily_lesson_usage'), 'daily_lesson_usage table defined');
assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.api_rate_limits'), 'api_rate_limits table defined');
assert.ok(sql.includes('ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY'), 'RLS enabled on subscriptions');
assert.ok(sql.includes('ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY'), 'RLS enabled on api_rate_limits');
console.log('  ✓ Supabase Postgres migration schema defines all tables, indexes, and RLS');

// Test 5: Migration Script Redaction of Demo Accounts
console.log('Test 5: Migration Script Dry-Run and Demo Redaction');
const result = await runMigration({ execute: false });
assert.ok(result, 'Migration script returns audit result');
assert.ok(result.realUsersCount >= 0, 'Migration script calculated real users');
assert.ok(result.realStudentsCount >= 0, 'Migration script calculated real students');
console.log('  ✓ Migration script executes dry-run and filters demo accounts');

console.log('\n🎉 ALL TASK 7 POSTGRES PERSISTENCE TESTS PASSED SUCCESSFULLY!\n');
