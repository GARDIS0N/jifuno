import assert from 'node:assert/strict';
import express, { Express } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { CurriculumFactoryDashboardService } from '../server/curriculumFactoryDashboardService.js';
import { ContentReviewService } from '../server/contentReviewService.js';
import { GenerationOrchestratorService } from '../server/generationOrchestratorService.js';
import { curriculumInventoryService } from '../server/curriculumInventoryService.js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { ContentReviewActor } from '../src/types/contentReview.js';

const SUPER_ADMIN: ContentReviewActor = {
  adminId: 'admin-super-1',
  role: 'super_admin',
  canPublishContent: true
};

function buildApp(userRole: 'ADMIN' | 'STUDENT' | null, adminRole?: string): Express {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (userRole) {
      req.user = {
        id: 'test-user',
        name: 'Test',
        email: 'test@jifuno.co.ke',
        role: userRole,
        createdAt: new Date().toISOString()
      };
      if (userRole === 'ADMIN' && adminRole) {
        req.resolvedRole = adminRole;
        req.adminRoleInfo = { role: adminRole, canPublishContent: adminRole === 'super_admin' };
      }
    }
    next();
  });
  app.use('/api/admin/content-review', createContentReviewRouter());
  return app;
}

async function getJson(app: Express, urlPath: string): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      const req = http.request({ hostname: '127.0.0.1', port: addr.port, path: urlPath, method: 'GET' }, res => {
        let raw = '';
        res.on('data', c => (raw += c));
        res.on('end', () => {
          server.close();
          resolve({ status: res.statusCode || 500, json: raw ? JSON.parse(raw) : {} });
        });
      });
      req.on('error', err => {
        server.close();
        reject(err);
      });
      req.end();
    });
  });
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
  console.log('\n=== Phase D: Admin Curriculum Factory Dashboard Tests ===');

  await runTest('1. Data accuracy: overview & completeness reflect live persisted inventory + review counts', () => {
    const review = new ContentReviewService({ autoSeedFromDisk: true });
    const orch = new GenerationOrchestratorService({ reviewService: review });
    const svc = new CurriculumFactoryDashboardService(curriculumInventoryService, review, orch);

    const dash = svc.getDashboard();
    assert.ok(dash.overview.totalLearningAreas >= 100);
    assert.ok(dash.overview.totalInventoryRecords >= 700);
    assert.equal(dash.overview.totalLessonsGenerated, 4);
    assert.equal(dash.overview.totalQuestionsGenerated, 36);
    assert.equal(dash.overview.pendingAdminReviews, 40);
    assert.equal(dash.overview.publishedContent, 0);
    assert.ok(dash.overview.missingCurriculumDocuments >= 200);
  });

  await runTest('2. Unverified curriculum never inflates verified completion %', () => {
    const review = new ContentReviewService({ autoSeedFromDisk: true });
    const orch = new GenerationOrchestratorService({ reviewService: review });
    const svc = new CurriculumFactoryDashboardService(curriculumInventoryService, review, orch);

    const dash = svc.getDashboard();
    // Only Grade 7 Mathematics is KICD_VERIFIED (115 outcomes); all unverified areas must stay 0%!
    assert.equal(dash.overview.verifiedCurriculumOutcomes, 115);
    assert.ok(dash.overview.overallVerifiedCompletionPct > 0 && dash.overview.overallVerifiedCompletionPct < 20);
    assert.ok(dash.unverifiedAreasCount > 0);
    for (const row of dash.completenessByGradeArea) {
      if (row.verificationStatus !== 'KICD_VERIFIED') {
        assert.equal(row.indicators.curriculumCoveragePct, 0);
        assert.equal(row.indicators.lessonGenerationCoveragePct, 0);
      }
    }
  });

  await runTest('3. Dashboard filtering by grade narrows completeness rows and explorer cleanly', () => {
    const svc = new CurriculumFactoryDashboardService();
    const g7 = svc.getDashboard({ gradeId: 'grade-7' });
    assert.equal(g7.explorer.length, 1);
    assert.equal(g7.explorer[0].gradeId, 'grade-7');
    assert.ok(g7.completenessByGradeArea.every(r => r.gradeId === 'grade-7'));
    // Grade 7 Math is KICD_VERIFIED (5 strands, 18 sub-strands); other Grade 7 LAs are OER_SCOPE_ONLY (isSupplementary=true)
    const g7Math = g7.explorer[0].learningAreas.find(la => la.code === 'MATH');
    assert.ok(g7Math);
    assert.equal(g7Math.strands.length, 5);
    assert.equal(g7Math.verificationStatus, 'KICD_VERIFIED');
    const g7Sci = g7.explorer[0].learningAreas.find(la => la.code === 'INT_SCI');
    assert.ok(g7Sci);
    assert.ok(g7Sci.strands.some(s => s.subStrands.some(ss => ss.verificationStatus === 'OER_SCOPE_ONLY' && ss.isSupplementary)));
  });

  await runTest('4. Role permissions: learner/anon blocked (403); read_only_admin allowed GET (200)', async () => {
    const anon = buildApp(null);
    assert.equal((await getJson(anon, '/api/admin/content-review/factory-dashboard')).status, 403);

    const student = buildApp('STUDENT');
    assert.equal((await getJson(student, '/api/admin/content-review/factory-dashboard')).status, 403);

    const roAdmin = buildApp('ADMIN', 'read_only_admin');
    const res = await getJson(roAdmin, '/api/admin/content-review/factory-dashboard');
    assert.equal(res.status, 200);
    assert.ok(res.json.overview);
  });

  await runTest('5. Failed generation job states surface accurately in overview and completeness matrix', async () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const failingOrch = new GenerationOrchestratorService({
      reviewService: review,
      unitExecutor: async ({ job }) => ({
        provider: job.provider,
        model: job.model,
        inputTokens: 0,
        outputTokens: 0,
        actualCostUsd: 0,
        estimatedCostUsd: 0,
        qaPassed: false,
        qaReport: { checks_passed: false },
        generatedItems: []
      })
    });
    const g3Rec = curriculumInventoryService.getInventory({ gradeId: 'grade-3' }).records[0];
    const job = failingOrch.createJob({
      gradeId: g3Rec.grade_id,
      learningAreaCode: g3Rec.learning_area_code,
      inventoryRecordIds: [g3Rec.id]
    }, SUPER_ADMIN).data!;
    await failingOrch.runNextBatch(job.id, SUPER_ADMIN);

    const svc = new CurriculumFactoryDashboardService(curriculumInventoryService, review, failingOrch);
    const dash = svc.getDashboard({ gradeId: 'grade-3' });
    assert.equal(dash.overview.failedGenerationJobs, 1);
    const areaRow = dash.completenessByGradeArea.find(r => r.learningAreaCode === g3Rec.learning_area_code);
    assert.equal(areaRow?.failedJobsCount, 1);
  });

  await runTest('6. Admin Control UI wires CurriculumFactoryDashboard, 10 filters, and explicit bulk confirmation modal', () => {
    const adminDash = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/AdminDashboard.tsx'), 'utf-8');
    assert.ok(adminDash.includes('CURRICULUM_FACTORY'));
    assert.ok(adminDash.includes('CurriculumFactoryDashboard'));

    const reviewPanel = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/ContentReviewPanel.tsx'), 'utf-8');
    assert.ok(reviewPanel.includes('Confirm Controlled Bulk Approval'));
    assert.ok(reviewPanel.includes('bulkApproveContentReviewItems'));
    assert.ok(reviewPanel.includes('10. All Approval Statuses'));

    const factoryUi = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/CurriculumFactoryDashboard.tsx'), 'utf-8');
    assert.ok(factoryUi.includes('Confirm Paid AI Generation Job'));
    assert.ok(factoryUi.includes('Zero-Spend Dry-Run'));
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
