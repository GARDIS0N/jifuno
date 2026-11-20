import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getAccessibilityPreferences,
  saveAccessibilityPreferences
} from '../src/utils/accessibilitySettings.js';
import { AnswerFeedback } from '../src/components/common/AnswerFeedback.js';
import { precacheUnitLessonsAndAudio } from '../src/services/offlineSync.js';

let passed = 0;
function check(label: string, fn: () => void | Promise<void>) {
  const res = fn();
  if (res instanceof Promise) {
    throw new Error('Use asyncCheck for promises');
  }
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompts 21-23: Grade 4 Polish, Accessibility & Offline Perf Tests ===');

check('Accessibility settings persist reduceMotion, Lexend/Atkinson font, and up to 130% textScale', () => {
  const store: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); }
  };

  saveAccessibilityPreferences({
    reduceMotion: true,
    readingFont: 'atkinson',
    textScale: 130,
    hapticsEnabled: false
  }, '4');

  const prefs = getAccessibilityPreferences();
  assert.equal(prefs.reduceMotion, true);
  assert.equal(prefs.readingFont, 'atkinson');
  assert.equal(prefs.textScale, 130);
  assert.equal(prefs.hapticsEnabled, false);
});

check('AnswerFeedback includes concise sr-only screen reader announcement ("Correct. Plus 10 XP.")', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: true,
      xpAmount: 10,
      language: 'en',
      gradeNum: '4',
      variant: 'drawer'
    })
  );
  assert.ok(html.includes('Correct. Plus 10 XP.'));
});

check('Scenario lines meet >= 16px (text-base) and chunky UI controls avoid border shorthand conflict', () => {
  const headerSrc = fs.readFileSync(
    path.resolve('src/components/onboarding/GradeOnboardingHeader.tsx'),
    'utf8'
  );
  assert.ok(
    headerSrc.includes('borderTopColor: tokens.neutralBorder'),
    'GradeOnboardingHeader back button must use explicit side border colors with borderBottomColor'
  );

  function collectTsxFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collectTsxFiles(full));
      else if (entry.name.endsWith('.tsx')) out.push(full);
    }
    return out;
  }

  for (const filePath of collectTsxFiles(path.resolve('src/components'))) {
    const src = fs.readFileSync(filePath, 'utf8');
    const styleBlockMix = /\{[^{}]*(borderColor\s*:[^}]*borderBottomColor\s*:|borderBottomColor\s*:[^}]*borderColor\s*:)/s;
    assert.ok(
      !styleBlockMix.test(src),
      `${path.relative(process.cwd(), filePath)} must avoid mixing shorthand borderColor with borderBottomColor in the same style object`
    );
  }

  const scenarioSrc = fs.readFileSync(path.resolve('src/components/questions/ScenarioQuestion.tsx'), 'utf8');
  const mcSrc = fs.readFileSync(path.resolve('src/components/questions/MultipleChoiceQuestion.tsx'), 'utf8');
  assert.ok(scenarioSrc.includes('text-base') && mcSrc.includes('text-base'), 'Scenario text must be >= 16px');
});

check('StudentDashboard lazy-loads Shop and Quests, and App mounts OfflineBanner', () => {
  const dashSrc = fs.readFileSync(path.resolve('src/components/student/StudentDashboard.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(dashSrc.includes('React.lazy') && dashSrc.includes('DukaniShopView') && dashSrc.includes('QuestsHubView'));
  assert.ok(appSrc.includes('<OfflineBanner'), 'App must render friendly OfflineBanner');
});

await (async () => {
  const res = await precacheUnitLessonsAndAudio([
    {
      lesson: {
        id: 'u1-l1',
        subStrandId: 'sub-1',
        title: 'Lesson 1',
        order: 1,
        estimatedMinutes: 5,
        xpReward: 25,
        coinReward: 10,
        questionsCount: 1,
        difficulty: 'BEGINNER',
        isLockedByDefault: false
      },
      questions: []
    }
  ]);
  assert.equal(res.cachedLessons, 1);
  passed++;
  console.log('  PASS: precacheUnitLessonsAndAudio stores offline unit lessons cleanly');
})();

console.log(`ALL ${passed} ACCESSIBILITY & OFFLINE PERF CHECKS PASSED.`);
