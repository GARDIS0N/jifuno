import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseSubStrandMetadata } from '../server/apiRouter.js';
import { persistPublishedReviewQuestionToSupabase } from '../server/contentReviewRouter.js';
import type { ContentReviewItem } from '../src/types/contentReview.js';

let passed = 0;

function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`  PASS  ${name}`);
    });
}

async function run() {
  console.log('Running P0 Learner Dashboard & Admin Publish Visibility regression tests...');

  await test('parseSubStrandMetadata resolves Grades 3-6 sub_strand_id format (substrand-g3-cr-u1 -> Creative Arts & Sports)', () => {
    const g3Creative = parseSubStrandMetadata('substrand-g3-cr-u1');
    assert.equal(g3Creative.subjectKey, 'creative');
    assert.equal(g3Creative.subjectMeta.name, 'Creative Arts & Sports');
    assert.equal(g3Creative.title, 'Unit 1');

    const g4Agri = parseSubStrandMetadata('substrand-g4-agri-u1');
    assert.equal(g4Agri.subjectKey, 'agri');
    assert.equal(g4Agri.subjectMeta.name, 'Agriculture & Nutrition');
    assert.equal(g4Agri.title, 'Unit 1');

    const g4Sci = parseSubStrandMetadata('substrand-g4-sci-u1');
    assert.equal(g4Sci.subjectKey, 'sci');
    assert.equal(g4Sci.subjectMeta.name, 'Science & Technology');

    const g5Social = parseSubStrandMetadata('substrand-g5-ss-u1');
    assert.equal(g5Social.subjectKey, 'social');
    assert.equal(g5Social.subjectMeta.name, 'Social Studies');

    const g3Math = parseSubStrandMetadata('substrand-g3-math-u3');
    assert.equal(g3Math.subjectKey, 'math');
    assert.equal(g3Math.subjectMeta.name, 'Mathematics');
    assert.equal(g3Math.title, 'Unit 3');
  });

  await test('parseSubStrandMetadata preserves Grades 1, 2, 7, 8, 9 sub_strand_id format', () => {
    const g1Creative = parseSubStrandMetadata('substrand-creative-g1-visual-arts-01');
    assert.equal(g1Creative.subjectKey, 'creative');
    assert.equal(g1Creative.subjectMeta.name, 'Creative Arts & Sports');
    assert.equal(g1Creative.title, 'Visual Arts');

    const g7Agri = parseSubStrandMetadata('substrand-agri-g7-soil-water-01');
    assert.equal(g7Agri.subjectKey, 'agri');
    assert.equal(g7Agri.subjectMeta.name, 'Agriculture & Nutrition');
    assert.equal(g7Agri.title, 'Soil Water');

    const g9Agri = parseSubStrandMetadata('substrand-agri-g9-agribusiness-01');
    assert.equal(g9Agri.subjectKey, 'agri');
    assert.equal(g9Agri.title, 'Agribusiness');
  });

  await test('persistPublishedReviewQuestionToSupabase uses Stage B guard-compliant 2-step flow (REVIEW+VERIFIED upsert -> PUBLISHED+VERIFIED update)', async () => {
    const calls: Array<{ op: string; payload: any; id?: string }> = [];
    const mockClient = {
      from(table: string) {
        assert.equal(table, 'questions');
        return {
          async upsert(payload: any) {
            calls.push({ op: 'upsert', payload });
            return { error: null };
          },
          update(payload: any) {
            return {
              async eq(col: string, val: string) {
                assert.equal(col, 'id');
                calls.push({ op: 'update', payload, id: val });
                return { error: null };
              }
            };
          }
        };
      }
    };

    const item = {
      id: 'q-review-g3-test-01',
      itemType: 'QUESTION',
      gradeId: 'grade-3',
      learningArea: 'Creative Arts & Sports',
      strand: 'Creating and Executing',
      subStrand: 'Drawing and Painting',
      topicId: 'substrand-g3-cr-u1',
      topicTitle: 'Drawing and Painting',
      difficulty: 'EASY',
      status: 'PUBLISHED',
      scopeStatus: 'CROSS_REFERENCED_SCOPE',
      currentVersion: 1,
      publishedVersion: 1,
      publishedVersionId: 'v1',
      content: {
        prompt: 'Which three colours are primary colours?',
        options: { A: 'Red, yellow, blue', B: 'Green, purple, orange' },
        correct_option: 'A',
        explanation: 'Primary colours cannot be mixed from other colours.'
      },
      qualityChecks: { checks_passed: true, warnings: [], errors: [] },
      provenance: { source_ids: ['SRC-G3-CRE'], reviewer: 'admin@jifuno.com' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as unknown as ContentReviewItem;

    const res = await persistPublishedReviewQuestionToSupabase(item, mockClient);
    assert.equal(res.ok, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].op, 'upsert');
    assert.equal(calls[0].payload.content_status, 'REVIEW');
    assert.equal(calls[0].payload.verification_status, 'VERIFIED');
    assert.equal(calls[0].payload.grade_id, 'grade-3');
    assert.equal(calls[0].payload.sub_strand_id, 'substrand-g3-cr-u1');
    assert.equal(calls[0].payload.type, 'MULTIPLE_CHOICE');
    assert.equal(calls[0].payload.correct_option_id, 'a');

    assert.equal(calls[1].op, 'update');
    assert.equal(calls[1].id, 'q-review-g3-test-01');
    assert.equal(calls[1].payload.content_status, 'PUBLISHED');
    assert.equal(calls[1].payload.verification_status, 'VERIFIED');
  });

  await test('persistPublishedReviewQuestionToSupabase surfaces DB guard errors instead of faking success', async () => {
    const failingClient = {
      from() {
        return {
          async upsert() {
            return { error: null };
          },
          update() {
            return {
              async eq() {
                return { error: { message: 'Publication blocked: question must have verification_status = VERIFIED' } };
              }
            };
          }
        };
      }
    };

    const item = {
      id: 'q-review-fail-01',
      itemType: 'QUESTION',
      gradeId: 'grade-7',
      topicId: 'substrand-agri-g7-soil-water-01',
      content: { prompt: 'Test?', options: { A: 'Yes' }, correct_option: 'A' },
      provenance: {}
    } as unknown as ContentReviewItem;

    const res = await persistPublishedReviewQuestionToSupabase(item, failingClient);
    assert.equal(res.ok, false);
    assert.match(res.error || '', /Publication blocked/);
  });

  await test('adminService.ts uses actual public.questions columns and never swallows publication guard errors', () => {
    const src = fs.readFileSync(path.resolve('src/services/adminService.ts'), 'utf8');
    // Must not use non-existent legacy column names in saveQuestion upsert
    assert.doesNotMatch(src, /question_type:\s*savedQuestion\.type/);
    assert.doesNotMatch(src, /correct_answer:\s*savedQuestion\.correctOptionId/);
    assert.doesNotMatch(src, /socratic_hint:\s*savedQuestion\.socraticHint/);
    // Must surface Publication blocked / verification_status errors
    assert.match(src, /msg\.includes\('Publication blocked'\)/);
    assert.match(src, /const \{ error: dbError \} = await supabase\.from\('questions'\)\.upsert\(dbPayload/);
  });

  await test('LearningPathView fetches /api/curriculum/grade-missions for ALL Grades 1-9 (including Grades 3-6)', () => {
    const src = fs.readFileSync(path.resolve('src/components/path/LearningPathView.tsx'), 'utf8');
    assert.doesNotMatch(src, /useEffect\(\(\)\s*=>\s*\{\s*if\s*\(grade\)\s*return;/);
    assert.match(src, /data-testid="verified-db-missions-section"/);
    assert.match(src, /onVerifiedMissionsLoaded\?\.\(missions\.length\)/);
  });

  await test('LearningPathView evaluates !grade DB quests view BEFORE filteredSubjects.length === 0 skeleton guard (prevents G1/2/7/8/9 infinite skeleton)', () => {
    const src = fs.readFileSync(path.resolve('src/components/path/LearningPathView.tsx'), 'utf8');
    assert.doesNotMatch(src, /if\s*\(\s*isLoading\s*\|\|\s*!grade/);
    const dbViewIdx = src.indexOf('if (!grade) {');
    const filteredEmptyIdx = src.indexOf('if (filteredSubjects.length === 0)');
    assert.ok(dbViewIdx > 0, 'Expected `if (!grade) {` branch in LearningPathView.tsx');
    assert.ok(filteredEmptyIdx > 0, 'Expected `if (filteredSubjects.length === 0)` guard in LearningPathView.tsx');
    assert.ok(
      dbViewIdx < filteredEmptyIdx,
      'The `!grade` verified DB quests view must run BEFORE `filteredSubjects.length === 0` so Grades 1, 2, 7, 8, and 9 never stick on PathMapSkeleton'
    );
  });

  await test('DraftGradeBanner hides DRAFT notice when hasLivePublishedMissions is true', () => {
    const src = fs.readFileSync(path.resolve('src/components/student/DraftGradeBanner.tsx'), 'utf8');
    assert.match(src, /hasLivePublishedMissions\?: boolean/);
    assert.match(src, /\|\| hasLivePublishedMissions/);
  });

  console.log(`\nAll ${passed} P0 Learner Dashboard & Publish Visibility tests PASSED.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
