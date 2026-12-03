import { getActiveGrades, getGradeById } from '../src/config/gradesConfig.js';
import { getExactCurriculumGrade, getPublishedQuestsForGrade } from '../src/data/curriculum/index.js';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ [PASS] ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failed++;
  }
}

console.log('===========================================================');
console.log('📚 P6 GRADES 1-9 CONFIGURABILITY & HONEST COVERAGE TEST');
console.log('===========================================================');

const grades = getActiveGrades();
assert(grades.length >= 9, `All Grades 1-9 are configured dynamically (found ${grades.length})`);

for (let g = 1; g <= 9; g++) {
  const id = `grade-${g}`;
  const cfg = getGradeById(id);
  assert(Boolean(cfg) && cfg!.gradeNumber === g, `Configured grade record exists for ${id}`);
}

// Grades 3-6 have published legacy curriculum quests
for (const g of ['grade-3', 'grade-4', 'grade-5', 'grade-6']) {
  const exact = getExactCurriculumGrade(g);
  const quests = getPublishedQuestsForGrade(g);
  assert(Boolean(exact) && quests.length > 0, `${g} has published curriculum quests (${quests.length})`);
}

// Grades 1, 2, 7, 8, 9 must NEVER silently return Grade 4 quests
for (const g of ['grade-1', 'grade-2', 'grade-7', 'grade-8', 'grade-9']) {
  const exact = getExactCurriculumGrade(g);
  const quests = getPublishedQuestsForGrade(g);
  const hasGrade4Fallback = Boolean(exact && exact.id === 'grade-4');
  assert(!hasGrade4Fallback, `${g} does NOT silently fall back to grade-4`);
  if (!exact) {
    assert(quests.length === 0, `${g} honestly reports 0 published quests until KICD review is complete`);
  }
}

console.log(`\n===========================================================`);
console.log(`P6 Grades 1-9 Honest Coverage: ${passed} passed, ${failed} failed`);
console.log(`===========================================================`);
process.exit(failed > 0 ? 1 : 0);
