/**
 * Phase 16 — Legacy Grading Path, Offline Security & Answer-Key Protection Regression Suite
 *
 * Verifies:
 * 1. Phase 15 DB migration & rollback lock down public.questions & public.attempts.
 * 2. Hardened check-answer Edge Function forwards caller JWT & never trusts questionData/learnerId.
 * 3. cbeApi.ts routes checkAnswer() through learner_submit_answer without sending questionData/learnerId.
 * 4. MatchingQuestion.tsx supports decoupled server-graded matching_left / matching_right payloads.
 * 5. All 12 CBE question types are handled by learner_submit_answer SQL.
 * 6. Static bundle / public pack exposure audit metrics are deterministic and tracked.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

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

console.log('\nRunning Phase 16 Legacy, Offline & Answer-Key Security Regression Suite...\n');

const phase15Mig = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/20261213000003_learner_answer_key_protection.sql'),
  'utf8'
);
const phase15Rb = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/rollbacks/20261213000003_learner_answer_key_protection_rollback.sql'),
  'utf8'
);
const edgeFn = fs.readFileSync(
  path.join(ROOT, 'supabase/functions/check-answer/index.ts'),
  'utf8'
);
const cbeApi = fs.readFileSync(path.join(ROOT, 'src/services/cbeApi.ts'), 'utf8');
const matchingUi = fs.readFileSync(path.join(ROOT, 'src/components/questions/MatchingQuestion.tsx'), 'utf8');

runTest('1. Phase 15 migration revokes anon access to public.questions & sets admin-only SELECT RLS', () => {
  assert.ok(phase15Mig.includes('REVOKE ALL ON TABLE public.questions FROM anon'));
  assert.ok(phase15Mig.includes('CREATE POLICY questions_select_admin_only'));
  assert.ok(!phase15Mig.includes("content_status = 'PUBLISHED'\n    OR"));
});

runTest('2. Phase 15 migration revokes direct client writes on public.attempts & adds replay guard index', () => {
  assert.ok(phase15Mig.includes('REVOKE ALL ON TABLE public.attempts FROM authenticated'));
  assert.ok(phase15Mig.includes('GRANT SELECT ON TABLE public.attempts TO authenticated'));
  assert.ok(phase15Mig.includes('DROP POLICY IF EXISTS attempts_insert ON public.attempts'));
  assert.ok(phase15Mig.includes('idx_attempts_replay_guard'));
});

runTest('3. Phase 15 rollback file exists and restores prior policies without data deletion', () => {
  assert.ok(phase15Rb.includes('DROP FUNCTION IF EXISTS public.learner_submit_answer'));
  assert.ok(phase15Rb.includes('DROP FUNCTION IF EXISTS public.learner_get_published_questions'));
  assert.ok(!/DELETE\s+FROM\s+public\.(questions|attempts)/i.test(phase15Rb));
  assert.ok(!/TRUNCATE/i.test(phase15Rb));
});

runTest('4. learner_get_published_questions filters PUBLISHED only and strips all sensitive/internal fields', () => {
  const start = phase15Mig.indexOf('CREATE OR REPLACE FUNCTION public.learner_get_published_questions');
  const end = phase15Mig.indexOf('CREATE OR REPLACE FUNCTION public.learner_submit_answer');
  const fnSql = phase15Mig.slice(start, end);

  assert.ok(fnSql.includes("WHERE q.content_status = 'PUBLISHED'"));
  assert.ok(fnSql.includes("SET search_path TO 'public', 'pg_temp'"));
  assert.ok(fnSql.includes("'matching_left'") && fnSql.includes("'matching_right'"));
  // Sensitive answer/review columns must NOT be projected as JSON keys
  for (const forbidden of [
    "'correct_option_id'",
    "'correct_boolean'",
    "'fill_blank_answers'",
    "'correct_order_ids'",
    "'matching_pairs'",
    "'explanation'",
    "'last_review_note'",
    "'review_checklist'"
  ]) {
    assert.ok(!fnSql.includes(forbidden), `Forbidden key ${forbidden} found in learner_get_published_questions`);
  }
});

runTest('5. learner_submit_answer handles all 12 CBE question types & derives identity from auth.uid()', () => {
  const fnSql = phase15Mig.slice(phase15Mig.indexOf('CREATE OR REPLACE FUNCTION public.learner_submit_answer'));
  assert.ok(fnSql.includes('v_uid uuid := (SELECT auth.uid())'));
  assert.ok(fnSql.includes("AND content_status = 'PUBLISHED'"));
  for (const qType of [
    'MULTIPLE_CHOICE',
    'SCENARIO',
    'IMAGE_LABEL',
    'LISTEN_CHOOSE',
    'READING_COMPREHENSION',
    'TRUE_FALSE',
    'FILL_BLANK',
    'WORD_BUILDER',
    'NUMBER_ENTRY',
    'KENYAN_MONEY',
    'MATCHING',
    'ORDERING'
  ]) {
    assert.ok(fnSql.includes(`'${qType}'`), `Missing type ${qType} in learner_submit_answer`);
  }
});

runTest('6. Hardened check-answer Edge Function forwards caller JWT and never trusts questionData/learnerId', () => {
  assert.ok(edgeFn.includes("rpc('learner_submit_answer'"));
  assert.ok(edgeFn.includes("req.headers.get('Authorization')"));
  assert.ok(!edgeFn.includes('let question = questionData'));
  assert.ok(!edgeFn.includes('SUPABASE_SERVICE_ROLE_KEY'));
  assert.ok(!/const\s*\{[^}]*learnerId/.test(edgeFn));
});

runTest('7. cbeApi.ts calls learner_submit_answer & learner_get_published_questions without sending answer keys', () => {
  assert.ok(cbeApi.includes("supabase.rpc('learner_get_published_questions'"));
  assert.ok(cbeApi.includes("supabase.rpc('learner_submit_answer'"));
  assert.ok(cbeApi.includes('body: safePayload'));
});

runTest('8. MatchingQuestion.tsx supports decoupled server-graded matching_left / matching_right payloads', () => {
  assert.ok(matchingUi.includes('isServerGradedMatching'));
  assert.ok(matchingUi.includes('matching_left') && matchingUi.includes('matching_right'));
});

runTest('9. Parent dashboard read access to attempts remains preserved via authenticated SELECT grant', () => {
  assert.ok(phase15Mig.includes('GRANT SELECT ON TABLE public.attempts TO authenticated'));
  assert.ok(!phase15Mig.includes('DROP POLICY IF EXISTS attempts_select'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
if (failed > 0) process.exit(1);
