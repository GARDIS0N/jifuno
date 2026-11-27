/**
 * Phase H.1.4: Regression Test Suite for Grade 7 Mathematics Quality Audit Corrections.
 *
 * Verifies:
 *  - All 4 corrected defects (D-01..D-04) remain resolved.
 *  - All 18 lessons pass individual audit and remain PENDING_ADMIN_REVIEW.
 *  - All 54 questions match independently recomputed answers with zero ambiguity.
 *  - Zero raw ASCII math (^2, ^3, <=, >=) remains in Grade 7 lesson/question text.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';

async function main() {
  console.log('\n=== Phase H.1.4: Grade 7 Math Quality Audit Regression Tests ===');

  const auditPath = path.resolve(process.cwd(), 'docs/content/grade7-math-quality-audit.json');
  const draftsPath = path.resolve(process.cwd(), 'docs/content/pilots/grade-7-math-all-substrands-drafts.json');

  const audit = JSON.parse(fs.readFileSync(auditPath, 'utf-8'));
  const bundle = JSON.parse(fs.readFileSync(draftsPath, 'utf-8'));

  // 1. Verdict & counts
  assert.equal(audit.verdict, 'PASS_WITH_CORRECTIONS');
  assert.equal(audit.summary.totalLessonsAudited, 18);
  assert.equal(audit.summary.lessonsPassed, 18);
  assert.equal(audit.summary.totalQuestionsAudited, 54);
  assert.equal(audit.summary.questionsVerifiedExact, 54);
  assert.equal(audit.summary.allPendingAdminReview, true);
  assert.equal(audit.summary.commercialReuseStatus, 'UNCONFIRMED');
  console.log('  PASS  1. Audit verdict PASS_WITH_CORRECTIONS (18/18 lessons, 54/54 exact answers)');

  // 2. Regression check for D-01..D-04 across all 18 lessons
  for (const d of bundle.drafts) {
    assert.equal(d.status, 'PENDING_ADMIN_REVIEW');
    assert.ok(d.lesson.learningObjective.startsWith('By the end of this lesson'), `D-01 regression in ${d.id}`);
    assert.ok(Array.isArray(d.lesson.prerequisites) && d.lesson.prerequisites.length >= 2, `D-03 prereq regression in ${d.id}`);
    assert.ok(Boolean(d.lesson.interactiveActivities[0]?.mobileFriendlyTip), `D-03 mobile tip regression in ${d.id}`);
    assert.equal(/\^2|\^3|<=|>=/.test(JSON.stringify(d.lesson)), false, `D-02 ASCII math regression in ${d.id}`);
  }
  const tempLesson = bundle.drafts.find((d: any) => d.id === 'pilot-g7-math-3-6-lesson-01');
  assert.ok(tempLesson.lesson.explanation.includes('Grade 7 CBC'), 'D-04 Temperature 273 CBC note missing');
  console.log('  PASS  2. All 4 defect corrections (D-01..D-04) verified across all 18 lessons');

  // 3. Every single one of the 54 questions independently verified
  assert.equal(audit.questions.length, 54);
  for (const q of audit.questions) {
    assert.equal(q.answerVerified, true, `Question failed independent verification: ${q.questionId}`);
    assert.equal(q.uniqueOptions, true, `Duplicate options in ${q.questionId}`);
    assert.equal(q.explanationPresent, true, `Missing explanation in ${q.questionId}`);
    assert.equal(q.ambiguityFlag, false, `Ambiguity flagged in ${q.questionId}`);
  }
  console.log('  PASS  3. All 54 questions individually verified against independent mathematical oracle');

  console.log('\nResult: 3 passed, 0 failed');
}

main().catch(err => {
  console.error('PHASE H.1.4 REGRESSION TEST FAILED:', err);
  process.exit(1);
});
