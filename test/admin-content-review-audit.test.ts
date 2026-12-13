/**
 * Admin Content Review & Quality Assurance Audit Test Suite
 *
 * Verifies:
 * 1. Phase 5 dedicated question-type validation across all 7 active types
 *    (MULTIPLE_CHOICE, TRUE_FALSE, FILL_BLANK, MATCHING, ORDERING, NUMBER_ENTRY, SCENARIO)
 *    against real generated rows from Grades 1, 2, 7, 8, and 9.
 * 2. Real learner adapter (normalizeContentQuestion) + real learner grading (evaluateAnswer)
 *    for both correct and wrong answers on every active question type.
 * 3. Deliberately broken rows are caught with specific error codes for every type.
 * 4. Phase 4 5-pillar Educational QA checklist invariants (structural pass never auto-verifies).
 * 5. Phase 7 migration & rollback SQL security invariants.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  getChecklistProgress,
  REVIEW_CHECKLIST_SECTIONS,
  ReviewQuestionRow,
  validateReviewQuestion
} from '../src/utils/questionReviewValidator.js';
import { normalizeContentQuestion } from '../src/data/curriculum/contentAdapter.js';
import { evaluateAnswer } from '../src/utils/answerValidation.js';

const ROOT = process.cwd();
const GENERATED_FILES = [
  'docs/content/generated/grade-1/bulk-questions.json',
  'docs/content/generated/grade-2/bulk-questions.json',
  'docs/content/generated/grade-7/bulk-questions.json',
  'docs/content/generated/grade-8/bulk-questions.json',
  'docs/content/generated/grade-9/bulk-questions.json'
];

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

function loadGeneratedRows(): ReviewQuestionRow[] {
  const all: ReviewQuestionRow[] = [];
  for (const rel of GENERATED_FILES) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
    const list: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
    for (const item of list) {
      all.push({
        id: item.id,
        grade_id: item.grade_id,
        learning_area_id: item.learning_area_id,
        strand_id: item.strand_id,
        sub_strand_id: item.sub_strand_id,
        learning_outcome_id: item.learning_outcome_id,
        type: item.type,
        difficulty: item.difficulty,
        prompt: item.prompt,
        story_scenario: item.story_scenario ?? null,
        blank_template: item.blank_template ?? null,
        options: item.options ?? null,
        correct_option_id: item.correct_option_id ?? null,
        correct_boolean: item.correct_boolean ?? null,
        fill_blank_answers: item.fill_blank_answers ?? null,
        matching_pairs: item.matching_pairs ?? null,
        correct_order_ids: item.correct_order_ids ?? null,
        explanation: item.explanation ?? null,
        hint: item.hint ?? null,
        metadata: item.metadata ?? {},
        source_reference: item.source_reference ?? null,
        content_status: item.content_status ?? 'REVIEW',
        verification_status: item.verification_status ?? 'UNVERIFIED',
        review_status: 'REVIEW'
      });
    }
  }
  return all;
}

function buildCorrectAndWrongAnswers(q: ReviewQuestionRow): { correct: any; wrong: any } {
  switch (q.type) {
    case 'MULTIPLE_CHOICE':
    case 'SCENARIO': {
      const correct = q.correct_option_id;
      const wrongOpt = (q.options || []).find(o => o.id !== correct);
      return { correct, wrong: wrongOpt ? wrongOpt.id : 'INVALID_OPTION_ID' };
    }
    case 'TRUE_FALSE': {
      return { correct: q.correct_boolean === true, wrong: q.correct_boolean !== true };
    }
    case 'FILL_BLANK': {
      const correct = (q.fill_blank_answers || [])[0] || '';
      return { correct, wrong: '__DEFINITELY_WRONG_ANSWER_XYZ__' };
    }
    case 'NUMBER_ENTRY': {
      const val = q.metadata?.numericAnswer?.value ?? (q.fill_blank_answers || [])[0];
      const numVal = Number(val);
      return {
        correct: String(val),
        wrong: String(Number.isFinite(numVal) ? numVal + 99999 : '999999')
      };
    }
    case 'MATCHING': {
      const pairs = q.matching_pairs || [];
      const correct = pairs.map((p, idx) => ({
        leftId: p.leftId || p.id || `m${idx + 1}`,
        rightId: p.rightId || p.id || `r${idx + 1}`
      }));
      const wrong = pairs.map((p, idx) => {
        const lid = p.leftId || p.id || `m${idx + 1}`;
        const rid = p.rightId || p.id || `r${idx + 1}`;
        const nextPair = pairs[(idx + 1) % pairs.length];
        const wrongRid = nextPair.rightId || nextPair.id || `r${((idx + 1) % pairs.length) + 1}`;
        return { leftId: lid, rightId: wrongRid === rid ? 'wrong-right-id' : wrongRid };
      });
      return { correct, wrong };
    }
    case 'ORDERING': {
      const order = q.correct_order_ids || [];
      const wrong = [...order].reverse();
      if (JSON.stringify(wrong) === JSON.stringify(order) && wrong.length >= 2) {
        [wrong[0], wrong[1]] = [wrong[1], wrong[0]];
      }
      return { correct: order, wrong };
    }
    default:
      return { correct: null, wrong: null };
  }
}

console.log('\nRunning Admin Content Review & QA Audit Tests...\n');

const allRows = loadGeneratedRows();

runTest('Loads real generated dataset from Grades 1, 2, 7, 8, 9', () => {
  assert.ok(allRows.length >= 4000, `Expected >= 4000 generated rows, got ${allRows.length}`);
});

const ACTIVE_TYPES = [
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'FILL_BLANK',
  'MATCHING',
  'ORDERING',
  'NUMBER_ENTRY',
  'SCENARIO'
] as const;

for (const qType of ACTIVE_TYPES) {
  runTest(`Validates & grades real ${qType} rows via learner adapter + evaluateAnswer`, () => {
    const sample = allRows.filter(r => r.type === qType).slice(0, 15);
    assert.ok(sample.length > 0, `No generated rows found for type ${qType}`);

    for (const row of sample) {
      const report = validateReviewQuestion(row);
      assert.equal(
        report.valid,
        true,
        `${row.id} (${qType}) failed validation: ${report.errors.map(e => `${e.code}:${e.message}`).join('; ')}`
      );
      assert.equal(report.learnerCompatible, true, `${row.id} not learnerCompatible`);

      const normalized = normalizeContentQuestion(row as any);
      const { correct, wrong } = buildCorrectAndWrongAnswers(row);

      const goodEval = evaluateAnswer(normalized, correct);
      assert.equal(
        goodEval,
        true,
        `${row.id} (${qType}) expected correct answer ${JSON.stringify(correct)} to pass evaluateAnswer`
      );

      const badEval = evaluateAnswer(normalized, wrong);
      assert.equal(
        badEval,
        false,
        `${row.id} (${qType}) expected wrong answer ${JSON.stringify(wrong)} to fail evaluateAnswer`
      );
    }
  });
}

// Negative / broken-row validation tests
const baseValidMcq: ReviewQuestionRow = {
  id: 'test-q-1',
  grade_id: 'grade-7',
  learning_area_id: 'mathematics',
  sub_strand_id: 'g7-math-numbers-1',
  type: 'MULTIPLE_CHOICE',
  difficulty: 'MEDIUM',
  prompt: 'What is 12 + 8?',
  options: [
    { id: 'a', text: '18' },
    { id: 'b', text: '20' },
    { id: 'c', text: '22' },
    { id: 'd', text: '24' }
  ],
  correct_option_id: 'b',
  explanation: '12 + 8 equals 20.',
  hint: 'Add 8 to 12.',
  content_status: 'REVIEW',
  verification_status: 'UNVERIFIED'
};

runTest('Rejects MULTIPLE_CHOICE with duplicate option IDs and invalid correct_option_id', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    options: [
      { id: 'a', text: '18' },
      { id: 'a', text: '20' }
    ],
    correct_option_id: 'z'
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  const codes = report.errors.map(e => e.code);
  assert.ok(codes.includes('DUPLICATE_OPTION_IDS'), `Missing DUPLICATE_OPTION_IDS: ${codes}`);
  assert.ok(codes.includes('INVALID_CORRECT_OPTION'), `Missing INVALID_CORRECT_OPTION: ${codes}`);
});

runTest('Rejects TRUE_FALSE with missing correct_boolean', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'TRUE_FALSE',
    options: null,
    correct_option_id: null,
    correct_boolean: null
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(e => e.code === 'MISSING_BOOLEAN_ANSWER'));
});

runTest('Rejects FILL_BLANK with empty fill_blank_answers', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'FILL_BLANK',
    prompt: 'The capital city of Kenya is ____.',
    options: null,
    correct_option_id: null,
    fill_blank_answers: []
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(e => e.code === 'MISSING_FILL_BLANK_ANSWERS'));
});

runTest('Rejects MATCHING missing leftId/rightId and duplicate matching IDs', () => {
  const brokenMissing: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'MATCHING',
    options: null,
    correct_option_id: null,
    matching_pairs: [
      { id: 'p1', leftText: 'Kenya', rightText: 'Nairobi' },
      { id: 'p2', leftId: 'l1', rightId: 'r1', leftText: 'Uganda', rightText: 'Kampala' }
    ]
  };
  const reportMissing = validateReviewQuestion(brokenMissing);
  assert.equal(reportMissing.valid, false);
  assert.ok(reportMissing.errors.some(e => e.code === 'INVALID_MATCHING_PAIR_FIELDS'));

  const brokenDup: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'MATCHING',
    options: null,
    correct_option_id: null,
    matching_pairs: [
      { id: 'p1', leftId: 'l1', rightId: 'r1', leftText: 'Uganda', rightText: 'Kampala' },
      { id: 'p2', leftId: 'l1', rightId: 'r1', leftText: 'Tanzania', rightText: 'Dodoma' }
    ]
  };
  const reportDup = validateReviewQuestion(brokenDup);
  assert.equal(reportDup.valid, false);
  const dupCodes = reportDup.errors.map(e => e.code);
  assert.ok(dupCodes.includes('DUPLICATE_MATCHING_LEFT_IDS'), `Expected DUPLICATE_MATCHING_LEFT_IDS: ${dupCodes}`);
  assert.ok(dupCodes.includes('DUPLICATE_MATCHING_RIGHT_IDS'), `Expected DUPLICATE_MATCHING_RIGHT_IDS: ${dupCodes}`);
});

runTest('Rejects ORDERING with sequence mismatch', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'ORDERING',
    options: [
      { id: 'o1', text: 'First' },
      { id: 'o2', text: 'Second' },
      { id: 'o3', text: 'Third' }
    ],
    correct_option_id: null,
    correct_order_ids: ['o1', 'o2', 'o999']
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(e => e.code === 'MISMATCHED_ORDERING_IDS'));
});

runTest('Rejects NUMBER_ENTRY with missing numericAnswer metadata', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'NUMBER_ENTRY',
    options: null,
    correct_option_id: null,
    metadata: {}
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(e => e.code === 'MISSING_NUMERIC_ANSWER'));
});

runTest('Rejects SCENARIO with missing story_scenario', () => {
  const broken: ReviewQuestionRow = {
    ...baseValidMcq,
    type: 'SCENARIO',
    story_scenario: '   '
  };
  const report = validateReviewQuestion(broken);
  assert.equal(report.valid, false);
  assert.ok(report.errors.some(e => e.code === 'MISSING_SCENARIO_CONTEXT'));
});

runTest('Phase 4 QA checklist covers all 5 pillars (A-E) and never auto-verifies on structural pass', () => {
  assert.equal(REVIEW_CHECKLIST_SECTIONS.length, 5);
  const sectionIds = REVIEW_CHECKLIST_SECTIONS.map(s => s.id);
  assert.deepEqual(sectionIds, ['A', 'B', 'C', 'D', 'E']);
  const emptyProgress = getChecklistProgress(null);
  assert.equal(emptyProgress.checked, 0);
  assert.ok(emptyProgress.total >= 15);
  assert.equal(emptyProgress.complete, false);

  // Structural validation passing does not mutate or auto-complete checklist
  const report = validateReviewQuestion(baseValidMcq);
  assert.equal(report.valid, true);
  assert.equal(getChecklistProgress(baseValidMcq.review_checklist).complete, false);
});

runTest('Phase 7 migration and rollback files exist with required security guards', () => {
  const migPath = path.join(ROOT, 'supabase/migrations/20261213000001_admin_question_review_workflow.sql');
  const rbPath = path.join(ROOT, 'supabase/migrations/rollbacks/20261213000001_admin_question_review_workflow_rollback.sql');
  assert.ok(fs.existsSync(migPath), 'Migration file missing');
  assert.ok(fs.existsSync(rbPath), 'Rollback file missing');

  const migSql = fs.readFileSync(migPath, 'utf8');
  assert.ok(migSql.includes('SECURITY DEFINER'), 'Missing SECURITY DEFINER');
  assert.ok(/SET search_path\s+(?:=|TO)\s+'?public'?\s*,\s*'?pg_temp'?/i.test(migSql), 'Missing hardened search_path');
  assert.ok(migSql.includes('trg_guard_question_publication'), 'Missing DB publication guard trigger');
  assert.ok(migSql.includes('question_review_events'), 'Missing immutable question_review_events table');
  assert.ok(migSql.includes('REVOKE INSERT, UPDATE, DELETE ON public.question_review_events'), 'Missing immutability REVOKE');
  assert.ok(migSql.includes('questions_select_published_or_admin'), 'Missing hardened questions SELECT RLS policy');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
if (failed > 0) {
  process.exit(1);
}
