import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateAnswer, hasUsableAnswerKey } from '../src/utils/answerValidation.ts';
import { normalizeContentQuestion } from '../src/data/curriculum/contentAdapter.ts';

export const ALLOWED_QUESTION_TYPES = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'MATCHING',
  'ORDERING',
  'FILL_BLANK',
  'IMAGE_LABEL',
  'LISTEN_CHOOSE',
  'SCENARIO',
  'NUMBER_ENTRY',
  'READING_COMPREHENSION',
  'WORD_BUILDER',
  'KENYAN_MONEY',
]);

export const ALLOWED_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
export const ALLOWED_VERIFICATION_STATUSES = new Set(['UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW']);

export interface GeneratedQuestionRecord {
  id: string;
  grade_id?: string;
  sub_strand_id?: string | null;
  source_reference?: string | null;
  content_status?: string | null;
  verification_status?: string | null;
  type?: string | null;
  difficulty?: string | null;
  prompt?: string | null;
  options?: Array<{ id: string; text: string }> | null;
  correct_option_id?: string | null;
  correct_boolean?: boolean | null;
  matching_pairs?: Array<{ id?: string; leftId?: string; rightId?: string; leftText?: string; rightText?: string }> | null;
  correct_order_ids?: string[] | null;
  fill_blank_answers?: string[] | null;
  numeric_answer?: { value: number; tolerance?: number; unit?: string } | null;
  metadata?: Record<string, any> | null;
  correct_answer?: string | number | null;
  explanation?: string | null;
  hint?: string | null;
}

export function hasGradableAnswerForRecord(q: GeneratedQuestionRecord): boolean {
  const t = String(q.type || '');
  if (t === 'MULTIPLE_CHOICE' || t === 'SCENARIO' || t === 'IMAGE_LABEL' || t === 'LISTEN_CHOOSE') {
    const opts = Array.isArray(q.options) ? q.options : [];
    return Boolean(
      q.correct_option_id &&
        String(q.correct_option_id).trim().length > 0 &&
        opts.length >= 2 &&
        opts.some(o => o.id === q.correct_option_id)
    );
  }
  if (t === 'TRUE_FALSE') {
    return typeof q.correct_boolean === 'boolean';
  }
  if (t === 'FILL_BLANK') {
    return (
      Array.isArray(q.fill_blank_answers) &&
      q.fill_blank_answers.some(a => String(a ?? '').trim().length > 0)
    );
  }
  if (t === 'NUMBER_ENTRY' || t === 'KENYAN_MONEY') {
    const numObj = q.numeric_answer ?? q.metadata?.numericAnswer;
    const hasNumeric = numObj !== undefined && numObj !== null && typeof numObj.value === 'number' && Number.isFinite(numObj.value);
    const hasFill =
      Array.isArray(q.fill_blank_answers) &&
      q.fill_blank_answers.some(a => {
        const cleaned = String(a ?? '').replace(/,/g, '').replace(/^(?:kes|ksh)\.?\s*/i, '').replace(/%$/, '').trim();
        return cleaned.length > 0 && Number.isFinite(Number(cleaned));
      });
    return hasNumeric || hasFill;
  }
  if (t === 'MATCHING') {
    const pairs = Array.isArray(q.matching_pairs) ? q.matching_pairs : [];
    return (
      pairs.length >= 2 &&
      pairs.every(p =>
        Boolean(
          p.leftId &&
            p.leftId.trim() &&
            p.rightId &&
            p.rightId.trim() &&
            p.leftText &&
            p.leftText.trim() &&
            p.rightText &&
            p.rightText.trim()
        )
      )
    );
  }
  if (t === 'ORDERING') {
    const opts = Array.isArray(q.options) ? q.options : [];
    const orderIds = Array.isArray(q.correct_order_ids) ? q.correct_order_ids : [];
    const optIds = new Set(opts.map(o => o.id));
    return orderIds.length >= 2 && orderIds.every(id => optIds.has(id));
  }
  return false;
}

