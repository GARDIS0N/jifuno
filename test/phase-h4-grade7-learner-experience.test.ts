/**
 * Phase H.4 — Complete Grade 7 Mathematics Learner Experience & Security Tests
 *
 * Exercises the complete Grade 7 learner journey using isolated fixtures (loaded from the
 * actual 18 audited Grade 7 Mathematics pilot lessons) without altering the 18 live pending
 * lessons in staging `hmbpethyexejjvvizqpo`.
 */

import assert from 'node:assert/strict';
import express, { Express } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { apiRouter } from '../server/apiRouter.js';
import { contentReviewService } from '../server/contentReviewService.js';
import { publishedLessonProgressService } from '../server/publishedLessonProgressService.js';
import {
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';
import { ContentReviewActor, ContentReviewItem } from '../src/types/contentReview.js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';
const EXPECTED_STAGING_REF = 'hmbpethyexejjvvizqpo';

const TEST_REVIEWER: ContentReviewActor = {
  adminId: '4e28bcd6-a183-4d0c-9493-fd18c0c7b217',
  adminName: 'hello@jifuno.com',
  role: 'content_admin',
  canPublishContent: false
};

const TEST_PUBLISHER: ContentReviewActor = {
  adminId: '4d4a49cd-9782-4a2b-b733-f13b6d3a572f',
  adminName: 'gardisonkirui11@gmail.com',
  role: 'super_admin',
  canPublishContent: true
};

function loadRealPilotLessonDraft(index = 0): ContentReviewItem {
  const draftsPath = path.resolve(process.cwd(), 'docs/content/pilots/grade-7-math-all-substrands-drafts.json');
  const bundle = JSON.parse(fs.readFileSync(draftsPath, 'utf-8'));
  const d = bundle.drafts[index];
  const now = new Date().toISOString();
  return {
    id: `h4-fixture-${d.id}`,
    itemType: 'LESSON',
    gradeId: d.gradeId,
    learningArea: d.learningArea,
    strand: d.strand,
    subStrand: d.subStrand,
    topicId: d.topicId,
    topicTitle: d.topicTitle,
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: [],
    difficulty: d.difficulty || 'CORE',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: d.lesson,
    qualityChecks: {
      checks_passed: true,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0.02,
      similarity_sources_compared: d.provenance.source_ids,
      similarity_note: 'Phase H.1.4 audited',
      kenyan_context_ok: true,
      scope_status: 'CROSS_REFERENCED_SCOPE',
      failure_reasons: []
    },
    provenance: {
      source_ids: d.provenance.source_ids,
      scope_use_only: true,
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: now,
      model: d.provenance.model,
      reviewer: null,
      status: 'DRAFT'
    },
    createdAt: now,
    updatedAt: now
  };
}

function buildLearnerApp(identity: { userId: string; studentProfileId: string; role: 'STUDENT' | 'ADMIN' } | null): Express {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (identity) {
      req.user = {
        id: identity.userId,
        name: `Learner ${identity.userId}`,
        email: `${identity.userId}@jifuno.test`,
        role: identity.role,
        studentProfileId: identity.role === 'STUDENT' ? identity.studentProfileId : undefined,
        createdAt: new Date().toISOString()
      };
    }
    next();
  });
  app.use('/api', apiRouter);
  return app;
}

async function reqJson(
  app: Express,
  method: string,
  urlPath: string,
  body?: Record<string, unknown>
): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      const payload = body ? JSON.stringify(body) : undefined;
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: addr.port,
          path: urlPath,
          method,
          headers: payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}
        },
        res => {
          let raw = '';
          res.on('data', c => (raw += c));
          res.on('end', () => {
            server.close();
            try {
              resolve({ status: res.statusCode || 500, json: raw ? JSON.parse(raw) : {} });
            } catch {
              resolve({ status: res.statusCode || 500, json: { raw } });
            }
          });
        }
      );
      req.on('error', err => {
        server.close();
        reject(err);
      });
      if (payload) req.write(payload);
      req.end();
    });
  });
}

function loadStagingEnv(): { url: string; anonKey: string; serviceKey: string } {
  const envFile = path.resolve(process.cwd(), '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#') || !t.includes('=')) continue;
      const idx = t.indexOf('=');
      vars[t.slice(0, idx).trim()] = t.slice(idx + 1).trim();
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    anonKey: (process.env.STAGING_SUPABASE_ANON_KEY || vars.STAGING_SUPABASE_ANON_KEY || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
  }
}

