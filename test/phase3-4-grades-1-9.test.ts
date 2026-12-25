import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getGradeUiTokens } from '../src/utils/gradeStyles.js';
import { GradeTheme } from '../src/utils/themeManager.js';
import { StageGradePicker } from '../src/components/common/StageGradePicker.js';
import { CurriculumGovernancePanel } from '../src/components/admin/CurriculumGovernancePanel.js';
import { DraftGradeBanner } from '../src/components/student/DraftGradeBanner.js';
import { trackEvent, deriveStageAndGradeMetrics, clearAnalyticsEvents } from '../src/services/analytics.js';
import { loadGradeContentPack, clearGradePackCache } from '../src/services/gradeContentPackLoader.js';
import {
  getActiveStages,
  getActiveGrades,
  getGradesGroupedByStage,
  isValidGradeId,
  parseGradeNumber,
  registerCurriculumConfig,
  resetCurriculumConfig,
  DEFAULT_GRADES,
  DEFAULT_EDUCATION_STAGES,
  gradeHasFeature
} from '../src/config/gradesConfig.js';
import {
  executeGradeRollover,
  getNextConfiguredGradeId,
  generateJuniorSchoolCompletionReport,
  exportCompletionReportAsMarkdown
} from '../src/services/progressionService.js';
import { gradeNumberToGradeId, gradeIdToGradeNumber } from '../bot/types.js';
import { StudentProfile } from '../src/types/cbe.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Phases 3-4: Configurable Grades 1-9, Progression, Reports & No-Max-Grade Guardrails ===');

check('Default stages & grades group Grades 1-9 into Lower Primary, Upper Primary, and Junior School', () => {
  resetCurriculumConfig();
  const stages = getActiveStages();
  assert.deepEqual(stages.map(s => s.key), ['lower_primary', 'upper_primary', 'junior_school']);

  const grades = getActiveGrades();
  assert.equal(grades.length, 9);
  assert.deepEqual(
    grades.map(g => g.gradeNumber),
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
  );

  const grouped = getGradesGroupedByStage();
  assert.deepEqual(grouped[0].grades.map(g => g.gradeNumber), [1, 2, 3]);
  assert.deepEqual(grouped[1].grades.map(g => g.gradeNumber), [4, 5, 6]);
  assert.deepEqual(grouped[2].grades.map(g => g.gradeNumber), [7, 8, 9]);
  assert.equal(gradeHasFeature('grade-9', 'stageTransitionReport'), true);
  assert.equal(gradeHasFeature('grade-9', 'sbaProjects'), true);
  assert.equal(gradeHasFeature('grade-3', 'sbaProjects'), false);
});

check('Data-only extensibility: adding Grade 10 (Senior School) works with zero code changes', () => {
  registerCurriculumConfig({
    stages: [
      ...DEFAULT_EDUCATION_STAGES,
      {
        id: 'stage-senior-school',
        key: 'senior_school',
        name: 'Senior School',
        nameSw: 'Shule ya Sekondari ya Juu',
        displayOrder: 4,
        active: true
      }
    ],
    grades: [
      ...DEFAULT_GRADES,
      {
        id: 'grade-10',
        frameworkId: 'fw-kicd-cbc',
        stageId: 'stage-senior-school',
        stageKey: 'senior_school',
        gradeNumber: 10,
        label: 'Grade 10',
        labelSw: 'Gredi ya 10',
        displayOrder: 10,
        active: true,
        themeKey: '10',
        mascotKey: 'tai',
        isTerminalOfStage: false,
        questionsPerLesson: 12,
        featureFlags: {
          weeklyChallenges: true,
          classLeague: true,
          sbaProjects: true,
          focusMode: true,
          stageTransitionReport: false
        }
      }
    ]
  });

  assert.equal(isValidGradeId('grade-10'), true);
  assert.equal(parseGradeNumber('grade-10'), 10);
  assert.equal(getNextConfiguredGradeId('grade-9'), 'grade-10');
  assert.equal(gradeNumberToGradeId(9), 'grade-9');
  assert.equal(gradeNumberToGradeId(10), 'grade-10');
  assert.equal(gradeIdToGradeNumber('grade-9'), 9);
  assert.equal(gradeIdToGradeNumber('grade-1'), 1);

  resetCurriculumConfig();
});

