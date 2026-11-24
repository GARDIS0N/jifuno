import fs from 'node:fs';
import path from 'node:path';
import { CBC_COMPETENCY_TAGS, CbcGradeDataset, CbcQuestion } from '../src/data/cbc/types.js';

const errors: string[] = [];

function fail(msg: string) {
  errors.push(msg);
}

function assertBilingual(label: string, val: { en?: string; sw?: string } | undefined) {
  if (!val || typeof val.en !== 'string' || val.en.trim().length === 0) {
    fail(`${label}: missing English (en) translation`);
  }
  if (!val || typeof val.sw !== 'string' || val.sw.trim().length === 0) {
    fail(`${label}: missing Kiswahili (sw) translation`);
  }
}

console.log('=== Prompts 17-18: CBC Schema & Translation Integrity Validation ===');

const schemaPath = path.resolve('src/data/cbc/schema.json');
const seedPath = path.resolve('src/data/cbc/grade4-mathematics.seed.json');
const draftPath = path.resolve('src/data/cbc/draft-kenyan-questions.json');

const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
if (!schema.$schema || !schema.definitions?.CbcQuestion) {
  fail('schema.json missing required Draft-07 structure or CbcQuestion definition');
}

const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8')) as CbcGradeDataset;
const draftQuestions = JSON.parse(fs.readFileSync(draftPath, 'utf8')) as CbcQuestion[];

if (!Number.isInteger(seed.grade) || seed.grade < 1) fail('Seed grade must be an integer >= 1');
assertBilingual('learningArea.name', seed.learningArea?.name);
if (seed.units.length !== 3) fail(`Seed must have 3 units, found ${seed.units.length}`);
if (seed.lessons.length !== 5) fail(`Seed must have 5 lessons, found ${seed.lessons.length}`);

const strandIds = new Set(seed.strands.map(s => {
  assertBilingual(`strand(${s.id}).title`, s.title);
  if (s.learningAreaId !== seed.learningArea.id) fail(`strand(${s.id}) invalid learningAreaId`);
  return s.id;
}));

const subStrandIds = new Set(seed.subStrands.map(ss => {
  assertBilingual(`subStrand(${ss.id}).title`, ss.title);
  if (!strandIds.has(ss.strandId)) fail(`subStrand(${ss.id}) broken strandId: ${ss.strandId}`);
  return ss.id;
}));

const unitIds = new Set(seed.units.map(u => {
  assertBilingual(`unit(${u.id}).title`, u.title);
  if (!subStrandIds.has(u.subStrandId)) fail(`unit(${u.id}) broken subStrandId: ${u.subStrandId}`);
  return u.id;
}));

const seedQuestionIds = new Set(seed.questions.map(q => q.id));

for (const lesson of seed.lessons) {
  assertBilingual(`lesson(${lesson.id}).title`, lesson.title);
  if (!unitIds.has(lesson.unitId)) fail(`lesson(${lesson.id}) broken unitId: ${lesson.unitId}`);
  if (!lesson.questionIds.length) fail(`lesson(${lesson.id}) must reference at least 1 question`);
  for (const qId of lesson.questionIds) {
    if (!seedQuestionIds.has(qId)) fail(`lesson(${lesson.id}) broken questionId: ${qId}`);
  }
}

const validateQuestion = (q: CbcQuestion, labelPrefix: string, expectDraftStatus: boolean) => {
  const prefix = `${labelPrefix}(${q.id})`;
  assertBilingual(`${prefix}.scenario`, q.scenario);
  assertBilingual(`${prefix}.prompt`, q.prompt);
  assertBilingual(`${prefix}.explanation`, q.explanation);
  assertBilingual(`${prefix}.hint`, q.hint);
  if (![1, 2, 3].includes(q.difficulty)) fail(`${prefix}: invalid difficulty ${q.difficulty}`);
  if (!Number.isInteger(q.grade) || q.grade < 1) fail(`${prefix}: invalid grade ${q.grade}`);
  if (!subStrandIds.has(q.subStrandId)) fail(`${prefix}: broken subStrandId ${q.subStrandId}`);
  if (!q.competencyTags?.length) fail(`${prefix}: missing competencyTags`);
  for (const tag of q.competencyTags || []) {
    if (!(CBC_COMPETENCY_TAGS as readonly string[]).includes(tag)) {
      fail(`${prefix}: invalid competencyTag ${tag}`);
    }
  }
  for (const opt of q.options || []) {
    assertBilingual(`${prefix}.option(${opt.id})`, opt.text);
  }
  if (q.type === 'multiple_choice' || q.type === 'listen_and_answer') {
    if (typeof q.correctAnswer !== 'string' || !q.options.some(o => o.id === q.correctAnswer)) {
      fail(`${prefix}: correctAnswer ${q.correctAnswer} not found in options`);
    }
  }
  if (expectDraftStatus && q.status !== 'draft, needs teacher review') {
    fail(`${prefix}: draft question must carry status "draft, needs teacher review"`);
  }
};

seed.questions.forEach(q => validateQuestion(q, 'seedQuestion', false));
draftQuestions.forEach(q => validateQuestion(q, 'draftQuestion', true));

if (errors.length > 0) {
  console.error(`VALIDATION FAILED WITH ${errors.length} ERROR(S):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `  PASS: schema.json + grade4-mathematics.seed.json (3 units, 5 lessons, ${seed.questions.length} questions) + draft-kenyan-questions.json (${draftQuestions.length} draft questions) validated with zero broken references or missing translations.`
);
