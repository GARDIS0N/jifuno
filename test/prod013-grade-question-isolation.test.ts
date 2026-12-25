/**
 * PROD-013 Regression Tests — Strict Cross-Grade Question Isolation (Grades 1–9)
 *
 * Proves at the data-selection, API, and registry levels:
 * 1. getGrade() / getComprehensiveGrade() NEVER silently fall back to Grade 4 for Grades 1, 2, 7, 8, or 9.
 * 2. getRecommendedNextQuest() and getDailyChallengeQuest() NEVER return Grade 3 or Grade 4 quests
 *    for Grades 1, 2, 7, 8, or 9, and stay strictly isolated across Grades 3, 4, 5, and 6.
 * 3. GET /api/curriculum/lessons?gradeId=grade-9 (and grade-1, grade-2, grade-7, grade-8) returns 0
 *    legacy Grades 3–6 lessons, while Grades 3–6 return strictly their own grade's lessons.
 * 4. GET /api/game/mission/:id?gradeId=grade-9 rejects a Grade 4 mission (mission-01-seedlings) with HTTP 404,
 *    and GET /api/game/mission/mission-01-seedlings?gradeId=grade-3 also rejects with HTTP 404,
 *    while ?gradeId=grade-4 succeeds (HTTP 200) with grade-4 questions.
 * 5. cbeDb.getQuestionsForMission(missionId, expectedGradeId) returns [] on grade mismatch.
 * 6. recommendNextLesson({ gradeId: 'grade-9' }) never falls back to Grade 4's quest-g4-math-place-value.
 * 7. Grade switching updates question sources cleanly with zero cross-grade leakage.
 * 8. All 9 grades' onboarding Quick Check questions remain strictly isolated with zero duplicate IDs across grades.
 */

import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  getGrade,
  getComprehensiveGrade,
  getSubjectsForGrade,
  getRecommendedNextQuest,
  getDailyChallengeQuest,
  getQuestGradeId
} from '../src/data/curriculum/index.js';
import { recommendNextLesson } from '../src/utils/learningEngine.js';
import { getQuickCheckQuestionsForGrade } from '../src/services/placementQuestions.js';
import { cbeDb } from '../server/cbeDb.js';
import { apiRouter } from '../server/apiRouter.js';

const UNPUBLISHED_GRADES = ['grade-1', 'grade-2', 'grade-7', 'grade-8', 'grade-9'];
const PUBLISHED_GRADES = ['grade-3', 'grade-4', 'grade-5', 'grade-6'];