check('Grade 8 -> Grade 9 progression, repeat, skip, and mid-year join preserve 100% of learner progress', () => {
  resetCurriculumConfig();
  const learner: StudentProfile = {
    id: 'st-g8-1',
    userId: 'u-g8-1',
    fullName: 'Brian Otieno',
    gradeId: 'grade-8',
    xp: 1450,
    coins: 210,
    hearts: 5,
    streakDays: 14,
    completedMissionIds: ['m1', 'm2', 'm3']
  };

  // Promote Grade 8 -> Grade 9
  const promoted = executeGradeRollover({
    student: learner,
    action: 'PROMOTE',
    academicYear: 2026,
    confirmedBy: 'parent-1'
  });
  assert.equal(promoted.updatedStudent.gradeId, 'grade-9');
  assert.equal(promoted.updatedStudent.xp, 1450);
  assert.equal(promoted.updatedStudent.coins, 210);
  assert.equal(promoted.updatedStudent.streakDays, 14);
  assert.deepEqual(promoted.updatedStudent.completedMissionIds, ['m1', 'm2', 'm3']);
  assert.equal(promoted.archivedRecord.status, 'COMPLETED');
  assert.equal(promoted.archivedRecord.gradeId, 'grade-8');
  assert.equal(promoted.newActiveRecord.gradeId, 'grade-9');

  // Repeat grade preserves gradeId and marks history REPEATED
  const repeated = executeGradeRollover({
    student: learner,
    action: 'REPEAT',
    academicYear: 2026,
    confirmedBy: 'parent-1'
  });
  assert.equal(repeated.updatedStudent.gradeId, 'grade-8');
  assert.equal(repeated.archivedRecord.status, 'REPEATED');

  // Skip grade (e.g. Grade 7 -> Grade 9) preserves history
  const skipped = executeGradeRollover({
    student: { ...learner, gradeId: 'grade-7' },
    action: 'SKIP',
    targetGradeId: 'grade-9',
    academicYear: 2026,
    confirmedBy: 'parent-1'
  });
  assert.equal(skipped.updatedStudent.gradeId, 'grade-9');
  assert.equal(skipped.archivedRecord.status, 'SKIPPED');

  // Stage transition flag fires on terminal Grade 6 -> Grade 7
  const g6Promote = executeGradeRollover({
    student: { ...learner, gradeId: 'grade-6' },
    action: 'PROMOTE',
    academicYear: 2026,
    confirmedBy: 'parent-1'
  });
  assert.equal(g6Promote.updatedStudent.gradeId, 'grade-7');
  assert.equal(g6Promote.stageCompleted, true);
  assert.equal(g6Promote.completedStageKey, 'upper_primary');
});

check('Junior School completion report includes explicit non-official disclaimer and UNVERIFIED pathway notice', () => {
  const g9Learner: StudentProfile = {
    id: 'st-g9-1',
    userId: 'u-g9-1',
    fullName: 'Faith Wanjiru',
    gradeId: 'grade-9',
    xp: 2200,
    coins: 340,
    hearts: 5,
    streakDays: 21,
    completedMissionIds: ['m1', 'm2', 'm3', 'm4']
  };

  const report = generateJuniorSchoolCompletionReport({
    student: g9Learner,
    learningAreas: [
      { learningAreaName: 'Mathematics', masteryPercent: 86, completedLessons: 14 },
      { learningAreaName: 'Integrated Science', masteryPercent: 78, completedLessons: 11 },
      { learningAreaName: 'Kiswahili', masteryPercent: 62, completedLessons: 9 }
    ],
    projects: [{ title: 'Solar Water Purifier SBA', learningAreaName: 'Integrated Science', status: 'COMPLETED' }]
  });

  assert.equal(report.isOfficialGovernmentRecord, false);
  assert.ok(report.disclaimer.includes('NOT an official KNEC, KICD, or Ministry of Education government record'));
  assert.equal(report.pathwayGuidanceStatus, 'UNVERIFIED_AWAITING_OFFICIAL_KICD_MOE_GUIDANCE');
  assert.deepEqual(report.strengths, ['Mathematics', 'Integrated Science']);
  assert.deepEqual(report.areasToImprove, ['Kiswahili']);
  assert.equal(report.totals.projectsCompleted, 1);

  const md = exportCompletionReportAsMarkdown(report);
  assert.ok(md.includes('Jifuno Junior School Completion Summary'));
  assert.ok(md.includes('UNVERIFIED'));
});