/**
 * Recomputes basic binary arithmetic expressions found in a math prompt
 * (e.g. "What is 145 + 238?", "Calculate 12 * 8", "72 ÷ 9").
 * Returns null if the prompt is not a pure single-operation arithmetic prompt.
 */
export function recomputeSimpleArithmetic(prompt: string): number | null {
  // Skip multi-operation / parenthesised / mixed-fraction / power / BODMAS expressions
  // where a single binary regex would only match a sub-expression.
  if (/[()[\]^]|\bBODMAS\b|\bdivided by\b/i.test(prompt)) return null;
  const opMatches = prompt.match(/(?:\s[+\-*/×÷x]\s|\d\s*[+*/×÷]\s*\d)/g) || [];
  if (opMatches.length !== 1) return null;
  const m = prompt.match(/(?:^|[^\d.])(-?\d+(?:\.\d+)?)\s*([+\-*/×÷])\s*(-?\d+(?:\.\d+)?)(?:[^\d.]|$)/);
  if (!m) return null;
  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  switch (op) {
    case '+':
      return Number((a + b).toFixed(6));
    case '-':
      return Number((a - b).toFixed(6));
    case '*':
    case '×':
      return Number((a * b).toFixed(6));
    case '/':
    case '÷':
      return b === 0 ? null : Number((a / b).toFixed(6));
    default:
      return null;
  }
}