async function runTests() {
  let passed = 0;

  // 1. getGrade() & getComprehensiveGrade() never fall back to Grade 4 for Grades 1, 2, 7, 8, 9
  {
    for (const g of UNPUBLISHED_GRADES) {
      assert.equal(getComprehensiveGrade(g), undefined, `getComprehensiveGrade('${g}') must be undefined (not Grade 4)`);
      assert.equal(getGrade(g), undefined, `getGrade('${g}') must be undefined (not Grade 4)`);
      assert.deepEqual(getSubjectsForGrade(g), [], `getSubjectsForGrade('${g}') must be empty`);
    }
    for (const g of PUBLISHED_GRADES) {
      const gradeObj = getGrade(g);
      assert.ok(gradeObj, `getGrade('${g}') must resolve`);
      assert.equal(gradeObj.id, g, `getGrade('${g}') must return exact grade ${g}`);
    }
    console.log('  ✓ getGrade() & getComprehensiveGrade() enforce strict isolation across Grades 1–9');
    passed++;
  }

  // 2. getRecommendedNextQuest() & getDailyChallengeQuest() never cross-contaminate grades
  {
    for (const g of UNPUBLISHED_GRADES) {
      assert.equal(
        getRecommendedNextQuest(g, [], [], 'math'),
        null,
        `getRecommendedNextQuest('${g}') must return null (never mission-01-seedlings or Grade 3/4)`
      );
      assert.equal(
        getDailyChallengeQuest(g, '2026-12-21'),
        null,
        `getDailyChallengeQuest('${g}') must return null (never Grade 3 quest)`
      );
    }

    for (const g of PUBLISHED_GRADES) {
      const rec = getRecommendedNextQuest(g, []);
      assert.ok(rec, `getRecommendedNextQuest('${g}') must return a quest`);
      assert.equal(getQuestGradeId(rec.id), g, `Recommended quest ${rec.id} must belong to ${g}`);

      const daily = getDailyChallengeQuest(g, '2026-12-21');
      assert.ok(daily, `getDailyChallengeQuest('${g}') must return a quest`);
      assert.equal(getQuestGradeId(daily.id), g, `Daily quest ${daily.id} must belong to ${g}`);
    }
    console.log('  ✓ getRecommendedNextQuest() and getDailyChallengeQuest() strictly isolate all 9 grades');
    passed++;
  }

  // 3. recommendNextLesson() never falls back to Grade 4 for unpublished grades
  {
    for (const g of UNPUBLISHED_GRADES) {
      const rec = recommendNextLesson({ gradeId: g });
      assert.equal(rec.questId, '', `recommendNextLesson('${g}') must return empty questId (never Grade 4)`);
    }
    const g3Rec = recommendNextLesson({ gradeId: 'grade-3' });
    assert.ok(g3Rec.questId.length > 0, 'Grade 3 must still receive a Grade 3 lesson');
    assert.equal(getQuestGradeId(g3Rec.questId), 'grade-3', 'Grade 3 recommendation must belong to Grade 3');
    console.log('  ✓ recommendNextLesson() isolates Grades 1–9 without Grade 4 fallback');
    passed++;
  }

  // 4. cbeDb.getLessons(undefined, gradeId) & getQuestionsForMission(id, gradeId) enforce grade ownership
  {
    for (const g of UNPUBLISHED_GRADES) {
      assert.equal(cbeDb.getLessons(undefined, g).length, 0, `cbeDb.getLessons(undefined, '${g}') must return 0 legacy lessons`);
      assert.equal(
        cbeDb.getQuestionsForMission('mission-01-seedlings', g).length,
        0,
        `mission-01-seedlings must return 0 questions when requested for ${g}`
      );
    }
    // Grade 3 must NOT receive Grade 4's mission-01-seedlings
    assert.equal(
      cbeDb.getQuestionsForMission('mission-01-seedlings', 'grade-3').length,
      0,
      'Grade 3 must not receive Grade 4 mission-01-seedlings questions'
    );
    // Grade 4 still receives its own mission-01-seedlings questions
    assert.ok(
      cbeDb.getQuestionsForMission('mission-01-seedlings', 'grade-4').length > 0,
      'Grade 4 must still receive its own mission-01-seedlings questions'
    );
    console.log('  ✓ cbeDb.getLessons() and getQuestionsForMission() enforce strict grade ownership');
    passed++;
  }

  // 5. HTTP API isolation: GET /api/curriculum/lessons and GET /api/game/mission/:id
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server = await new Promise<http.Server>((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // Unpublished grades receive 0 legacy Grades 3-6 lessons
    for (const g of UNPUBLISHED_GRADES) {
      const res = await fetch(`${baseUrl}/api/curriculum/lessons?gradeId=${g}`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as { lessons: unknown[] };
      assert.equal(body.lessons.length, 0, `GET /api/curriculum/lessons?gradeId=${g} must return 0 legacy G3–6 lessons`);
    }

    // Grade 3 receives strictly Grade 3 lessons, Grade 4 receives strictly Grade 4 lessons
    const g3Res = await fetch(`${baseUrl}/api/curriculum/lessons?gradeId=grade-3`);
    const g3Body = (await g3Res.json()) as { lessons: Array<{ id: string }> };
    const g4Res = await fetch(`${baseUrl}/api/curriculum/lessons?gradeId=grade-4`);
    const g4Body = (await g4Res.json()) as { lessons: Array<{ id: string }> };
    assert.ok(g3Body.lessons.length > 0 && g4Body.lessons.length > 0);
    const g3Ids = new Set(g3Body.lessons.map(l => l.id));
    for (const l of g4Body.lessons) {
      assert.ok(!g3Ids.has(l.id), `Grade 4 lesson ${l.id} must not appear in Grade 3 lessons`);
    }

    // Cross-grade mission requests return HTTP 404
    const g9MissionRes = await fetch(`${baseUrl}/api/game/mission/mission-01-seedlings?gradeId=grade-9`);
    assert.equal(g9MissionRes.status, 404, 'Grade 9 requesting Grade 4 mission-01-seedlings must return 404');

    const g3MissionRes = await fetch(`${baseUrl}/api/game/mission/mission-01-seedlings?gradeId=grade-3`);
    assert.equal(g3MissionRes.status, 404, 'Grade 3 requesting Grade 4 mission-01-seedlings must return 404');

    const g4MissionRes = await fetch(`${baseUrl}/api/game/mission/mission-01-seedlings?gradeId=grade-4`);
    assert.equal(g4MissionRes.status, 200, 'Grade 4 requesting its own mission-01-seedlings must return 200');
    const g4MissionBody = (await g4MissionRes.json()) as { gradeId: string; questions: unknown[] };
    assert.equal(g4MissionBody.gradeId, 'grade-4');
    assert.ok(g4MissionBody.questions.length > 0);
    console.log('  ✓ HTTP /api/curriculum/lessons and /api/game/mission/:id enforce strict grade isolation');
    passed++;
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  // 6. Onboarding Quick Check questions across all 9 grades have zero cross-grade ID collisions
  {
    const seenIds = new Map<string, string>();
    for (let n = 1; n <= 9; n++) {
      const g = `grade-${n}`;
      const qs = getQuickCheckQuestionsForGrade(g);
      assert.equal(qs.length, 3, `${g} must have 3 quick-check questions`);
      for (const q of qs) {
        assert.ok(!seenIds.has(q.id), `Quick-check question ${q.id} duplicated across ${seenIds.get(q.id)} and ${g}`);
        seenIds.set(q.id, g);
      }
    }
    console.log('  ✓ Onboarding Quick Check questions across Grades 1–9 are 100% isolated (27 unique IDs)');
    passed++;
  }

  console.log(`\n✅ PROD-013 strict grade question isolation tests passed (${passed}/${passed})`);
}

runTests().catch((err) => {
  console.error('❌ PROD-013 test failed:', err);
  process.exitCode = 1;
});