async function main() {
  // Ensure tests run against isolated in-memory mode for fixture tests & strict auth (demo disabled)
  process.env.NODE_ENV = 'test';
  process.env.DEMO_AUTH_ENABLED = 'false';
  publishedLessonProgressService.clearForTests();

  console.log('\n=== Phase H.4: Grade 7 Mathematics Learner Experience & Security Tests ===');

  const pendingFixture = loadRealPilotLessonDraft(0);
  const rejectedFixture = loadRealPilotLessonDraft(1);
  const publishedFixture = loadRealPilotLessonDraft(2);

  contentReviewService.registerIngestedItem(pendingFixture, TEST_PUBLISHER, true);
  contentReviewService.registerIngestedItem(rejectedFixture, TEST_PUBLISHER, true);
  assert.equal(
    contentReviewService.rejectItem(rejectedFixture.id, TEST_REVIEWER, 'Fixture rejection for learner isolation test.').ok,
    true
  );
  contentReviewService.registerIngestedItem(publishedFixture, TEST_PUBLISHER, true);
  assert.equal(contentReviewService.approveItem(publishedFixture.id, TEST_REVIEWER, 'Fixture approval').ok, true);
  assert.equal(contentReviewService.publishItem(publishedFixture.id, TEST_PUBLISHER).ok, true);

  const learnerAApp = buildLearnerApp({ userId: 'usr-learner-a', studentProfileId: 'student-learner-a', role: 'STUDENT' });
  const learnerBApp = buildLearnerApp({ userId: 'usr-learner-b', studentProfileId: 'student-learner-b', role: 'STUDENT' });
  const anonApp = buildLearnerApp(null);

  await runTest('1. Grade 7 Mathematics catalogue delivers ONLY PUBLISHED lessons with answer keys stripped', async () => {
    const res = await reqJson(learnerAApp, 'GET', '/api/curriculum/lessons?gradeId=grade-7&learningArea=Mathematics');
    assert.equal(res.status, 200);
    const ids = (res.json.lessons || []).map((l: any) => l.id);
    assert.ok(ids.includes(publishedFixture.id), 'Published Grade 7 lesson missing');
    assert.ok(!ids.includes(pendingFixture.id), 'Pending Grade 7 lesson leaked to learner!');
    assert.ok(!ids.includes(rejectedFixture.id), 'Rejected Grade 7 lesson leaked to learner!');

    const lesson = res.json.lessons.find((l: any) => l.id === publishedFixture.id);
    assert.ok(lesson.learningObjectives.length > 0);
    assert.ok(lesson.explanation.length > 20);
    assert.ok(lesson.workedExamples.length > 0);
    assert.equal(lesson.practiceQuestions.length, 3);
    for (const pq of lesson.practiceQuestions) {
      assert.ok(pq.id && pq.prompt && pq.options.length === 4 && pq.difficulty);
      assert.equal(pq.correctAnswer, undefined, 'SECURITY VIOLATION: correctAnswer leaked in learner DTO!');
      assert.equal(pq.explanation, undefined, 'SECURITY VIOLATION: explanation leaked in learner DTO!');
    }
  });

  await runTest('2. Pending and rejected lessons return 404 on direct lesson, check-answer, and complete endpoints', async () => {
    for (const blockedId of [pendingFixture.id, rejectedFixture.id]) {
      assert.equal((await reqJson(learnerAApp, 'GET', `/api/curriculum/lesson/${blockedId}`)).status, 404);
      assert.equal(
        (await reqJson(learnerAApp, 'POST', `/api/curriculum/published-lesson/${blockedId}/check-answer`, {
          questionId: 'any-q',
          selectedAnswer: 'anything'
        })).status,
        404
      );
      assert.equal(
        (await reqJson(learnerAApp, 'POST', `/api/curriculum/published-lesson/${blockedId}/complete`, {
          answers: []
        })).status,
        404
      );
    }
  });

  await runTest('3. Server-authoritative answer validation resists client tampering and returns feedback + explanation', async () => {
    const q1 = publishedFixture.content.practiceQuestions![0];
    const wrongOption = q1.options.find(o => o !== q1.correctAnswer)!;

    // Tampered client payload attempting to force isCorrect=true
    const tampered = await reqJson(
      learnerAApp,
      'POST',
      `/api/curriculum/published-lesson/${publishedFixture.id}/check-answer`,
      {
        questionId: q1.id,
        selectedAnswer: wrongOption,
        correctAnswer: wrongOption,
        isCorrect: true,
        questionData: { correctAnswer: wrongOption }
      }
    );
    assert.equal(tampered.status, 200);
    assert.equal(tampered.json.isCorrect, false);
    assert.equal(tampered.json.correctAnswer, q1.correctAnswer);
    assert.ok(tampered.json.explanation.length > 5);

    // Genuine correct answer
    const correct = await reqJson(
      learnerAApp,
      'POST',
      `/api/curriculum/published-lesson/${publishedFixture.id}/check-answer`,
      {
        questionId: q1.id,
        selectedAnswer: q1.correctAnswer
      }
    );
    assert.equal(correct.status, 200);
    assert.equal(correct.json.isCorrect, true);
  });

  await runTest('4. Lesson completion re-grades server-side, persists learner progress, and isolates Learner A vs Learner B', async () => {
    const questions = publishedFixture.content.practiceQuestions!;
    const answers = [
      { questionId: questions[0].id, selectedAnswer: questions[0].correctAnswer },
      { questionId: questions[1].id, selectedAnswer: questions[1].correctAnswer },
      { questionId: questions[2].id, selectedAnswer: questions[2].options.find(o => o !== questions[2].correctAnswer)! }
    ];

    // Learner A completes with 2/3 correct (attempting to spoof scorePercentage=100 is ignored)
    const completeRes = await reqJson(
      learnerAApp,
      'POST',
      `/api/curriculum/published-lesson/${publishedFixture.id}/complete`,
      { answers, scorePercentage: 100, stars: 3, xpEarned: 9999 }
    );
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.json.summary.correctCount, 2);
    assert.equal(completeRes.json.summary.totalQuestions, 3);
    assert.equal(completeRes.json.summary.scorePercentage, 67);
    assert.equal(completeRes.json.summary.stars, 2);
    assert.equal(completeRes.json.summary.xpEarned, 30);
    assert.equal(completeRes.json.progress.learnerId, 'student-learner-a');
    assert.equal(completeRes.json.progress.completed, true);

    // Learner A sees their own progress
    const progA = await reqJson(learnerAApp, 'GET', '/api/curriculum/published-progress?gradeId=grade-7');
    assert.equal(progA.status, 200);
    assert.equal(progA.json.progress.length, 1);
    assert.equal(progA.json.progress[0].lessonId, publishedFixture.id);

    // Learner B sees ZERO of Learner A's progress
    const progB = await reqJson(learnerBApp, 'GET', '/api/curriculum/published-progress?gradeId=grade-7');
    assert.equal(progB.status, 200);
    assert.equal(progB.json.progress.length, 0);

    // Learner B CANNOT read Learner A's progress (403)
    const crossRead = await reqJson(
      learnerBApp,
      'GET',
      '/api/curriculum/published-progress?gradeId=grade-7&learnerId=student-learner-a'
    );
    assert.equal(crossRead.status, 403);

    // Learner B CANNOT write completion for Learner A (403)
    const crossWrite = await reqJson(
      learnerBApp,
      'POST',
      `/api/curriculum/published-lesson/${publishedFixture.id}/complete`,
      { learnerId: 'student-learner-a', answers }
    );
    assert.equal(crossWrite.status, 403);

    // Unauthenticated user CANNOT access progress or complete endpoint (401)
    assert.equal((await reqJson(anonApp, 'GET', '/api/curriculum/published-progress?gradeId=grade-7')).status, 401);
    assert.equal(
      (await reqJson(anonApp, 'POST', `/api/curriculum/published-lesson/${publishedFixture.id}/complete`, { answers })).status,
      401
    );
  });

  await runTest('5. Frontend StudentDashboard mounts Grade7MathHub with full learn/practice/complete/empty/error states', () => {
    const dashSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/student/StudentDashboard.tsx'), 'utf-8');
    const hubSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/student/Grade7MathHub.tsx'), 'utf-8');
    assert.ok(dashSrc.includes('Grade7MathHub'), 'StudentDashboard must mount Grade7MathHub');
    assert.ok(dashSrc.includes("student.gradeId === 'grade-7'"), 'StudentDashboard must render Grade7MathHub for grade-7');
    assert.ok(hubSrc.includes('getPublishedLessons'));
    assert.ok(hubSrc.includes('checkPublishedLessonAnswer'));
    assert.ok(hubSrc.includes('completePublishedLesson'));
    assert.ok(hubSrc.includes('getPublishedLessonProgress'));
    assert.ok(hubSrc.includes('grade7-math-empty'));
    assert.ok(hubSrc.includes('grade7-lesson-player'));
    assert.ok(hubSrc.includes('grade7-lesson-complete'));
  });

  const stagingEnv = loadStagingEnv();
  if (stagingEnv.url && stagingEnv.anonKey && stagingEnv.serviceKey) {
    await runTest('6. LIVE STAGING (read-only): 18 pilot lessons remain PENDING_ADMIN_REVIEW with 0 learner/anon visibility', async () => {
      assert.ok(
        stagingEnv.url.includes(EXPECTED_STAGING_REF) && !stagingEnv.url.includes(FORBIDDEN_PROD_REF),
        'SAFETY ABORT: Staging URL mismatch!'
      );
      const serviceClient = createClient(stagingEnv.url, stagingEnv.serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      const reviewRepo = new PostgresContentReviewRepository(serviceClient);
      const learnerRepo = new PostgresLearnerPublishedRepository(serviceClient);

      const all = await reviewRepo.listItems();
      const pilots = all.filter(i => i.id.startsWith('pilot-g7-math-'));
      assert.equal(pilots.length, 18);
      assert.equal(pilots.filter(i => i.status === 'PENDING_ADMIN_REVIEW').length, 18);
      assert.equal(all.filter(i => i.status === 'PUBLISHED').length, 0);

      const published = await learnerRepo.listPublishedItems('LESSON', 'grade-7');
      assert.equal(published.length, 0);

      const anonRes = await fetch(`${stagingEnv.url}/rest/v1/content_review_items?select=id,status`, {
        headers: { apikey: stagingEnv.anonKey, Authorization: `Bearer ${stagingEnv.anonKey}` }
      });
      assert.equal(anonRes.status, 200);
      assert.equal((await anonRes.json()).length, 0);
    });
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