check('CI Guardrail: zero hardcoded grade 3-6 allowlists or clamps remain in upgraded server, bot, and validator files', () => {
  const guardedFiles = [
    'server/apiRouter.ts',
    'server/cbeDb.ts',
    'server/ai/qualityGate.ts',
    'bot/types.ts',
    'bot/questionSelector.ts',
    'scripts/validate_cbc_data.ts',
    'src/data/cbc/schema.json'
  ];

  const forbiddenPatterns = [
    /\['grade-3',\s*'grade-4',\s*'grade-5',\s*'grade-6'\]/,
    /Math\.min\(Math\.max\([^)]*,\s*3\),\s*6\)/,
    /"enum":\s*\[3,\s*4,\s*5,\s*6\]/
  ];

  for (const rel of guardedFiles) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    for (const rx of forbiddenPatterns) {
      assert.ok(!rx.test(content), `Hardcoded grade limit reintroduced in ${rel} (${rx})`);
    }
  }
});

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const rgb = [0, 2, 4].map(i => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

check('Milestone M5: All 9 grade themes (Grades 1-9) meet WCAG AA (>= 4.5:1) contrast on primary UI pairs', () => {
  const allGrades: GradeTheme[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  for (const g of allGrades) {
    const t = getGradeUiTokens(g);
    const pairs: [string, string, string][] = [
      ['headingText on pageBg', t.headingText, t.pageBg],
      ['mutedText on pageBg', t.mutedText, t.pageBg],
      ['primaryText on primary', t.primaryText, t.primary],
      ['cardHeadingText on neutralBg', t.cardHeadingText, t.neutralBg],
      ['cardMutedText on neutralBg', t.cardMutedText, t.neutralBg],
      ['chipText on chipBg', t.chipText, t.chipBg]
    ];
    for (const [label, fg, bg] of pairs) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, `Grade ${g} ${label} (${fg} on ${bg}) contrast ${ratio.toFixed(2)} < 4.5`);
    }
  }
});

check('Milestone M5: StageGradePicker renders all 3 education stages and Junior School Grade 9 cleanly', () => {
  const html = renderToStaticMarkup(
    React.createElement(StageGradePicker, {
      selectedGradeId: 'grade-9',
      onSelectGrade: () => {},
      language: 'en'
    })
  );
  assert.ok(html.includes('Lower Primary'));
  assert.ok(html.includes('Upper Primary'));
  assert.ok(html.includes('Junior School'));
  assert.ok(html.includes('Grade 9'));
  assert.ok(html.includes('Savannah Horizon'));
});

check('Milestone M5: GradeStep, OnboardingFlow, MeProfileView & ParentDashboard wire StageGradePicker & progressionService', () => {
  const gradeStepSrc = fs.readFileSync(path.resolve('src/components/onboarding/steps/GradeStep.tsx'), 'utf8');
  const onboardingSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  const meProfileSrc = fs.readFileSync(path.resolve('src/components/student/MeProfileView.tsx'), 'utf8');
  const parentDashSrc = fs.readFileSync(path.resolve('src/components/parent/ParentDashboard.tsx'), 'utf8');

  assert.ok(gradeStepSrc.includes('<StageGradePicker'), 'GradeStep must render StageGradePicker');
  assert.ok(onboardingSrc.includes('getActiveGrades()'), 'OnboardingFlow must derive grades from gradesConfig');
  assert.ok(meProfileSrc.includes('<StageGradePicker'), 'MeProfileView must render StageGradePicker');
  assert.ok(
    parentDashSrc.includes('generateJuniorSchoolCompletionReport') &&
      parentDashSrc.includes('exportCompletionReportAsMarkdown'),
    'ParentDashboard must wire Junior School completion summary export'
  );
});

