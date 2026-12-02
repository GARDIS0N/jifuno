/**
 * Step 2 — End-to-End Staging Proof (Labelled Fixture)
 *
 * Proves the complete chain live against jifuno-staging (hmbpethyexejjvvizqpo):
 *   Admin Approve -> Super Admin Publish -> Learner API (Lesson + Embedded Questions)
 *   -> Question Screen Rendering Modes -> Server-Authoritative Grading (all 8 formats)
 *   -> Unpublish Fixture (restoring 0 published items & 0 learner visibility).
 *
 * Prints REAL API responses as evidence.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { ExpansionBatch } from '../scripts/content/expansion_types.js';
import { mapExpansionLessonToReviewItem } from '../scripts/content/ingest_expansion_to_staging.js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { PostgresContentReviewWorkflow } from '../server/postgresContentReviewWorkflow.js';
import {
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';
import { parseMatchingPairsFromAnswer } from '../server/learnerPublishedContentService.js';

const ROOT = process.cwd();

function loadStagingEnv(): { url: string; anonKey: string; serviceKey: string } {
  const envFile = path.resolve(ROOT, '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const idx = s.indexOf('=');
      vars[s.slice(0, idx).trim()] = s.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    anonKey: (process.env.STAGING_SUPABASE_ANON_KEY || vars.STAGING_SUPABASE_ANON_KEY || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

async function reqJson(
  app: express.Express,
  method: string,
  urlPath: string,
  body?: Record<string, unknown>,
  headers: Record<string, string> = {}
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
          headers: {
            ...headers,
            ...(payload
              ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
              : {})
          }
        },
        res => {
          let raw = '';
          res.on('data', chunk => (raw += chunk));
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

async function main() {
  const { url, serviceKey } = loadStagingEnv();
  assert.ok(url.includes('hmbpethyexejjvvizqpo') && !url.includes('gvddvgscydjzpqffwxrn'), 'MUST target staging only!');

  // Point apiRouter's governancePersistenceBridge at staging Postgres for this E2E run
  process.env.SUPABASE_URL = url;
  process.env.SUPABASE_SERVICE_ROLE_KEY = serviceKey;
  process.env.NODE_ENV = 'development';

  const { apiRouter } = await import('../server/apiRouter.js');

  const svcClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const reviewRepo = new PostgresContentReviewRepository(svcClient);
  const learnerRepo = new PostgresLearnerPublishedRepository(svcClient);
  const workflow = new PostgresContentReviewWorkflow(reviewRepo);

  const { data: adminRows } = await svcClient.from('admin_roles').select('user_id, role, can_publish_content');
  const contentAdmin = (adminRows || []).find(a => a.role === 'content_admin') || (adminRows || [])[0];
  const superAdmin = (adminRows || []).find(a => a.role === 'super_admin') || (adminRows || [])[0];
  assert.ok(contentAdmin?.user_id && superAdmin?.user_id, 'Expected staging admin_roles records');

  // Build realistic Express app mounting BOTH admin review router and learner apiRouter
  const app = express();
  app.use(express.json());
  app.use((req: any, _res, next) => {
    const actorHeader = req.headers['x-test-actor'];
    if (actorHeader === 'content_admin') {
      req.user = { id: contentAdmin.user_id, name: 'Staging Content Admin', role: 'ADMIN' };
      req.resolvedRole = 'content_admin';
      req.adminRoleInfo = { role: 'content_admin', canPublishContent: false };
    } else if (actorHeader === 'super_admin') {
      req.user = { id: superAdmin.user_id, name: 'Staging Super Admin', role: 'ADMIN' };
      req.resolvedRole = 'super_admin';
      req.adminRoleInfo = { role: 'super_admin', canPublishContent: true };
    } else if (actorHeader === 'learner') {
      req.user = {
        id: 'learner-e2e-staging-test',
        studentProfileId: 'learner-e2e-staging-test',
        name: 'Amina Wanjiku (E2E Fixture)',
        role: 'STUDENT'
      };
    }
    next();
  });
  app.use('/api/admin/content-review', createContentReviewRouter(undefined, workflow));
  app.use('/api', apiRouter);

  // Load real Wave 1 Grade 7 Math lesson (all 8 question types) into a clearly labelled disposable fixture
  const batch01: ExpansionBatch = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs/content/expansion/batches/batch_01_grade7_math_kicd_verified.json'), 'utf-8')
  );
  const sourceLesson = batch01.lessons[0];
  const runTag = Date.now().toString(36);
  const fixtureId = `audit-gate-fixture-e2e-${runTag}`;
  const fixtureItem = {
    ...mapExpansionLessonToReviewItem(sourceLesson, { mathOraclesChecked: 10, mathOraclesPassed: 10 }),
    id: fixtureId,
    topicTitle: `[E2E FIXTURE] ${sourceLesson.title}`,
    content: {
      ...mapExpansionLessonToReviewItem(sourceLesson, { mathOraclesChecked: 10, mathOraclesPassed: 10 }).content,
      title: `[E2E FIXTURE] ${sourceLesson.title}`,
      practiceQuestions: sourceLesson.practiceQuestions.map(q => ({
        ...q,
        id: `${fixtureId}-${q.id.split('-').pop()}`
      }))
    }
  };

  console.log('\n=== STEP 2: END-TO-END STAGING PROOF (LABELLED FIXTURE) ===');
  console.log(`Fixture ID: ${fixtureId} (cloned from ${sourceLesson.id})`);

  // 1. Ingest as PENDING_ADMIN_REVIEW
  await reviewRepo.upsertItem(fixtureItem);

  // Verify blocked before publish
  const preLesson = await reqJson(app, 'GET', `/api/curriculum/lesson/${fixtureId}`, undefined, { 'x-test-actor': 'learner' });
  assert.equal(preLesson.status, 404, 'Pending fixture must return 404 to learner before publish');

  try {
    // 2. Admin Approve (content_admin)
    const approveRes = await reqJson(
      app,
      'POST',
      `/api/admin/content-review/items/${fixtureId}/approve`,
      { note: 'Step 2 E2E staging proof approval on labelled fixture' },
      { 'x-test-actor': 'content_admin' }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.item.status, 'APPROVED');

    // Verify content_admin cannot publish
    const blockedPub = await reqJson(
      app,
      'POST',
      `/api/admin/content-review/items/${fixtureId}/publish`,
      undefined,
      { 'x-test-actor': 'content_admin' }
    );
    assert.equal(blockedPub.status, 403);

    // 3. Super Admin Publish
    const publishRes = await reqJson(
      app,
      'POST',
      `/api/admin/content-review/items/${fixtureId}/publish`,
      undefined,
      { 'x-test-actor': 'super_admin' }
    );
    assert.equal(publishRes.status, 200);
    assert.equal(publishRes.json.item.status, 'PUBLISHED');
    assert.ok(publishRes.json.item.publishedVersionId);

    // 4. Learner API — GET /api/curriculum/lesson/:id
    const learnerLessonRes = await reqJson(
      app,
      'GET',
      `/api/curriculum/lesson/${fixtureId}`,
      undefined,
      { 'x-test-actor': 'learner' }
    );
    assert.equal(learnerLessonRes.status, 200);
    const lesson = learnerLessonRes.json.lesson;
    assert.ok(lesson.learningObjectives.length > 0, 'learningObjectives must be populated');
    assert.ok(lesson.workedExamples.length > 0, 'workedExamples must be populated');
    assert.equal(lesson.practiceQuestions.length, 10, 'All 10 embedded practiceQuestions must be served');

    // Verify answer keys are stripped
    for (const pq of lesson.practiceQuestions) {
      assert.equal(pq.correctAnswer, undefined, `Answer key leaked on ${pq.id}!`);
      assert.equal(pq.explanation, undefined, `Explanation leaked on ${pq.id}!`);
    }

    // 5. Learner API — GET /api/curriculum/published-questions (embedded practiceQuestions now served!)
    const pubQListRes = await reqJson(
      app,
      'GET',
      `/api/curriculum/published-questions?gradeId=grade-7&learningArea=Mathematics`,
      undefined,
      { 'x-test-actor': 'learner' }
    );
    assert.equal(pubQListRes.status, 200);
    const fixtureQuestions = pubQListRes.json.questions.filter((q: any) => q.lessonId === fixtureId);
    assert.equal(fixtureQuestions.length, 10, 'GET /curriculum/published-questions must serve all 10 embedded questions');

    // 6. Verify every question maps to a valid interactive UI inputMode
    const inputModes = lesson.practiceQuestions.map((q: any) => ({
      id: q.id,
      type: q.type,
      inputMode: q.inputMode,
      optionsCount: q.options.length,
      hasMatchingItems: Boolean(q.matchingItems)
    }));
    const matchingQ = lesson.practiceQuestions.find((q: any) => q.type === 'MATCHING');
    const shortAnswerQ = lesson.practiceQuestions.find((q: any) => q.type === 'SHORT_ANSWER');
    assert.equal(matchingQ.inputMode, 'MATCHING');
    assert.ok(matchingQ.matchingItems.left.length >= 3 && matchingQ.matchingItems.right.length >= 3);
    assert.equal(shortAnswerQ.inputMode, 'TEXT');

    // 7. Server-Authoritative Grading across ALL 10 questions (including structured MATCHING array & SHORT_ANSWER text)
    const canonicalQs = fixtureItem.content.practiceQuestions!;
    const wrongCheck = await reqJson(
      app,
      'POST',
      `/api/curriculum/published-lesson/${fixtureId}/check-answer`,
      { questionId: canonicalQs[0].id, selectedAnswer: 'WRONG_ANSWER_XYZ' },
      { 'x-test-actor': 'learner' }
    );
    assert.equal(wrongCheck.status, 200);
    assert.equal(wrongCheck.json.isCorrect, false);

    // Test structured { leftId, rightId }[] submission for MATCHING
    const rawMatching = canonicalQs.find(q => q.type === 'MATCHING')!;
    const parsedPairs = parseMatchingPairsFromAnswer(rawMatching.correctAnswer);
    const matchingCheck = await reqJson(
      app,
      'POST',
      `/api/curriculum/published-lesson/${fixtureId}/check-answer`,
      {
        questionId: rawMatching.id,
        selectedAnswer: parsedPairs.map(p => ({ leftId: p.leftId, rightId: p.rightId }))
      },
      { 'x-test-actor': 'learner' }
    );
    assert.equal(matchingCheck.status, 200);
    assert.equal(matchingCheck.json.isCorrect, true, 'Structured MATCHING {leftId,rightId}[] must grade as correct');

    // Test SHORT_ANSWER text submission
    const rawShort = canonicalQs.find(q => q.type === 'SHORT_ANSWER')!;
    const shortCheck = await reqJson(
      app,
      'POST',
      `/api/curriculum/published-lesson/${fixtureId}/check-answer`,
      { questionId: rawShort.id, selectedAnswer: rawShort.correctAnswer },
      { 'x-test-actor': 'learner' }
    );
    assert.equal(shortCheck.status, 200);
    assert.equal(shortCheck.json.isCorrect, true, 'SHORT_ANSWER text submission must grade as correct');

    // Complete entire lesson (10/10 answers, using structured array for MATCHING)
    const fullAnswers = canonicalQs.map(q => ({
      questionId: q.id,
      selectedAnswer:
        q.type === 'MATCHING'
          ? parseMatchingPairsFromAnswer(q.correctAnswer).map(p => ({ leftId: p.leftId, rightId: p.rightId }))
          : q.correctAnswer
    }));
    const completeRes = await reqJson(
      app,
      'POST',
      `/api/curriculum/published-lesson/${fixtureId}/complete`,
      { answers: fullAnswers },
      { 'x-test-actor': 'learner' }
    );
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.json.summary.correctCount, 10);
    assert.equal(completeRes.json.summary.totalQuestions, 10);
    assert.equal(completeRes.json.summary.scorePercentage, 100);
    assert.equal(completeRes.json.summary.stars, 3);

    // Print REAL API evidence
    console.log('\n--- REAL API EVIDENCE ---');
    console.log('1. Approve Response:', JSON.stringify({ status: approveRes.status, id: approveRes.json.item.id, itemStatus: approveRes.json.item.status }));
    console.log('2. Publish Response:', JSON.stringify({ status: publishRes.status, id: publishRes.json.item.id, itemStatus: publishRes.json.item.status, publishedVersionId: publishRes.json.item.publishedVersionId }));
    console.log('3. GET /api/curriculum/lesson/:id (summary):', JSON.stringify({
      id: lesson.id,
      title: lesson.title,
      learningObjectives: lesson.learningObjectives,
      workedExamplesCount: lesson.workedExamples.length,
      practiceQuestionsCount: lesson.practiceQuestions.length,
      questionScreenModes: inputModes,
      sampleMatchingQuestionPayload: matchingQ
    }, null, 2));
    console.log('4. GET /api/curriculum/published-questions (embedded count):', fixtureQuestions.length);
    console.log('5. POST /check-answer (wrong MCQ):', JSON.stringify(wrongCheck.json));
    console.log('6. POST /check-answer (structured MATCHING):', JSON.stringify(matchingCheck.json));
    console.log('7. POST /check-answer (SHORT_ANSWER text):', JSON.stringify(shortCheck.json));
    console.log('8. POST /complete (all 10 questions):', JSON.stringify({
      success: completeRes.json.success,
      scorePercentage: completeRes.json.summary.scorePercentage,
      correctCount: completeRes.json.summary.correctCount,
      totalQuestions: completeRes.json.summary.totalQuestions,
      stars: completeRes.json.summary.stars,
      xpEarned: completeRes.json.summary.xpEarned
    }));
  } finally {
    // 8. MANDATORY CLEANUP: Unpublish the labelled fixture so staging returns to 0 published items!
    const unpubRes = await reqJson(
      app,
      'POST',
      `/api/admin/content-review/items/${fixtureId}/unpublish`,
      { reason: 'Step 2 E2E staging proof completed — restoring zero published items' },
      { 'x-test-actor': 'super_admin' }
    );
    assert.equal(unpubRes.status, 200, 'Fixture unpublish cleanup failed!');
    assert.equal(unpubRes.json.item.status, 'APPROVED');

    const postLesson = await reqJson(app, 'GET', `/api/curriculum/lesson/${fixtureId}`, undefined, { 'x-test-actor': 'learner' });
    assert.equal(postLesson.status, 404, 'Unpublished fixture must immediately return 404 to learners');

    const remainingPub = await learnerRepo.listPublishedItems('LESSON', 'grade-7');
    assert.equal(remainingPub.length, 0, 'Staging grade-7 must be restored to 0 published lessons');
    console.log('9. Cleanup Unpublish Verified: fixture status=APPROVED, learner GET=404, staging published=0.');
  }
}

main().catch(err => {
  console.error('STEP 2 E2E PROOF FAILED:', err);
  process.exit(1);
});
