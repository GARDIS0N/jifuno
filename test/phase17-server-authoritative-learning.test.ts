/**
 * Phase 17 — Critical Security Remediation & Server-Authoritative Learning Test Suite
 *
 * Verifies:
 * 1. /api/attempts/log is disabled (410) and never inserts via service role.
 * 2. /api/check-answer requires Bearer auth, rejects questionData/learnerId, delegates to learner_submit_answer.
 * 3. Hardened Edge Function check-answer enforces allowlisted CORS, Bearer JWT, nonce validation & rate limiting.
 * 4. Migration 20261213000004 revokes anon execute, enforces 8-128 char replay IDs & once-per-session points.
 * 5. All 4 public/content/packs/v1/grade-{3,4,5,6}-questions.json files contain ZERO answer keys or explanations.
 * 6. public/sw.js bumped to v4 cache name for legacy cache invalidation.
 * 7. offlineSync.ts strips answer keys on cache, upgrades IndexedDB to v2, queues raw responses & syncs via /api/check-answer.
 * 8. DuolingoLessonModal.tsx & cbeApi.ts use server-authoritative grading and fail closed.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { sanitizeQuestionForOfflineCache } from '../src/services/offlineSync.js';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err?.message || err}`);
    failed++;
  }
}

console.log('\nRunning Phase 17 Server-Authoritative Learning & Security Tests...\n');

const apiRouter = fs.readFileSync(path.join(ROOT, 'server/apiRouter.ts'), 'utf8');
const edgeFn = fs.readFileSync(path.join(ROOT, 'supabase/functions/check-answer/index.ts'), 'utf8');
const mig17 = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261213000004_replay_guest_hardening.sql'), 'utf8');
const rb17 = fs.readFileSync(path.join(ROOT, 'supabase/migrations/rollbacks/20261213000004_replay_guest_hardening_rollback.sql'), 'utf8');
const swJs = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const offlineSyncSrc = fs.readFileSync(path.join(ROOT, 'src/services/offlineSync.ts'), 'utf8');
const cbeApiSrc = fs.readFileSync(path.join(ROOT, 'src/services/cbeApi.ts'), 'utf8');
const lessonModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/session/DuolingoLessonModal.tsx'), 'utf8');

runTest('1. /api/attempts/log is disabled (410) and has zero service-role inserts', () => {
  const idx = apiRouter.indexOf("apiRouter.post('/attempts/log'");
  assert.ok(idx !== -1);
  const block = apiRouter.slice(idx, idx + 450);
  assert.ok(block.includes('res.status(410)'));
  assert.ok(!block.includes('supabaseServer'));
  assert.ok(!block.includes(".from('attempts').insert"));
});

runTest('2. /api/check-answer requires Bearer JWT, never trusts questionData/learnerId, and delegates to learner_submit_answer', () => {
  const start = apiRouter.indexOf("apiRouter.post('/check-answer'");
  const end = apiRouter.indexOf("apiRouter.post('/attempts/log'");
  const block = apiRouter.slice(start, end);
  assert.ok(block.includes("authHeader.startsWith('Bearer ')"));
  assert.ok(block.includes("callerClient.rpc('learner_submit_answer'"));
  assert.ok(!block.includes('supabaseServer'));
  assert.ok(!block.includes('evaluateAnswer('));
  assert.ok(!block.includes('correctAnswerText'));
  assert.ok(!/const\s*\{[^}]*questionData/.test(block));
});

runTest('3. Edge Function check-answer restricts CORS, requires JWT, validates replay IDs, and rate-limits', () => {
  assert.ok(!edgeFn.includes("'Access-Control-Allow-Origin': '*'"));
  assert.ok(edgeFn.includes('ALLOWED_ORIGINS'));
  assert.ok(edgeFn.includes("authHeader.startsWith('Bearer ')"));
  assert.ok(edgeFn.includes('isRateLimited'));
  assert.ok(edgeFn.includes('cleanSession.length < 8'));
  assert.ok(edgeFn.includes('cleanNonce.length < 8'));
  assert.ok(!edgeFn.includes('SUPABASE_SERVICE_ROLE_KEY'));
});

runTest('4. Migration 20261213000004 & rollback enforce authenticated-only grading, non-null replay IDs & once-per-session points', () => {
  assert.ok(mig17.includes('REVOKE ALL ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) FROM anon'));
  assert.ok(mig17.includes('IF v_uid IS NULL THEN'));
  assert.ok(mig17.includes('char_length(v_session) < 8'));
  assert.ok(mig17.includes('char_length(v_nonce) < 8'));
  assert.ok(mig17.includes('v_already_awarded'));
  assert.ok(rb17.includes('DROP INDEX IF EXISTS public.idx_attempts_learner_q_session_correct'));
  assert.ok(!rb17.includes('GRANT EXECUTE') && !rb17.includes('DELETE FROM'));
});

runTest('5. All 4 public/content/packs/v1/grade-{3,4,5,6}-questions.json files contain ZERO answer keys or explanations', () => {
  const packs = [
    'public/content/packs/v1/grade-3-questions.json',
    'public/content/packs/v1/grade-4-questions.json',
    'public/content/packs/v1/grade-5-questions.json',
    'public/content/packs/v1/grade-6-questions.json'
  ];
  const forbidden = [
    '"correctOptionId"',
    '"correct_option_id"',
    '"correctBoolean"',
    '"correct_boolean"',
    '"fillBlankAnswers"',
    '"fill_blank_answers"',
    '"matchingPairs"',
    '"matching_pairs"',
    '"correctOrderIds"',
    '"correct_order_ids"',
    '"numericAnswer"',
    '"explanation"',
    '"swahiliExplanation"',
    '"why_wrong"'
  ];
  let totalCount = 0;
  for (const p of packs) {
    const txt = fs.readFileSync(path.join(ROOT, p), 'utf8');
    const parsed = JSON.parse(txt);
    const list = Array.isArray(parsed) ? parsed : parsed.questions || [];
    totalCount += list.length;
    for (const tok of forbidden) {
      assert.ok(!txt.includes(tok), `${p} still leaks ${tok}`);
    }
  }
  assert.ok(totalCount >= 8700, `Expected >= 8700 sanitized public pack questions, got ${totalCount}`);
});

runTest('6. public/sw.js cache bumped to jifuno-core-v4-safe-content', () => {
  assert.ok(swJs.includes("CACHE_NAME = 'jifuno-core-v4-safe-content'"));
  assert.ok(!swJs.includes('jifuno-core-v3-tokens'));
});

runTest('7. offlineSync.ts strips answer keys, upgrades IndexedDB to v2, and syncs raw responses to /api/check-answer', () => {
  assert.ok(offlineSyncSrc.includes('DB_VERSION = 2'));
  assert.ok(offlineSyncSrc.includes('purgeLegacyAnswerBearingLocalStorage'));
  assert.ok(offlineSyncSrc.includes("sendPayload('/api/check-answer'"));
  assert.ok(!offlineSyncSrc.includes("sendPayload('/api/attempts/log'"));

  const dirtyQ: any = {
    id: 'q-off-1',
    type: 'MULTIPLE_CHOICE',
    prompt: 'Test?',
    options: [{ id: 'a', text: 'One', why_wrong: 'Secret' }],
    correctOptionId: 'a',
    explanation: 'Because 1.',
    metadata: { numericAnswer: { value: 1 }, unit: 'KES' }
  };
  const cleanQ: any = sanitizeQuestionForOfflineCache(dirtyQ);
  assert.equal(cleanQ.correctOptionId, undefined);
  assert.equal(cleanQ.explanation, undefined);
  assert.equal(cleanQ.options[0].why_wrong, undefined);
  assert.equal(cleanQ.metadata.numericAnswer, undefined);
  assert.equal(cleanQ.metadata.unit, 'KES');
});

runTest('8. DuolingoLessonModal.tsx & cbeApi.ts use server-authoritative grading with double-submit guard & fail-closed behavior', () => {
  assert.ok(lessonModalSrc.includes('const handleCheckAnswer = async ()'));
  assert.ok(lessonModalSrc.includes('isSubmittingAnswer'));
  assert.ok(lessonModalSrc.includes('await cbeApi.checkAnswer('));
  assert.ok(!lessonModalSrc.includes('cbeApi.logAttempt('));
  assert.ok(cbeApiSrc.includes('authoritative: true'));
  assert.ok(cbeApiSrc.includes('offlineQueued: true'));
  assert.ok(!cbeApiSrc.includes("supabase.from('attempts').insert"));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
if (failed > 0) process.exit(1);
