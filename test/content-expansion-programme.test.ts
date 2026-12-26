import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  CONTENT_EXPANSION_TARGETS,
  ComprehensiveLessonDraft,
  computeContentExpansionCoverage,
  getAuditedExpansionCoverage,
  getLiveContentExpansionCoverage,
  validateComprehensiveLesson
} from '../server/contentExpansionService.js';

function makeValidLesson(overrides: Partial<ComprehensiveLessonDraft> = {}): ComprehensiveLessonDraft {
  return {
    id: 'lesson-test-g4-agri-01',
    grade_id: 'grade-4',
    learning_area: 'Agriculture & Nutrition',
    language: 'en',
    sub_strand_id: 'substrand-g4-agri-u1',
    title: 'Making Rich Organic Compost for Healthy Soil',
    strand: 'Conserving Agricultural Environment',
    sub_strand: 'Soil Conservation & Organic Compost',
    specific_learning_outcomes: [
      'Identify organic kitchen and farm materials suitable for making compost manure'
    ],
    introduction:
      'Kenyan farmers depend on fertile soil to grow maize, beans and vegetables every season.',
    prerequisite_knowledge:
      'Learners can separate organic kitchen waste from plastics and metals.',
    main_explanation:
      'Organic compost is natural plant food made when biodegradable materials break down with the help of soil microbes, air and moisture. Mixing green nitrogen-rich vegetable peelings with brown carbon-rich dry leaves and turning the heap regularly produces crumbly nutrient-rich manure.',
    key_concepts: [
      { term: 'Biodegradable Waste', definition: 'Plant or food waste that decomposes naturally.' },
      { term: 'Compost Manure', definition: 'Nutrient-rich organic fertiliser made from decomposed waste.' }
    ],
    examples: [
      { title: 'Layering a School Compost Heap', steps: ['Add twigs', 'Add green waste', 'Cover with dry leaves'] },
      { title: 'Checking Moisture', steps: ['Insert stick', 'Check warmth', 'Turn heap every 2 weeks'] }
    ],
    guided_learning_activities: ['Sort 8 household items into compostable vs non-compostable groups.'],
    practical_application: 'Spread finished compost around school kitchen garden sukuma wiki beds.',
    interactive_exercises: ['Order the 5 compost preparation steps from base twigs to turning.'],
    summary: 'Combining green and brown organic materials with moisture and air creates fertile Kenyan compost.',
    extra: {
      remediation: 'Review the 4 ingredients (Green + Brown + Water + Air) with picture cards.',
      extension_challenge: 'Track compost heap temperature over 14 days and explain why warmth rises.'
    },
    source_reference: 'KICD CBC Grade 4 Agriculture & Nutrition Design (Provisional Draft)',
    content_status: 'DRAFT',
    verification_status: 'UNVERIFIED',
    ...overrides
  };
}

test('10-point lesson quality validator passes a rich Kenyan CBC DRAFT lesson', () => {
  const res = validateComprehensiveLesson(makeValidLesson(), ['Some Other Lesson']);
  assert.equal(res.passed, true);
  assert.equal(res.qualityScore, 100);
  assert.equal(res.criticalFailures.length, 0);
});

test('10-point lesson quality validator rejects shallow 1-sentence lessons', () => {
  const res = validateComprehensiveLesson(
    makeValidLesson({ grade_id: 'grade-9', main_explanation: 'Too short.' })
  );
  assert.equal(res.passed, false);
  assert.ok(res.criticalFailures.some(f => f.includes('Explanation Depth')));
});

test('10-point lesson quality validator strictly blocks auto-publishing (governance gate)', () => {
  const resPublished = validateComprehensiveLesson(
    makeValidLesson({ content_status: 'PUBLISHED', verification_status: 'UNVERIFIED' })
  );
  assert.equal(resPublished.passed, false);
  assert.ok(resPublished.criticalFailures.some(f => f.includes('Governance')));

  const resVerified = validateComprehensiveLesson(
    makeValidLesson({ content_status: 'DRAFT', verification_status: 'VERIFIED' })
  );
  assert.equal(resVerified.passed, false);
  assert.ok(resVerified.criticalFailures.some(f => f.includes('Governance')));
});

test('10-point lesson quality validator catches duplicate titles', () => {
  const res = validateComprehensiveLesson(makeValidLesson(), [
    'making rich organic compost for healthy soil!'
  ]);
  assert.equal(res.passed, false);
  assert.ok(res.criticalFailures.some(f => f.includes('Duplicate Prevention')));
});

