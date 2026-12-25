import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JifunoMascot, MASCOT_STATES, MascotState } from '../src/components/mascot/JifunoMascot.js';
import {
  mapSubjectToLearningWorld,
  computeLearnerLevel,
  computeLearnerAchievements
} from '../src/utils/learningWorlds.js';
import { getSubjectsForGrade } from '../src/data/curriculum/index.js';
import { StudentProfile } from '../src/types/cbe.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== World-Class Redesign: Identity, Mascots, Learning Worlds & Gamification ===');

check('Product identity uses "Learn. Play. Grow." tagline across index.html, AppNavigation, and i18n', () => {
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const navSrc = fs.readFileSync(path.resolve('src/components/navigation/AppNavigation.tsx'), 'utf8');
  const i18nSrc = fs.readFileSync(path.resolve('src/utils/i18n.ts'), 'utf8');

  assert.ok(indexHtml.includes('Learn. Play. Grow.'), 'index.html title/og must use Learn. Play. Grow.');
  assert.ok(!indexHtml.includes('Learn. Play. Level Up.'), 'index.html must not contain old tagline');
  assert.ok(navSrc.includes('Learn. Play. Grow.'), 'AppNavigation must use Learn. Play. Grow.');
  assert.ok(i18nSrc.includes('Learn. Play. Grow.'), 'i18n.ts must use Learn. Play. Grow.');
});

check('JifunoMascot renders all 7 expressive states for both Kasuku and grade buddies', () => {
  const expected: MascotState[] = [
    'idle',
    'happy',
    'celebrating',
    'thinking',
    'encouraging',
    'surprised',
    'teaching'
  ];
  assert.deepEqual(MASCOT_STATES, expected);

  for (const state of expected) {
    const kasukuHtml = renderToStaticMarkup(
      React.createElement(JifunoMascot, { mascot: 'kasuku', grade: '3', state, size: 64 })
    );
    assert.ok(
      kasukuHtml.includes('<img') || kasukuHtml.includes('<svg'),
      `Kasuku should render approved Visual Universe artwork or SVG in ${state} state`
    );
    assert.ok(kasukuHtml.includes(`data-mascot-state="${state}"`), `Kasuku should expose state=${state}`);

    const buddyHtml = renderToStaticMarkup(
      React.createElement(JifunoMascot, { grade: '4', state, size: 64 })
    );
    assert.ok(buddyHtml.includes('<svg'), `Grade 4 Buddy should render SVG in ${state} state`);
    assert.ok(buddyHtml.includes('data-mascot="sungura"'), 'Grade 4 should resolve to sungura');
  }
});

check('Interactive Learning Worlds map strictly from real curriculum subjects across Grades 3-6', () => {
  for (const gradeId of ['grade-3', 'grade-4', 'grade-5', 'grade-6']) {
    const subjects = getSubjectsForGrade(gradeId);
    assert.ok(subjects.length >= 4, `${gradeId} should have real subjects`);

    const worlds = subjects.map(s => mapSubjectToLearningWorld(s, [], 'en'));
    assert.equal(worlds.length, subjects.length, 'Worlds must match real curriculum subjects 1:1');
    assert.ok(
      worlds.some(w => w.worldName === 'Mathematics World'),
      `${gradeId} should map Mathematics to Mathematics World`
    );
    for (const w of worlds) {
      assert.ok(w.totalLessons > 0, `${gradeId}/${w.worldName} must have real lessons`);
      assert.equal(w.completedLessons, 0);
      assert.equal(w.progressPercent, 0);
    }
  }
});

check('computeLearnerLevel and computeLearnerAchievements derive honest stats from StudentProfile', () => {
  const lvl1 = computeLearnerLevel(45, 'en');
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.xpIntoLevel, 45);
  assert.equal(lvl1.xpToNextLevel, 55);
  assert.equal(lvl1.percentToNext, 45);

  const lvl3 = computeLearnerLevel(250, 'sw');
  assert.equal(lvl3.level, 3);
  assert.equal(lvl3.xpIntoLevel, 50);

  const student: StudentProfile = {
    id: 'st-test',
    userId: 'u-test',
    fullName: 'Amina',
    gradeId: 'grade-4',
    xp: 120,
    coins: 60,
    hearts: 5,
    streakDays: 4,
    completedMissionIds: ['q1', 'q2']
  };
  const achs = computeLearnerAchievements(student, 'en');
  assert.equal(achs.find(a => a.id === 'first-quest')?.unlocked, true);
  assert.equal(achs.find(a => a.id === 'streak-3')?.unlocked, true);
  assert.equal(achs.find(a => a.id === 'xp-100')?.unlocked, true);
  assert.equal(achs.find(a => a.id === 'shilingi-saver')?.unlocked, true);
  assert.equal(achs.find(a => a.id === 'world-explorer')?.unlocked, false);
});

check('Exercise renderers use grade tokens and ParentDashboard shows calm consistency & subjects summary', () => {
  const fillSrc = fs.readFileSync(path.resolve('src/components/questions/FillBlankQuestion.tsx'), 'utf8');
  const orderSrc = fs.readFileSync(path.resolve('src/components/questions/OrderingQuestion.tsx'), 'utf8');
  const parentSrc = fs.readFileSync(path.resolve('src/components/parent/ParentDashboard.tsx'), 'utf8');

  assert.ok(fillSrc.includes('getGradeUiTokens') && !fillSrc.includes('#1E1B4B'));
  assert.ok(orderSrc.includes('getGradeUiTokens') && !orderSrc.includes('#1E1B4B'));
  assert.ok(parentSrc.includes('Learning Consistency & Time'));
  assert.ok(parentSrc.includes('Subjects Studied & Achievements'));
  assert.ok(parentSrc.includes('Completed lessons:'));
});

console.log(`ALL ${passed} WORLD-CLASS REDESIGN CHECKS PASSED.`);
