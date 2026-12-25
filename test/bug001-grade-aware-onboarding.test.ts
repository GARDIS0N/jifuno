/**
 * BUG 001 Regression Test Suite — Grade-Aware Onboarding (Grades 1–9)
 *
 * Verifies:
 * 1. Every grade from Grade 1 to Grade 9 receives distinct, grade-calibrated Quick Check questions.
 * 2. Grades 1, 2, 7, 8, and 9 never silently fall back to Grade 3 or Grade 4 questions.
 * 3. Interests, learning-style/goal prompts, level-check badges, and daily goals adapt by grade band.
 * 4. Changing grade resets grade-specific onboarding answers without losing learner profile progress.
 * 5. Rendered InterestsStep, LevelCheckStep, and DailyGoalStep differ cleanly across G1, G3, G6, and G9.
 * 6. POST /api/onboarding/check-answer grades Grades 1–9 authoritatively on the server.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import express from 'express';
import { AddressInfo } from 'node:net';
import { GradeOnboardingHeader } from '../src/components/onboarding/GradeOnboardingHeader.js';
import {
  getQuickCheckQuestionsForGrade,
  getPlacementQuestionsForGrade,
  evaluateQuickCheckAnswer
} from '../src/services/placementQuestions.js';
import {
  getInterestSubjectsForGrade,
  getOnboardingProfilePromptForGrade,
  getInterestsCopyForGrade,
  getLevelCheckCopyForGrade,
  getDailyGoalOptionsForGrade
} from '../src/config/onboardingConfig.js';
import {
  resetOnboarding,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingLearningPreference,
  recordPlacementResult,
  recordFirstLessonCompletion,
  getOnboardingState
} from '../src/services/onboardingStorage.js';
import { InterestsStep } from '../src/components/onboarding/steps/InterestsStep.js';
import { LevelCheckStep } from '../src/components/onboarding/steps/LevelCheckStep.js';
import { DailyGoalStep } from '../src/components/onboarding/steps/DailyGoalStep.js';
import { getGradeStyles } from '../src/utils/gradeStyles.js';
import { normalizeGrade } from '../src/utils/themeManager.js';
import { apiRouter } from '../server/apiRouter.js';

// Clean in-memory localStorage mock for Node test execution
const memStore: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in memStore ? memStore[k] : null),
  setItem: (k: string, v: string) => { memStore[k] = String(v); },
  removeItem: (k: string) => { delete memStore[k]; },
  clear: () => { for (const k of Object.keys(memStore)) delete memStore[k]; },
  length: 0,
  key: () => null
};

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}: ${err?.message || err}`);
    failed++;
  }
}

const ALL_GRADES = [
  'grade-1', 'grade-2', 'grade-3',
  'grade-4', 'grade-5', 'grade-6',
  'grade-7', 'grade-8', 'grade-9'
];

async function run() {
  console.log('\nRunning BUG 001 Grade-Aware Onboarding Regression Suite (Grades 1–9)...\n');

  await test('1. Every grade 1–9 returns 3 distinct, valid, bilingual Quick Check questions', () => {
    const seenPromptSets = new Map<string, string>();
    const seenIds = new Set<string>();

    for (const gradeId of ALL_GRADES) {
      const questions = getQuickCheckQuestionsForGrade(gradeId);
      assert.equal(questions.length, 3, `${gradeId} must return 3 Quick Check questions`);

      const promptSignature = questions.map(q => q.prompt).join(' || ');
      assert.ok(
        !seenPromptSets.has(promptSignature),
        `${gradeId} Quick Check prompts must not duplicate ${seenPromptSets.get(promptSignature)}`
      );
      seenPromptSets.set(promptSignature, gradeId);

      for (const q of questions) {
        assert.ok(!seenIds.has(q.id), `Question ID ${q.id} must be unique across all grades`);
        seenIds.add(q.id);
        assert.ok(q.id.includes(gradeId), `Question ID ${q.id} must reference ${gradeId}`);
        assert.ok(q.prompt.length > 10, `${q.id} must have a non-empty English prompt`);
        assert.ok(q.swahiliPrompt && q.swahiliPrompt.length > 10, `${q.id} must have a Swahili prompt`);
        assert.ok(Array.isArray(q.options) && q.options.length >= 3, `${q.id} must have >= 3 options`);
        assert.ok(
          q.options.some(o => o.id === q.correctOptionId),
          `${q.id} correctOptionId must match one of its options`
        );
        assert.ok(q.explanation && q.explanation.length > 5, `${q.id} must have an explanation`);
      }
    }
  });

  await test('2. getPlacementQuestionsForGrade never falls back to Grade 3/4 for Grades 1, 2, 7, 8, 9', () => {
    for (const gradeId of ['grade-1', 'grade-2', 'grade-7', 'grade-8', 'grade-9']) {
      const qs = getPlacementQuestionsForGrade(gradeId, 'math');
      assert.ok(qs.length >= 3, `${gradeId} must return >= 3 placement questions`);
      assert.ok(
        qs.every(q => q.id.includes(gradeId)),
        `${gradeId} placement questions must belong to ${gradeId} (got: ${qs.map(q => q.id).join(', ')})`
      );
    }
  });

  await test('3. Grade bands produce distinct subjects, personalization prompts, badges, and daily goals', () => {
    const g1Subjects = getInterestSubjectsForGrade('grade-1').map(s => s.nameEn);
    const g6Subjects = getInterestSubjectsForGrade('grade-6').map(s => s.nameEn);
    const g9Subjects = getInterestSubjectsForGrade('grade-9').map(s => s.nameEn);

    assert.notDeepEqual(g1Subjects, g6Subjects, 'Grade 1 and Grade 6 subject labels must differ');
    assert.notDeepEqual(g6Subjects, g9Subjects, 'Grade 6 and Grade 9 subject labels must differ');
    assert.ok(g9Subjects.includes('Integrated Science'), 'Grade 9 must include Integrated Science');
    assert.ok(g1Subjects.includes('Counting & Numbers'), 'Grade 1 must use Lower Primary friendly subject labels');

    const g1Prompt = getOnboardingProfilePromptForGrade('grade-1');
    const g6Prompt = getOnboardingProfilePromptForGrade('grade-6');
    const g9Prompt = getOnboardingProfilePromptForGrade('grade-9');
    assert.notEqual(g1Prompt.questionEn, g6Prompt.questionEn);
    assert.notEqual(g6Prompt.questionEn, g9Prompt.questionEn);
    assert.ok(g9Prompt.choices.some(c => c.labelEn.includes('KJSEA')), 'Grade 9 study goal must include KJSEA prep');

    assert.notEqual(getInterestsCopyForGrade('grade-1').headingEn, getInterestsCopyForGrade('grade-9').headingEn);
    assert.equal(getLevelCheckCopyForGrade('grade-1').badgeEn, 'Grade 1 Warm-Up');
    assert.equal(getLevelCheckCopyForGrade('grade-6').badgeEn, 'Grade 6 Quick Check');
    assert.equal(getLevelCheckCopyForGrade('grade-9').badgeEn, 'Grade 9 Diagnostic');

    const g1Goals = getDailyGoalOptionsForGrade('grade-1').map(g => g.minutes);
    const g9Goals = getDailyGoalOptionsForGrade('grade-9').map(g => g.minutes);
    assert.notDeepEqual(g1Goals, g9Goals, 'Junior School daily goal options should differ from Lower Primary');
  });

  await test('4. Changing grade resets grade-specific answers while preserving learner identity & progress', () => {
    resetOnboarding();
    setOnboardingGrade('grade-1');
    setOnboardingLearnerName('Amina');
    setOnboardingLearningPreference('stories', 'grade-1');
    recordPlacementResult(3);
    recordFirstLessonCompletion('mission-g1-intro', 25, 10);

    const before = getOnboardingState();
    assert.equal(before.guestProgress.placementScore, 3);
    assert.equal(before.guestProgress.placementCompleted, true);
    assert.equal(before.guestProgress.learningPreference, 'stories');

    // Switch to Grade 9
    setOnboardingGrade('grade-9');
    const after = getOnboardingState();
    assert.equal(after.gradeId, 'grade-9');
    assert.equal(after.guestProgress.gradeId, 'grade-9');
    assert.equal(after.guestProgress.placementScore, 0, 'Placement score must reset on grade change');
    assert.equal(after.guestProgress.placementCompleted, false, 'Placement completed flag must reset on grade change');
    assert.equal(after.guestProgress.learningPreference, undefined, 'Learning preference must reset on grade change');
    // Preserved identity & progress
    assert.equal(after.guestProgress.learnerName, 'Amina', 'Learner name must be preserved');
    assert.equal(after.guestProgress.xp, 25, 'Earned XP must be preserved');
    assert.equal(after.guestProgress.coins, 20, 'Earned coins must be preserved');
  });

  await test('5. Rendered UI steps show distinct grade-appropriate questions & options for G1, G3, G6, and G9', () => {
    const snapshots: Record<string, { interests: string; levelCheck: string; dailyGoal: string }> = {};

    for (const gradeId of ['grade-1', 'grade-3', 'grade-6', 'grade-9']) {
      const gradeNum = normalizeGrade(gradeId);
      const styles = getGradeStyles(gradeNum);
      const questions = getQuickCheckQuestionsForGrade(gradeId);

      snapshots[gradeId] = {
        interests: renderToStaticMarkup(
          React.createElement(InterestsStep, {
            gradeNum,
            gradeId,
            styles,
            selectedInterests: ['math'],
            language: 'en',
            onSelectInterest: () => {}
          })
        ),
        levelCheck: renderToStaticMarkup(
          React.createElement(LevelCheckStep, {
            gradeNum,
            gradeId,
            styles,
            language: 'en',
            placementQuestions: questions,
            currentQIndex: 0,
            selectedOption: null,
            isAnswerChecked: false,
            isOptionCorrect: null,
            onSelectOption: () => {},
            onCheckAnswer: () => {},
            onNextQuestion: () => {}
          })
        ),
        dailyGoal: renderToStaticMarkup(
          React.createElement(DailyGoalStep, {
            gradeNum,
            gradeId,
            styles,
            selectedGoal: 10,
            language: 'en',
            onChangeGoal: () => {},
            onSelectGoal: () => {}
          })
        )
      };
    }

    assert.ok(snapshots['grade-1'].levelCheck.includes('3 mangoes'));
    assert.ok(snapshots['grade-3'].levelCheck.includes('KSh 50'));
    assert.ok(snapshots['grade-6'].levelCheck.includes('25% discount'));
    assert.ok(snapshots['grade-9'].levelCheck.includes('2(x - 3) = x + 5'));

    assert.ok(snapshots['grade-1'].interests.includes('Counting &amp; Numbers'));
    assert.ok(snapshots['grade-6'].interests.includes('Science &amp; Technology'));
    assert.ok(snapshots['grade-9'].interests.includes('Integrated Science'));
    assert.ok(snapshots['grade-9'].dailyGoal.includes('25 min / day'));
  });

  await test('6. POST /api/onboarding/check-answer grades G1, G3, G6, G9 authoritatively & rejects bad inputs', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api', apiRouter);
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

    try {
      for (const gradeId of ['grade-1', 'grade-3', 'grade-6', 'grade-9']) {
        const q = getQuickCheckQuestionsForGrade(gradeId)[0];
        const wrongOpt = (q.options || []).find(o => o.id !== q.correctOptionId)!;

        const okRes = await fetch(`${base}/onboarding/check-answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gradeId, questionId: q.id, selectedOptionId: q.correctOptionId })
        });
        const okJson = await okRes.json();
        assert.equal(okRes.status, 200);
        assert.equal(okJson.isCorrect, true, `${gradeId} correct option must grade true`);
        assert.equal(okJson.correctOptionId, q.correctOptionId);
        assert.ok(okJson.explanation.length > 5);

        const wrongRes = await fetch(`${base}/onboarding/check-answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gradeId, questionId: q.id, selectedOptionId: wrongOpt.id })
        });
        const wrongJson = await wrongRes.json();
        assert.equal(wrongRes.status, 200);
        assert.equal(wrongJson.isCorrect, false, `${gradeId} wrong option must grade false`);
      }

      // Cross-grade mismatch returns 404
      const g1Q = getQuickCheckQuestionsForGrade('grade-1')[0];
      const mismatchRes = await fetch(`${base}/onboarding/check-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gradeId: 'grade-9', questionId: g1Q.id, selectedOptionId: g1Q.correctOptionId })
      });
      assert.equal(mismatchRes.status, 404, 'Grade-1 question checked against Grade-9 must return 404');

      // Missing fields return 400
      const badRes = await fetch(`${base}/onboarding/check-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gradeId: 'grade-9' })
      });
      assert.equal(badRes.status, 400, 'Missing questionId/selectedOptionId must return 400');

      // Direct unit check on evaluator
      const evalMiss = evaluateQuickCheckAnswer('grade-9', 'nonexistent-id', 'opt-1');
      assert.equal(evalMiss.found, false);
    } finally {
      await new Promise<void>((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      });
    }
  });

  await test('7. GradeOnboardingHeader uses accurate grade progress aria-label across G1-9 and DuolingoLessonModal reserves bottom footer clearance', () => {
    const g1Html = renderToStaticMarkup(
      React.createElement(GradeOnboardingHeader, {
        currentStep: 'INTERESTS',
        grade: '1',
        onBack: () => {},
        onSkip: () => {},
        language: 'en'
      })
    );
    const g9Html = renderToStaticMarkup(
      React.createElement(GradeOnboardingHeader, {
        currentStep: 'LEVEL_CHECK',
        grade: '9',
        onBack: () => {},
        onSkip: () => {},
        language: 'en'
      })
    );
    assert.ok(g1Html.includes('Grade 1 Learning Progress'), 'Grade 1 header must label Grade 1 progress');
    assert.ok(!g1Html.includes('Grade 6 Assessment Progress'), 'Grade 1 header must not fall back to Grade 6 label');
    assert.ok(g9Html.includes('Grade 9 Learning Progress'), 'Grade 9 header must label Grade 9 progress');
    assert.ok(!g9Html.includes('Grade 6 Assessment Progress'), 'Grade 9 header must not fall back to Grade 6 label');

    const modalSrc = fs.readFileSync(path.resolve('src/components/session/DuolingoLessonModal.tsx'), 'utf8');
    assert.ok(
      modalSrc.includes('pb-24 sm:pb-28'),
      'DuolingoLessonModal question body must reserve bottom clearance (pb-24 sm:pb-28) above sticky action bar'
    );
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
  process.exitCode = failed > 0 ? 1 : 0;
}

run().catch(err => {
  console.error('Unhandled error in BUG 001 regression suite:', err);
  process.exitCode = 1;
});