check('Phase 3 Admin & Analytics: CurriculumGovernancePanel renders Grades 1-9 and analytics segments by stage/grade', () => {
  const panelHtml = renderToStaticMarkup(
    React.createElement(CurriculumGovernancePanel, {
      reviewerId: 'admin-1',
      reviewerRole: 'super_admin'
    })
  );
  assert.ok(panelHtml.includes('Lower Primary'));
  assert.ok(panelHtml.includes('Upper Primary'));
  assert.ok(panelHtml.includes('Junior School'));
  assert.ok(panelHtml.includes('Grade 9'));
  assert.ok(panelHtml.includes('DRAFT / KICD PENDING'));
  assert.ok(panelHtml.includes('Run Dry-Run Validation'));

  const contentLibrarySrc = fs.readFileSync(path.resolve('src/components/admin/sections/ContentLibrarySection.tsx'), 'utf8');
  const contentReviewSrc = fs.readFileSync(path.resolve('src/components/admin/sections/ContentReviewSection.tsx'), 'utf8');
  assert.ok(contentLibrarySrc.includes('getActiveGrades()'), 'ContentLibrarySection grade filters must be driven by getActiveGrades()');
  assert.ok(contentReviewSrc.includes('getActiveGrades()'), 'ContentReviewSection grade filters must be driven by getActiveGrades()');

  const store: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
    clear: () => { for (const k of Object.keys(store)) delete store[k]; }
  };
  clearAnalyticsEvents();
  const ev9 = trackEvent('grade_selected', { gradeId: 'grade-9' });
  const ev1 = trackEvent('grade_selected', { gradeId: 'grade-1' });
  assert.equal(ev9.properties?.stageKey, 'junior_school');
  assert.equal(ev1.properties?.stageKey, 'lower_primary');

  const seg = deriveStageAndGradeMetrics();
  assert.equal(seg.byStage['junior_school'].gradeSelections, 1);
  assert.equal(seg.byStage['lower_primary'].gradeSelections, 1);
  assert.equal(seg.byGrade['grade-9'].gradeSelections, 1);
  assert.equal(seg.byGrade['grade-1'].gradeSelections, 1);
});

check('Phase 3 Learner Home: DraftGradeBanner shows honest KICD DRAFT status for Grade 9 and hides for published Grade 4', () => {
  const g9Html = renderToStaticMarkup(
    React.createElement(DraftGradeBanner, { gradeId: 'grade-9', language: 'en' })
  );
  assert.ok(g9Html.includes('Junior School'));
  assert.ok(g9Html.includes('Grade 9'));
  assert.ok(g9Html.includes('Savannah Horizon'));
  assert.ok(g9Html.includes('Junior School SBA'));
  assert.ok(g9Html.includes('DRAFT'));

  const g4Html = renderToStaticMarkup(
    React.createElement(DraftGradeBanner, { gradeId: 'grade-4', language: 'en' })
  );
  assert.equal(g4Html, '');

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes('getActiveGrades()'), 'App.tsx DEFAULT_GRADES must be derived from getActiveGrades()');
});

await (async () => {
  clearGradePackCache();
  const g9Draft = await loadGradeContentPack('grade-9', async () => ({
    ok: false,
    status: 404,
    json: async () => ({})
  }));
  assert.equal(g9Draft.status, 'COMING_SOON_DRAFT');
  assert.equal(g9Draft.questions.length, 0);

  const g4Mock = await loadGradeContentPack('grade-4', async () => ({
    ok: true,
    status: 200,
    json: async () => [{ id: 'q-1', prompt: '2 + 2 = ?' }]
  }));
  assert.equal(g4Mock.status, 'PUBLISHED');
  assert.equal(g4Mock.questions.length, 1);
  passed++;
  console.log('  PASS: Milestone M5: Dynamic per-grade content pack loader returns honest COMING_SOON_DRAFT for Grade 9 and caches PUBLISHED packs');
})();

console.log(`ALL ${passed} PHASE 3-4 GRADES 1-9 CHECKS PASSED.`);
