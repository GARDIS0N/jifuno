/**
 * PROD-005 Regression Tests — Grades 1–9 in /api/curriculum/grades and Sign Up
 *
 * Verifies:
 * 1. cbeDb.getGrades() returns all 9 Kenyan CBC/CBE grades (grade-1 through grade-9)
 *    with expected stage groupings while preserving existing Grade 3–6 descriptions.
 * 2. GET /api/curriculum/grades returns HTTP 200 with all 9 grades.
 * 3. POST /api/auth/register accepts Grades 1–9 and rejects invalid gradeId values.
 * 4. fallbackGrades in src/data/cbeFallback.ts exposes all 9 grades.
 * 5. LoginPage and AuthModal default cleanly to grade-4 while rendering all 9 grades.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { fallbackGrades } from '../src/data/cbeFallback.js';

const EXPECTED_GRADE_IDS = [
  'grade-1',
  'grade-2',
  'grade-3',
  'grade-4',
  'grade-5',
  'grade-6',
  'grade-7',
  'grade-8',
  'grade-9'
];

const EXPECTED_LEVEL_GROUPS: Record<string, string> = {
  'grade-1': 'LOWER_PRIMARY',
  'grade-2': 'LOWER_PRIMARY',
  'grade-3': 'LOWER_PRIMARY',
  'grade-4': 'UPPER_PRIMARY',
  'grade-5': 'UPPER_PRIMARY',
  'grade-6': 'UPPER_PRIMARY',
  'grade-7': 'JUNIOR_SCHOOL',
  'grade-8': 'JUNIOR_SCHOOL',
  'grade-9': 'JUNIOR_SCHOOL'
};

async function runTests() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-prod005-'));
  process.env.JIFUNO_DATA_DIR = tmpDir;
  const { cbeDb } = await import('../server/cbeDb.js');
  const { apiRouter } = await import('../server/apiRouter.js');

  let passed = 0;
  try {

  // 1. cbeDb.getGrades() returns Grades 1-9 in canonical order and preserves G3-6 metadata
  {
    const grades = cbeDb.getGrades();
    const ids = grades.map(g => g.id);
    assert.deepEqual(ids.slice(0, 9), EXPECTED_GRADE_IDS, 'cbeDb.getGrades() must return grade-1 through grade-9 in order');

    for (const expectedId of EXPECTED_GRADE_IDS) {
      const grade = grades.find(g => g.id === expectedId);
      assert.ok(grade, `Expected ${expectedId} in cbeDb.getGrades()`);
      const num = expectedId.replace('grade-', '');
      assert.equal(grade.code, `G${num}`);
      assert.equal(grade.name, `Grade ${num}`);
      assert.equal(grade.levelGroup, EXPECTED_LEVEL_GROUPS[expectedId]);
      assert.ok(grade.description.length > 10, `${expectedId} must have a non-empty description`);
    }

    // Existing Grade 3-6 behavior & descriptions preserved
    const g4 = grades.find(g => g.id === 'grade-4')!;
    assert.match(g4.description, /Upper primary transition/i);
    console.log('  ✓ cbeDb.getGrades() returns Grades 1–9 with stage groupings and preserved G3–6 metadata');
    passed++;
  }

  // 2. fallbackGrades covers all 9 grades
  {
    assert.deepEqual(
      fallbackGrades.map(g => g.id),
      EXPECTED_GRADE_IDS,
      'fallbackGrades must include grade-1 through grade-9'
    );
    for (const g of fallbackGrades) {
      assert.equal(g.levelGroup, EXPECTED_LEVEL_GROUPS[g.id]);
    }
    console.log('  ✓ fallbackGrades covers Grades 1–9 with matching levelGroup values');
    passed++;
  }

  // 3. LoginPage and AuthModal default to grade-4 without hardcoding Grades 3-6
  {
    const loginSrc = fs.readFileSync(path.resolve('src/components/auth/LoginPage.tsx'), 'utf8');
    const modalSrc = fs.readFileSync(path.resolve('src/components/auth/AuthModal.tsx'), 'utf8');
    assert.match(loginSrc, /grades\.find\(g => g\.id === 'grade-4'\)/, 'LoginPage should default to grade-4 safely');
    assert.match(modalSrc, /grades\.find\(g => g\.id === 'grade-4'\)/, 'AuthModal should default to grade-4 safely');
    assert.match(loginSrc, /\{grades\.map\(g =>/, 'LoginPage should render all grades from props');
    assert.match(modalSrc, /\{grades\.map\(g =>/, 'AuthModal should render all grades from props');
    console.log('  ✓ LoginPage and AuthModal render dynamic grades and default cleanly to grade-4');
    passed++;
  }

  // 4. HTTP tests against apiRouter: GET /api/curriculum/grades & POST /api/auth/register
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

    // GET /api/curriculum/grades
    const gradesRes = await fetch(`${baseUrl}/api/curriculum/grades`);
    assert.equal(gradesRes.status, 200);
    const gradesBody = (await gradesRes.json()) as { grades: Array<{ id: string; name: string; levelGroup: string }> };
    assert.deepEqual(
      gradesBody.grades.slice(0, 9).map(g => g.id),
      EXPECTED_GRADE_IDS,
      'GET /api/curriculum/grades must return all 9 grades'
    );
    console.log('  ✓ GET /api/curriculum/grades returns HTTP 200 with Grades 1–9');
    passed++;

    // POST /api/auth/register accepts newly exposed grades (1, 2, 7, 8, 9) and preserves G3-6
    for (const testGradeId of ['grade-1', 'grade-2', 'grade-4', 'grade-7', 'grade-8', 'grade-9']) {
      const uniqueEmail = `prod005-${testGradeId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Test Learner ${testGradeId}`,
          email: uniqueEmail,
          role: 'STUDENT',
          gradeId: testGradeId,
          county: 'Nairobi',
          consentAgreedAt: new Date().toISOString()
        })
      });
      assert.equal(regRes.status, 200, `POST /api/auth/register should accept ${testGradeId}`);
      const regBody = (await regRes.json()) as { success: boolean; user?: { studentProfileId?: string } };
      assert.equal(regBody.success, true);
      assert.ok(regBody.user?.studentProfileId, `Expected studentProfileId for ${testGradeId}`);
      const storedProfile = cbeDb.getStudentProfile(regBody.user.studentProfileId);
      assert.equal(storedProfile?.gradeId, testGradeId);
    }
    console.log('  ✓ POST /api/auth/register accepts Grades 1, 2, 4, 7, 8, and 9');
    passed++;

    // POST /api/auth/register rejects invalid gradeId
    const badRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bad Grade Learner',
        email: `prod005-bad-${Date.now()}@example.test`,
        role: 'STUDENT',
        gradeId: 'grade-0',
        consentAgreedAt: new Date().toISOString()
      })
    });
    assert.equal(badRes.status, 400, 'POST /api/auth/register must reject invalid gradeId');
    console.log('  ✓ POST /api/auth/register rejects invalid gradeId with HTTP 400');
    passed++;
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\n✅ PROD-005 regression tests passed (${passed}/${passed})`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runTests().catch((err) => {
  console.error('❌ PROD-005 regression test failed:', err);
  process.exitCode = 1;
});
