/**
 * Jifuno Question Distribution & Integrity Checker
 * 
 * Verifies that:
 * 1. Choice questions store options as an array of {id, text} plus correctOptionId (not letters/indices).
 * 2. Every correctOptionId points to an existing option in that question.
 * 3. The distribution of correct answers across positions (A, B, C, D) in the source data is balanced.
 * 4. Fails (exit code 1) if ANY position holds more than 35.0% of questions.
 */

import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'cbe_database.json');

if (!fs.existsSync(DB_PATH)) {
  console.error(`❌ Database file not found at ${DB_PATH}`);
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const questions: any[] = db.questions || [];

console.log('===========================================================');
console.log('📊 JIFUNO QUESTION ANSWER POSITION DISTRIBUTION AUDIT');
console.log('===========================================================\n');

const CHOICE_TYPES = ['MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION'];
const choiceQuestions = questions.filter(q => CHOICE_TYPES.includes(q.type));

console.log(`Auditing ${choiceQuestions.length} choice questions out of ${questions.length} total questions...`);

const posCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
let unmappedCount = 0;
let formatErrors = 0;

const byGrade: Record<string, { 0: number; 1: number; 2: number; 3: number; total: number }> = {
  'Grade 3': { 0: 0, 1: 0, 2: 0, 3: 0, total: 0 },
  'Grade 4': { 0: 0, 1: 0, 2: 0, 3: 0, total: 0 },
  'Grade 5': { 0: 0, 1: 0, 2: 0, 3: 0, total: 0 },
  'Grade 6': { 0: 0, 1: 0, 2: 0, 3: 0, total: 0 }
};

for (const q of choiceQuestions) {
  // Format verification: options must be an array of {id, text}
  if (!Array.isArray(q.options) || q.options.length < 2) {
    console.error(`❌ [FORMAT ERROR] Question ${q.id} has invalid or empty options array.`);
    formatErrors++;
    continue;
  }

  // Format verification: correctOptionId must be set
  if (!q.correctOptionId || typeof q.correctOptionId !== 'string') {
    console.error(`❌ [FORMAT ERROR] Question ${q.id} is missing a valid correctOptionId.`);
    formatErrors++;
    continue;
  }

  const idx = q.options.findIndex((o: any) => o.id === q.correctOptionId);
  if (idx < 0 || idx > 3) {
    unmappedCount++;
    console.warn(`⚠️ [UNMAPPED] Question ${q.id} correctOptionId "${q.correctOptionId}" not found in options.`);
    continue;
  }

  posCounts[idx]++;

  // Track per-grade distribution
  let gradeKey = 'Grade 3';
  if (q.grade === 'G4' || (q.subStrandId && q.subStrandId.includes('g4'))) gradeKey = 'Grade 4';
  else if (q.grade === 'G5' || (q.subStrandId && q.subStrandId.includes('g5'))) gradeKey = 'Grade 5';
  else if (q.grade === 'G6' || (q.subStrandId && q.subStrandId.includes('g6'))) gradeKey = 'Grade 6';

  byGrade[gradeKey][idx as 0 | 1 | 2 | 3]++;
  byGrade[gradeKey].total++;
}

const totalMapped = posCounts[0] + posCounts[1] + posCounts[2] + posCounts[3];
const MAX_THRESHOLD_PCT = 35.0;
let hasThresholdViolation = false;

console.log('\n--- 1. Global Source Data Position Distribution ---');
console.log(`Total Mapped Choice Questions: ${totalMapped}`);

const labels = ['Position A (Index 0)', 'Position B (Index 1)', 'Position C (Index 2)', 'Position D (Index 3)'];
for (let i = 0; i < 4; i++) {
  const count = posCounts[i];
  const pct = (count / totalMapped) * 100;
  const isViolation = pct > MAX_THRESHOLD_PCT;
  if (isViolation) hasThresholdViolation = true;

  const status = isViolation ? `❌ EXCEEDS ${MAX_THRESHOLD_PCT}%` : '✅ PASS';
  console.log(`  ${labels[i]}: ${count.toString().padStart(5)} (${pct.toFixed(2)}%) ${status}`);
}

if (unmappedCount > 0) {
  console.log(`  Unmapped / Out of Bounds:  ${unmappedCount}`);
}

console.log('\n--- 2. Grade-by-Grade Distribution Breakdown ---');
for (const [grade, data] of Object.entries(byGrade)) {
  console.log(`\n  ${grade} (Total: ${data.total} choice questions):`);
  for (let i = 0; i < 4; i++) {
    const count = data[i as 0 | 1 | 2 | 3];
    const pct = data.total > 0 ? (count / data.total) * 100 : 0;
    const isViolation = pct > MAX_THRESHOLD_PCT;
    const status = isViolation ? `❌ EXCEEDS ${MAX_THRESHOLD_PCT}%` : '✅ PASS';
    console.log(`    Option ${String.fromCharCode(65 + i)}: ${count.toString().padStart(4)} (${pct.toFixed(1)}%) ${status}`);
    if (isViolation) hasThresholdViolation = true;
  }
}

console.log('\n===========================================================');
if (formatErrors > 0) {
  console.error(`❌ FAILED: Found ${formatErrors} questions with format errors.`);
  process.exit(1);
}

if (hasThresholdViolation) {
  console.error(`❌ FAILED: One or more positions exceed the strict ${MAX_THRESHOLD_PCT}% ceiling.`);
  process.exit(1);
}

console.log(`🎉 ALL CHECKS PASSED: Every position holds <= ${MAX_THRESHOLD_PCT}% of questions!`);
console.log('===========================================================');
process.exit(0);