test('Grade 1-9 coverage matrix strictly separates PUBLISHED+VERIFIED from DRAFT/REVIEW', () => {
  const report = getAuditedExpansionCoverage();
  assert.equal(report.grades.length, 9);
  assert.equal(report.targets.lessonsPerGrade, CONTENT_EXPANSION_TARGETS.lessonsPerGrade);
  assert.equal(report.targets.questionsPerGrade, CONTENT_EXPANSION_TARGETS.questionsPerGrade);
  assert.equal(report.totals.subStrands, 578);
  assert.equal(report.totals.publishedVerifiedLessons, 0, 'Draft lessons must never inflate published counts');
  assert.ok(report.totals.draftOrReviewLessons >= 54);
  assert.equal(report.totals.publishedVerifiedQuestions, 4562);

  // Verify Grades 3-6 are prioritized P0_CRITICAL until DB questions are verified
  const g4 = report.grades.find(g => g.gradeId === 'grade-4');
  assert.equal(g4?.priority, 'P0_CRITICAL');

  // Verify custom computation never inflates lessonTargetPct with drafts
  const custom = computeContentExpansionCoverage([
    {
      gradeId: 'grade-1',
      gradeNumber: 1,
      learningAreas: 5,
      strands: 15,
      subStrands: 30,
      subStrandsWithLessons: 10,
      subStrandsWithVerifiedQuestions: 30,
      publishedVerifiedLessons: 0,
      draftOrReviewLessons: 50,
      publishedVerifiedQuestions: 600,
      draftOrReviewQuestions: 100
    }
  ]);
  assert.equal(custom.grades[0].lessonTargetPct, 0);
  assert.equal(custom.grades[0].questionTargetPct, 40);
});

test('Learner discovery hub and admin coverage route are wired safely', () => {
  const hubSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/path/LearningExperiencesHub.tsx'),
    'utf8'
  );
  assert.ok(hubSrc.includes('Reading Library'), 'Must expose Reading Library experience');
  assert.ok(hubSrc.includes('Math Lab'), 'Must expose Math Lab experience');
  assert.ok(hubSrc.includes('Science & Practical'), 'Must expose Science & Practical experience');
  assert.ok(hubSrc.includes('KPSEA Revision') && hubSrc.includes('KJSEA Revision'));

  const apiSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/apiRouter.ts'),
    'utf8'
  );
  assert.ok(apiSrc.includes("'/admin/content-expansion/coverage'"));
  assert.ok(apiSrc.includes("requireRoleOrDemo(req, res, ['ADMIN'])"));
});

test('getLiveContentExpansionCoverage aggregates live Supabase rows and falls back cleanly when offline', async () => {
  const offline = await getLiveContentExpansionCoverage(null);
  assert.equal(offline.source, 'audited_baseline');
  assert.equal(offline.grades.length, 9);

  const mockSupabase = {
    from(table: string) {
      return {
        select() {
          return {
            async limit() {
              if (table === 'lessons') {
                return {
                  error: null,
                  data: [
                    { grade_id: 'grade-1', sub_strand_id: 'ss-1', content_status: 'DRAFT', verification_status: 'UNVERIFIED' },
                    { grade_id: 'grade-1', sub_strand_id: 'ss-2', content_status: 'PUBLISHED', verification_status: 'VERIFIED' }
                  ]
                };
              }
              return {
                error: null,
                data: [
                  { grade_id: 'grade-1', sub_strand_id: 'ss-1', content_status: 'PUBLISHED', verification_status: 'VERIFIED' },
                  { grade_id: 'grade-1', sub_strand_id: 'ss-2', content_status: 'REVIEW', verification_status: 'UNVERIFIED' }
                ]
              };
            }
          };
        }
      };
    }
  };

  const live = await getLiveContentExpansionCoverage(mockSupabase);
  assert.equal(live.source, 'live_supabase');
  const g1 = live.grades.find(g => g.gradeId === 'grade-1')!;
  assert.equal(g1.publishedVerifiedLessons, 1);
  assert.equal(g1.draftOrReviewLessons, 1);
  assert.equal(g1.publishedVerifiedQuestions, 1);
  assert.equal(g1.draftOrReviewQuestions, 1);
  assert.equal(g1.subStrandsWithLessons, 2);
});