export function normalizePrompt(prompt: string): string {
  return prompt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function validateGeneratedQuestions(
  questions: GeneratedQuestionRecord[],
  existingPrompts: Set<string> = new Set()
): string[] {
  const errors: string[] = [];
  const seenPrompts = new Set<string>();

  for (const q of questions) {
    const label = q.id || '<missing-id>';

    // (a) Must have non-empty sub_strand_id and source_reference
    if (!q.sub_strand_id || !String(q.sub_strand_id).trim()) {
      errors.push(`${label}: missing sub_strand_id`);
    }
    if (!q.source_reference || !String(q.source_reference).trim()) {
      errors.push(`${label}: missing source_reference`);
    }

    // (b) Status must be REVIEW (and verification_status UNVERIFIED for newly generated items)
    if (q.content_status !== 'REVIEW') {
      errors.push(`${label}: content_status must be REVIEW, got ${String(q.content_status)}`);
    }
    if (!q.verification_status || !ALLOWED_VERIFICATION_STATUSES.has(q.verification_status)) {
      errors.push(`${label}: invalid verification_status ${String(q.verification_status)}`);
    }

    // (c) Type and difficulty must be inside the allowed CHECK lists
    if (!q.type || !ALLOWED_QUESTION_TYPES.has(q.type)) {
      errors.push(`${label}: disallowed type ${String(q.type)}`);
    }
    if (!q.difficulty || !ALLOWED_DIFFICULTIES.has(q.difficulty)) {
      errors.push(`${label}: disallowed difficulty ${String(q.difficulty)}`);
    }

    // (c2) Every question MUST have a gradable answer key for its type
    if (q.type && ALLOWED_QUESTION_TYPES.has(q.type) && !hasGradableAnswerForRecord(q)) {
      errors.push(`${label}: missing gradable answer key for type ${String(q.type)}`);
    }

    // (d) Recompute arithmetic answers in code when prompt contains an arithmetic expression
    const prompt = String(q.prompt || '').trim();
    if (!prompt) {
      errors.push(`${label}: missing prompt`);
    } else {
      const expected = recomputeSimpleArithmetic(prompt);
      if (expected !== null && q.correct_answer !== undefined && q.correct_answer !== null) {
        const numericAnswer = Number(String(q.correct_answer).replace(/,/g, '').trim());
        if (Number.isFinite(numericAnswer) && Math.abs(numericAnswer - expected) > 1e-6) {
          errors.push(
            `${label}: arithmetic mismatch (recomputed ${expected}, got ${numericAnswer})`
          );
        }
      }

      // (e) No duplicate prompts within batch or against existing questions
      const norm = normalizePrompt(prompt);
      if (seenPrompts.has(norm)) {
        errors.push(`${label}: duplicate prompt within batch`);
      } else if (existingPrompts.has(norm)) {
        errors.push(`${label}: duplicate prompt matches existing curriculum question`);
      }
      seenPrompts.add(norm);
    }
  }

  return errors;
}

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  [FAIL] ${name}:`, err?.message || err);
    failed++;
  }
}

console.log('===================================================================');
console.log('JIFUNO GRADES 1,2,7,8,9 SCOPE & QUESTION PRODUCTION GATES SUITE');
console.log('===================================================================\n');

const validSample: GeneratedQuestionRecord = {
  id: 'q-g7-math-01',
  grade_id: 'grade-7',
  sub_strand_id: 'substrand-math-g7-numbers-01',
  source_reference: 'OER_SCOPE_ONLY | Siyavula G7 Math p.12',
  content_status: 'REVIEW',
  verification_status: 'UNVERIFIED',
  type: 'MULTIPLE_CHOICE',
  difficulty: 'EASY',
  prompt: 'A trader in Nakuru sold 145 mangoes and 238 oranges. What is 145 + 238?',
  options: [
    { id: 'A', text: '383' },
    { id: 'B', text: '373' },
    { id: 'C', text: '393' },
    { id: 'D', text: '363' },
  ],
  correct_option_id: 'A',
  correct_answer: '383',
  explanation: '145 + 238 = 383 fruits in total.',
  hint: 'Add the ones, tens, and hundreds columns of 145 and 238.',
};

test('(a) Fails when sub_strand_id or source_reference is missing', () => {
  const errs1 = validateGeneratedQuestions([{ ...validSample, sub_strand_id: '' }]);
  const errs2 = validateGeneratedQuestions([{ ...validSample, source_reference: null }]);
  assert.ok(errs1.some(e => e.includes('missing sub_strand_id')));
  assert.ok(errs2.some(e => e.includes('missing source_reference')));
});

test('(b) Fails when content_status is not REVIEW (blocks PUBLISHED / DRAFT)', () => {
  const errsPub = validateGeneratedQuestions([{ ...validSample, content_status: 'PUBLISHED' }]);
  const errsDraft = validateGeneratedQuestions([{ ...validSample, content_status: 'DRAFT' }]);
  assert.ok(errsPub.some(e => e.includes('content_status must be REVIEW')));
  assert.ok(errsDraft.some(e => e.includes('content_status must be REVIEW')));
});

test('(c) Fails when type or difficulty is outside allowed lists', () => {
  const errsType = validateGeneratedQuestions([{ ...validSample, type: 'ESSAY' }]);
  const errsDiff = validateGeneratedQuestions([{ ...validSample, difficulty: 'CHALLENGING' }]);
  assert.ok(errsType.some(e => e.includes('disallowed type')));
  assert.ok(errsDiff.some(e => e.includes('disallowed difficulty')));
});

test('(d) Fails when arithmetic answer does not recompute in code', () => {
  const errsBadMath = validateGeneratedQuestions([
    { ...validSample, prompt: 'What is 145 + 238?', correct_answer: '393' },
  ]);
  assert.ok(errsBadMath.some(e => e.includes('arithmetic mismatch')));
  assert.strictEqual(validateGeneratedQuestions([validSample]).length, 0);
});

test('(e) Fails when duplicate prompts exist within batch or against existing questions', () => {
  const dupWithin = validateGeneratedQuestions([
    validSample,
    { ...validSample, id: 'q-g7-math-02' },
  ]);
  assert.ok(dupWithin.some(e => e.includes('duplicate prompt within batch')));

  const existing = new Set([normalizePrompt(validSample.prompt!)]);
  const dupCross = validateGeneratedQuestions([validSample], existing);
  assert.ok(dupCross.some(e => e.includes('duplicate prompt matches existing curriculum question')));
});

test('Phase 0 scope JSONs exist for Grades 1, 2, 7, 8, 9 with zero invented KICD claims', () => {
  const root = process.cwd();
  for (const g of [1, 2, 7, 8, 9]) {
    const p = path.join(root, 'docs', 'curriculum', 'scope', `grade-${g}-scope.json`);
    assert.ok(fs.existsSync(p), `Missing ${p}`);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    assert.strictEqual(data.grade_id, `grade-${g}`);
    assert.strictEqual(data.kicd_backed_ready_for_phase_1, false, `grade-${g} must not be marked ready without KICD PDFs`);
    for (const la of data.learning_areas) {
      assert.strictEqual(la.verification_status, 'UNVERIFIED');
      assert.ok(String(la.source_reference).includes('OER_SCOPE_ONLY'));
      for (const st of la.strands) {
        assert.strictEqual(st.verification_status, 'UNVERIFIED');
        assert.strictEqual(st.content_status, 'DRAFT');
        for (const ss of st.sub_strands) {
          assert.strictEqual(ss.verification_status, 'UNVERIFIED');
          assert.strictEqual(ss.content_status, 'DRAFT');
        }
      }
    }
  }
});

test('Phase 0 migration proposal exists, is strictly UNVERIFIED/DRAFT, and never sets PUBLISHED', () => {
  const proposalPath = path.join(
    process.cwd(),
    'docs',
    'curriculum',
    'scope',
    'proposed_20261207000001_grades_1_2_7_8_9_scope.sql'
  );
  assert.ok(fs.existsSync(proposalPath), 'Missing Phase 0 migration proposal SQL');
  const sql = fs.readFileSync(proposalPath, 'utf8');
  assert.ok(!sql.includes("'PUBLISHED'"), 'Proposal must never insert PUBLISHED rows');
  assert.ok(!sql.includes("'VERIFIED'"), 'Proposal must never insert VERIFIED rows without KICD PDFs');
  assert.ok(sql.includes('ON CONFLICT (id) DO NOTHING'), 'Proposal must be idempotent');
  assert.ok(
    !/'CRE'\s*,\s*true|'HRE'\s*,\s*true|'IRE'\s*,\s*true/i.test(sql),
    'CRE/HRE/IRE must not be marked is_compulsory = true'
  );
});

test('Phase 1 pilot (Grade 7 Math Numbers, 120 items) passes all production gates (a)-(e)', () => {
  const root = process.cwd();
  const pilotPath = path.join(
    root,
    'docs',
    'content',
    'generated',
    'grade-7',
    'mathematics',
    'pilot-120-questions.json'
  );
  assert.ok(fs.existsSync(pilotPath), `Missing ${pilotPath}`);
  const pilot: GeneratedQuestionRecord[] = JSON.parse(fs.readFileSync(pilotPath, 'utf8'));
  assert.strictEqual(pilot.length, 120, `Expected 120 pilot questions, got ${pilot.length}`);

  const existingPrompts = new Set<string>();
  const cbePath = path.join(root, 'data', 'cbe_database.json');
  if (fs.existsSync(cbePath)) {
    const raw = JSON.parse(fs.readFileSync(cbePath, 'utf8'));
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
    for (const item of list) {
      const text = String(item?.prompt || item?.question || '').trim();
      if (text) existingPrompts.add(normalizePrompt(text));
    }
  }

  const errs = validateGeneratedQuestions(pilot, existingPrompts);
  assert.strictEqual(errs.length, 0, `Gate failures:\n${errs.join('\n')}`);

  const bySubStrand = new Map<string, number>();
  const byDifficulty = new Map<string, number>();
  for (const q of pilot) {
    bySubStrand.set(q.sub_strand_id!, (bySubStrand.get(q.sub_strand_id!) || 0) + 1);
    byDifficulty.set(q.difficulty!, (byDifficulty.get(q.difficulty!) || 0) + 1);
    assert.strictEqual(q.verification_status, 'UNVERIFIED');
    assert.ok(String(q.source_reference).startsWith('OER_SCOPE_ONLY'));
  }
  assert.strictEqual(bySubStrand.size, 4, 'Expected 4 sub-strands');
  for (const [ss, cnt] of bySubStrand.entries()) {
    assert.strictEqual(cnt, 30, `Expected 30 questions for ${ss}, got ${cnt}`);
  }
  assert.strictEqual(byDifficulty.get('EASY'), 48);
  assert.strictEqual(byDifficulty.get('MEDIUM'), 48);
  assert.strictEqual(byDifficulty.get('HARD'), 24);

  // Specific unique hints across all 120 pilot items
  const uniqueHints = new Set(pilot.map(q => String(q.hint || '').trim()));
  assert.strictEqual(uniqueHints.size, 120, `Expected 120 unique question-specific hints, got ${uniqueHints.size}`);
});

test('(f) Gate fails when ANY question type has no gradable answer', () => {
  const missingMc = validateGeneratedQuestions([{ ...validSample, options: [], correct_option_id: null }]);
  const missingTf = validateGeneratedQuestions([{ ...validSample, type: 'TRUE_FALSE', correct_boolean: null }]);
  const missingFb = validateGeneratedQuestions([{ ...validSample, type: 'FILL_BLANK', fill_blank_answers: [] }]);
  const missingNum = validateGeneratedQuestions([{ ...validSample, type: 'NUMBER_ENTRY', fill_blank_answers: [], numeric_answer: null }]);
  const missingMatch = validateGeneratedQuestions([{ ...validSample, type: 'MATCHING', matching_pairs: [] }]);
  const missingOrder = validateGeneratedQuestions([{ ...validSample, type: 'ORDERING', options: [], correct_order_ids: [] }]);

  for (const [label, errs] of [
    ['MULTIPLE_CHOICE', missingMc],
    ['TRUE_FALSE', missingTf],
    ['FILL_BLANK', missingFb],
    ['NUMBER_ENTRY', missingNum],
    ['MATCHING', missingMatch],
    ['ORDERING', missingOrder],
  ] as const) {
    assert.ok(
      errs.some(e => e.includes('missing gradable answer key')),
      `Expected gradable-answer failure for ${label}, got: ${errs.join('; ')}`
    );
  }
});

test('(g) NUMBER_ENTRY grading accepts equivalent forms from DB row shape (fill_blank_answers + metadata.numericAnswer)', () => {
  // DB-shaped row for 830509
  const dbRowComma = {
    id: 'q-math-g7-numbers-01-p1-22',
    sub_strand_id: 'substrand-math-g7-numbers-01',
    type: 'NUMBER_ENTRY',
    prompt: 'Write in standard form: 800,000 + 30,000 + 500 + 9.',
    fill_blank_answers: ['830509', '830,509', '830509.0'],
    metadata: { numericAnswer: { value: 830509, tolerance: 0, unit: '' } },
    explanation: '830,509',
    hint: 'Place zeros in the thousands and tens columns.',
  };
  const normComma = normalizeContentQuestion(dbRowComma, 'substrand-math-g7-numbers-01');
  assert.strictEqual(hasUsableAnswerKey(normComma), true);
  assert.strictEqual(evaluateAnswer(normComma, '830509'), true);
  assert.strictEqual(evaluateAnswer(normComma, '830,509'), true);
  assert.strictEqual(evaluateAnswer(normComma, '830509.0'), true);
  assert.strictEqual(evaluateAnswer(normComma, 830509), true);
  assert.strictEqual(evaluateAnswer(normComma, '830590'), false);

  // DB-shaped row for percentage (20 / 20%)
  const dbRowPct = {
    id: 'q-math-g7-numbers-03-p1-22',
    sub_strand_id: 'substrand-math-g7-numbers-03',
    type: 'NUMBER_ENTRY',
    prompt: 'What is the percentage increase from 400 to 480?',
    fill_blank_answers: ['20', '20.0', '20%'],
    metadata: { numericAnswer: { value: 20, tolerance: 0, unit: '%' } },
    explanation: '20%',
    hint: 'Divide 80 by 400 and multiply by 100.',
  };
  const normPct = normalizeContentQuestion(dbRowPct, 'substrand-math-g7-numbers-03');
  assert.strictEqual(hasUsableAnswerKey(normPct), true);
  assert.strictEqual(evaluateAnswer(normPct, '20'), true);
  assert.strictEqual(evaluateAnswer(normPct, '20%'), true);
  assert.strictEqual(evaluateAnswer(normPct, '20.0'), true);
  assert.strictEqual(evaluateAnswer(normPct, '25'), false);

  // DB-shaped row relying ONLY on fill_blank_answers (no metadata.numericAnswer)
  const dbRowFillOnly = {
    id: 'q-num-fill-only',
    sub_strand_id: 'substrand-math-g7-numbers-03',
    type: 'NUMBER_ENTRY',
    prompt: 'Calculate 12.5 - 4.25.',
    fill_blank_answers: ['8.25', '8.250'],
    explanation: '8.25',
    hint: 'Line up the decimal points.',
  };
  const normFillOnly = normalizeContentQuestion(dbRowFillOnly, 'substrand-math-g7-numbers-03');
  assert.strictEqual(hasUsableAnswerKey(normFillOnly), true);
  assert.strictEqual(evaluateAnswer(normFillOnly, '8.25'), true);
  assert.strictEqual(evaluateAnswer(normFillOnly, '8.250'), true);
  assert.strictEqual(evaluateAnswer(normFillOnly, '8.35'), false);
});

test('(h) Real check-answer edge function logic grades DB-shaped MATCHING row (correct & wrong)', () => {
  const edgeFnPath = path.join(process.cwd(), 'supabase', 'functions', 'check-answer', 'index.ts');
  const src = fs.readFileSync(edgeFnPath, 'utf8');
  const startMarker = '// Universal evaluation logic';
  const endMarker = '// Log attempt into attempts table';
  const startIdx = src.indexOf(startMarker);
  const endIdx = src.indexOf(endMarker);
  assert.ok(startIdx !== -1 && endIdx > startIdx, 'Could not locate evaluation block in check-answer/index.ts');

  // Strip TypeScript parameter/return annotations from the exact evaluation block so Node executes it verbatim
  const evalBlockJs = src
    .slice(startIdx, endIdx)
    .replace(/\(ans:\s*any\)/g, '(ans)')
    .replace(/\(p:\s*any\)/g, '(p)')
    .replace(/\(ans:\s*string\)/g, '(ans)')
    .replace(/\(ans:\s*unknown\)/g, '(ans)')
    .replace(/\(val:\s*unknown\):\s*number/g, '(val)')
    .replace(/\(id:\s*unknown,\s*idx:\s*number\)/g, '(id, idx)');

  const runEdgeEval = new Function('question', 'selectedAnswer', `${evalBlockJs}\nreturn isCorrect;`) as (
    question: Record<string, any>,
    selectedAnswer: any
  ) => boolean;

  const pilotPath = path.join(
    process.cwd(),
    'docs',
    'content',
    'generated',
    'grade-7',
    'mathematics',
    'pilot-120-questions.json'
  );
  const pilot: GeneratedQuestionRecord[] = JSON.parse(fs.readFileSync(pilotPath, 'utf8'));
  const matchingRow = pilot.find(q => q.type === 'MATCHING');
  assert.ok(matchingRow && Array.isArray(matchingRow.matching_pairs) && matchingRow.matching_pairs.length >= 2);

  // DB-shaped row (snake_case matching_pairs as returned by supabase.from('questions').select('*'))
  const dbRow = {
    id: matchingRow.id,
    type: 'MATCHING',
    matching_pairs: matchingRow.matching_pairs,
  };

  const correctSubmission = matchingRow.matching_pairs.map(p => ({
    leftId: p.leftId,
    rightId: p.rightId,
  }));
  // Swap rightIds between first two pairs for a wrong submission
  const wrongSubmission = matchingRow.matching_pairs.map((p, idx, arr) => ({
    leftId: p.leftId,
    rightId: idx === 0 ? arr[1].rightId : idx === 1 ? arr[0].rightId : p.rightId,
  }));

  assert.strictEqual(runEdgeEval(dbRow, correctSubmission), true, 'Expected check-answer to accept correct MATCHING answer');
  assert.strictEqual(runEdgeEval(dbRow, wrongSubmission), false, 'Expected check-answer to reject wrong MATCHING answer');
  assert.strictEqual(runEdgeEval(dbRow, correctSubmission.slice(0, -1)), false, 'Expected check-answer to reject incomplete MATCHING answer');
});

test('(i) All 5 bulk-generated grades + Grade 7 pilot (4,400 total) pass gates (a)-(f) with 0 cross-grade duplicates', () => {
  const root = process.cwd();
  const sources: Array<{ label: string; expectedCount: number; relPath: string }> = [
    { label: 'grade-7-pilot', expectedCount: 120, relPath: 'docs/content/generated/grade-7/mathematics/pilot-120-questions.json' },
    { label: 'grade-1', expectedCount: 600, relPath: 'docs/content/generated/grade-1/bulk-questions.json' },
    { label: 'grade-2', expectedCount: 600, relPath: 'docs/content/generated/grade-2/bulk-questions.json' },
    { label: 'grade-7', expectedCount: 1000, relPath: 'docs/content/generated/grade-7/bulk-questions.json' },
    { label: 'grade-8', expectedCount: 1040, relPath: 'docs/content/generated/grade-8/bulk-questions.json' },
    { label: 'grade-9', expectedCount: 1040, relPath: 'docs/content/generated/grade-9/bulk-questions.json' },
  ];

  const existingPrompts = new Set<string>();
  const cbePath = path.join(root, 'data', 'cbe_database.json');
  if (fs.existsSync(cbePath)) {
    const raw = JSON.parse(fs.readFileSync(cbePath, 'utf8'));
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
    for (const item of list) {
      const text = String(item?.prompt || item?.question || '').trim();
      if (text) existingPrompts.add(normalizePrompt(text));
    }
  }

  const allQuestions: GeneratedQuestionRecord[] = [];
  const seenIds = new Set<string>();
  const subStrands = new Set<string>();
  const hintsByGrade = new Map<string, Set<string>>();

  for (const src of sources) {
    const fullPath = path.join(root, src.relPath);
    assert.ok(fs.existsSync(fullPath), `Missing ${fullPath}`);
    const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    const list: GeneratedQuestionRecord[] = Array.isArray(raw) ? raw : raw.questions;
    assert.strictEqual(list.length, src.expectedCount, `Expected ${src.expectedCount} items in ${src.label}, got ${list.length}`);

    for (const q of list) {
      assert.ok(!seenIds.has(q.id), `Duplicate question id across grades: ${q.id}`);
      seenIds.add(q.id);
      subStrands.add(String(q.sub_strand_id || ''));
      const g = String(q.grade_id || src.label);
      if (!hintsByGrade.has(g)) hintsByGrade.set(g, new Set());
      hintsByGrade.get(g)!.add(String(q.hint || '').trim());
      assert.strictEqual(q.content_status, 'REVIEW');
      assert.strictEqual(q.verification_status, 'UNVERIFIED');
      assert.ok(String(q.source_reference || '').startsWith('OER_SCOPE_ONLY'));
      allQuestions.push(q);
    }
  }

  assert.strictEqual(allQuestions.length, 4400, `Expected 4400 total questions, got ${allQuestions.length}`);
  assert.strictEqual(subStrands.size, 218, `Expected 218 unique sub-strands, got ${subStrands.size}`);

  const errs = validateGeneratedQuestions(allQuestions, existingPrompts);
  assert.strictEqual(errs.length, 0, `Cross-grade gate failures (${errs.length}):\n${errs.slice(0, 15).join('\n')}`);

  assert.strictEqual(hintsByGrade.get('grade-1')?.size, 600);
  assert.strictEqual(hintsByGrade.get('grade-2')?.size, 600);
  assert.strictEqual(hintsByGrade.get('grade-7')?.size, 1120);
  assert.strictEqual(hintsByGrade.get('grade-8')?.size, 1040);
  assert.strictEqual(hintsByGrade.get('grade-9')?.size, 1040);
});

console.log('\n===================================================================');
console.log(`RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('===================================================================');
if (failed > 0) process.exit(1);
