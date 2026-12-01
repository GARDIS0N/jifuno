/**
 * Phase H.3 — Admin Curriculum Review Operations Test Suite
 *
 * Verifies:
 *  1. Reviewer (`content_admin`, `canPublishContent=false`) can view pending lessons & complete lesson previews.
 *  2. Reviewer can approve a valid pending lesson (records reviewer identity, timestamp, version & immutable audit log).
 *  3. Reviewer can reject a lesson with a meaningful reason (>= 10 chars); blank/short reasons are rejected (400).
 *  4. Reviewer CANNOT publish (403 enforced on backend API).
 *  5. Publisher (`super_admin`, `canPublishContent=true`) can publish APPROVED lessons.
 *  6. Publisher CANNOT publish PENDING_ADMIN_REVIEW, DRAFT, or REJECTED lessons (400).
 *  7. Unauthenticated users, learners, parents, teachers, and read-only admins cannot perform review/publish ops (403).
 *  8. Controlled bulk review (bulk-approve & bulk-reject): explicit confirmation, meaningful reason, batch cap, individual audit.
 *  9. Duplicate publishing prevention (409) and edit-invalidates-approval version history consistency.
 * 10. Strict learner delivery isolation (pending, rejected, approved-unpublished, unpublished items never reach learners).
 * 11. Frontend ContentReviewPanel renders full Grade 7 lesson preview fields and role-separated publish lock.
 * 12. Live Staging Read-Only Verification on `hmbpethyexejjvvizqpo` (when `.env.staging.local` is present):
 *     - Confirms 18/18 Grade 7 Mathematics lessons are PENDING_ADMIN_REVIEW (0 approved, 0 published)
 *     - Confirms complete lesson preview fields (objectives, outcomes, explanations, 54 questions with answers & difficulty)
 *     - Confirms anon REST returns 0 rows under RLS and PostgresLearnerPublishedRepository returns 0 Grade 7 lessons.
 */

import assert from 'node:assert/strict';
import express, { Express } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { ContentReviewService } from '../server/contentReviewService.js';
import {
  MAX_BULK_REVIEW_BATCH_SIZE,
  MIN_REJECTION_REASON_LENGTH,
  PostgresContentReviewWorkflow
} from '../server/postgresContentReviewWorkflow.js';
import {
  GovernancePersistenceError,
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';
import {
  isStrictlyLearnerPublishable,
  LearnerPublishedContentService,
  toLearnerLesson
} from '../server/learnerPublishedContentService.js';
import {
  ContentReviewActor,
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewVersion
} from '../src/types/contentReview.js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';
const EXPECTED_STAGING_REF = 'hmbpethyexejjvvizqpo';

const REVIEWER_ACTOR: ContentReviewActor = {
  adminId: '4e28bcd6-a183-4d0c-9493-fd18c0c7b217',
  adminName: 'hello@jifuno.com',
  role: 'content_admin',
  canPublishContent: false
};

const PUBLISHER_ACTOR: ContentReviewActor = {
  adminId: '4d4a49cd-9782-4a2b-b733-f13b6d3a572f',
  adminName: 'gardisonkirui11@gmail.com',
  role: 'super_admin',
  canPublishContent: true
};

function makeGrade7Lesson(id: string, titleSuffix = 'Whole Numbers'): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id,
    itemType: 'LESSON',
    gradeId: 'grade-7',
    learningArea: 'Mathematics',
    strand: 'Numbers',
    subStrand: titleSuffix,
    topicId: `g7-math-${id}`,
    topicTitle: titleSuffix,
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: [],
    difficulty: 'CORE',
    status: 'PENDING_ADMIN_REVIEW',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      title: `Grade 7 Mathematics: ${titleSuffix}`,
      learningObjective: `Apply ${titleSuffix} accurately in real-life Kenyan contexts.`,
      outcomeMappings: [
        { outcomeCode: '1.1.a', summary: 'Use place value and total value up to hundreds of millions.', printedPages: [1, 2] }
      ],
      prerequisites: ['Grade 6 Whole Numbers'],
      kenyanContext: 'Kenya National Bureau of Statistics county budgets in KES.',
      explanation: `Clear explanation of ${titleSuffix} for Grade 7 learners in Kenya.`,
      workedExamples: [
        {
          problem: 'Find the total value of 4 in 348,625,900.',
          steps: ['Identify column: Ten Millions', 'Multiply 4 × 10,000,000 = 40,000,000'],
          answer: '40,000,000'
        }
      ],
      interactiveActivities: [
        {
          type: 'GUIDED_EXPLORATION',
          instructions: 'Build a 9-column place-value chart.',
          mobileFriendlyTip: 'Sketch in your exercise book.'
        }
      ],
      practiceQuestions: [
        {
          id: `${id}-q1`,
          type: 'MULTIPLE_CHOICE',
          prompt: 'What is the place value of 6 in 619,402,850?',
          options: ['Millions', 'Ten Millions', 'Hundred Millions', 'Hundred Thousands'],
          difficulty: 'FOUNDATION',
          correctAnswer: 'Hundred Millions',
          explanation: '6 is the 9th digit from the right.'
        }
      ]
    },
    qualityChecks: {
      checks_passed: true,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0.02,
      similarity_sources_compared: ['KICD-G7-MATH-2024'],
      similarity_note: 'Phase H.1.4 audited',
      kenyan_context_ok: true,
      scope_status: 'CROSS_REFERENCED_SCOPE',
      failure_reasons: []
    },
    provenance: {
      source_ids: ['KICD-G7-MATH-2024'],
      scope_use_only: true,
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: now,
      model: 'jifuno-grade7-pilot',
      reviewer: null,
      status: 'PENDING_ADMIN_REVIEW'
    },
    createdAt: now,
    updatedAt: now
  };
}

/**
 * In-memory PostgreSQL-semantics repository double matching PostgresContentReviewRepository
 * to exercise PostgresContentReviewWorkflow end-to-end without polluting staging rows.
 */
function createFakePgRepo(seedItems: ContentReviewItem[]): PostgresContentReviewRepository {
  const items = new Map<string, ContentReviewItem>();
  const versions: Array<{ itemId: string; version: ContentReviewVersion }> = [];
  const auditLogs: ContentReviewAuditEntry[] = [];

  for (const it of seedItems) {
    items.set(it.id, JSON.parse(JSON.stringify(it)));
  }

  return {
    async listItems(filters?: any) {
      return Array.from(items.values())
        .filter(it => {
          if (filters?.gradeId && filters.gradeId !== 'ALL' && it.gradeId !== filters.gradeId) return false;
          if (filters?.learningArea && filters.learningArea !== 'ALL' && it.learningArea !== filters.learningArea) return false;
          if (filters?.status && filters.status !== 'ALL' && it.status !== filters.status) return false;
          if (filters?.itemType && filters.itemType !== 'ALL' && it.itemType !== filters.itemType) return false;
          return true;
        })
        .map(x => JSON.parse(JSON.stringify(x)));
    },
    async getItemById(id: string) {
      const found = items.get(id);
      return found ? JSON.parse(JSON.stringify(found)) : null;
    },
    async upsertItem(item: ContentReviewItem) {
      const cloned = JSON.parse(JSON.stringify(item));
      items.set(item.id, cloned);
      return JSON.parse(JSON.stringify(cloned));
    },
    async updateItemOptimistic(item: ContentReviewItem, expectedStatus: string, expectedVersion: number) {
      const current = items.get(item.id);
      if (!current || current.status !== expectedStatus || current.currentVersion !== expectedVersion) {
        return null;
      }
      const cloned = JSON.parse(JSON.stringify(item));
      items.set(item.id, cloned);
      return JSON.parse(JSON.stringify(cloned));
    },
    async hasVersion(itemId: string, versionNumber: number) {
      return versions.some(v => v.itemId === itemId && v.version.versionNumber === versionNumber);
    },
    async insertVersionSnapshot(itemId: string, version: ContentReviewVersion) {
      if (versions.some(v => v.itemId === itemId && v.version.versionNumber === version.versionNumber)) {
        throw new Error('duplicate version snapshot');
      }
      versions.push({ itemId, version: JSON.parse(JSON.stringify(version)) });
    },
    async listVersions(itemId: string) {
      return versions
        .filter(v => v.itemId === itemId)
        .sort((a, b) => a.version.versionNumber - b.version.versionNumber)
        .map(v => JSON.parse(JSON.stringify(v.version)));
    },
    async insertAuditLog(entry: ContentReviewAuditEntry) {
      auditLogs.push(JSON.parse(JSON.stringify(entry)));
    },
    async listAuditLogs(options?: { itemId?: string; limit?: number }) {
      const filtered = options?.itemId
        ? auditLogs.filter(a => a.contentItemId === options.itemId)
        : auditLogs;
      return filtered
        .slice(-(options?.limit ?? 200))
        .reverse()
        .map(x => JSON.parse(JSON.stringify(x)));
    },
    async hasVerifiedApprovalAudit(itemId: string, versionNumber: number, reviewerId: string) {
      return auditLogs.some(
        a =>
          a.contentItemId === itemId &&
          a.versionNumber === versionNumber &&
          a.action === 'APPROVE' &&
          a.newStatus === 'APPROVED' &&
          a.adminId === reviewerId
      );
    },
    async findPublishedByContentHash(contentHash: string, excludeId: string) {
      for (const it of items.values()) {
        if (it.id !== excludeId && it.status === 'PUBLISHED' && it.publishedContentHash === contentHash) {
          return it.id;
        }
      }
      return null;
    }
  } as unknown as PostgresContentReviewRepository;
}

function buildWorkflowApp(
  workflow: PostgresContentReviewWorkflow,
  identity: {
    userRole: 'ADMIN' | 'STUDENT' | 'PARENT' | 'TEACHER' | null;
    adminId?: string;
    adminName?: string;
    adminRole?: string;
    canPublishContent?: boolean;
  }
): Express {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (identity.userRole) {
      req.user = {
        id: identity.adminId || `user-${identity.userRole.toLowerCase()}`,
        name: identity.adminName || 'Test User',
        email: identity.adminName || 'test@jifuno.com',
        role: identity.userRole,
        createdAt: new Date().toISOString()
      };
      if (identity.userRole === 'ADMIN' && identity.adminRole) {
        req.resolvedRole = identity.adminRole;
        req.adminRoleInfo = {
          role: identity.adminRole,
          canPublishContent: Boolean(identity.canPublishContent)
        };
      }
    }
    next();
  });
  app.use('/api/admin/content-review', createContentReviewRouter(undefined, workflow));
  return app;
}

async function reqJson(
  app: Express,
  method: string,
  urlPath: string,
  body?: Record<string, unknown>
): Promise<{ status: number; json: any; headers: http.IncomingHttpHeaders }> {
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
              resolve({ status: res.statusCode || 500, json: raw ? JSON.parse(raw) : {}, headers: res.headers });
            } catch {
              resolve({ status: res.statusCode || 500, json: { raw }, headers: res.headers });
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
  console.log('\n=== Phase H.3: Admin Curriculum Review Operations Tests ===');

  await runTest('1. Reviewer (content_admin) can view pending lessons & complete preview metadata', async () => {
    const repo = createFakePgRepo([
      makeGrade7Lesson('pilot-g7-math-1-1-lesson-01', 'Whole Numbers'),
      makeGrade7Lesson('pilot-g7-math-1-2-lesson-01', 'Factors')
    ]);
    const wf = new PostgresContentReviewWorkflow(repo);
    const reviewerApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminName: REVIEWER_ACTOR.adminName,
      adminRole: 'content_admin',
      canPublishContent: false
    });

    const ov = await reqJson(reviewerApp, 'GET', '/api/admin/content-review/overview');
    assert.equal(ov.status, 200);
    assert.equal(ov.json.overview.pendingAdminReview, 2);
    assert.equal(ov.json.actor.role, 'content_admin');
    assert.equal(ov.json.actor.canPublishContent, false);

    const detail = await reqJson(reviewerApp, 'GET', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01');
    assert.equal(detail.status, 200);
    assert.ok(detail.json.item.content.learningObjective);
    assert.equal(detail.json.item.content.outcomeMappings.length, 1);
    assert.equal(detail.json.item.content.workedExamples.length, 1);
    assert.equal(detail.json.item.content.practiceQuestions.length, 1);
    assert.equal(detail.json.item.content.practiceQuestions[0].difficulty, 'FOUNDATION');
    assert.equal(detail.json.item.content.practiceQuestions[0].correctAnswer, 'Hundred Millions');
  });

  await runTest('2. Reviewer can approve valid lesson & CANNOT publish (403); Publisher publishes APPROVED lesson', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-1-1-lesson-01', 'Whole Numbers')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    const reviewerApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminName: REVIEWER_ACTOR.adminName,
      adminRole: 'content_admin',
      canPublishContent: false
    });
    const publisherApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: PUBLISHER_ACTOR.adminId,
      adminName: PUBLISHER_ACTOR.adminName,
      adminRole: 'super_admin',
      canPublishContent: true
    });

    // Publisher CANNOT publish a PENDING lesson
    const pubPending = await reqJson(publisherApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01/publish');
    assert.equal(pubPending.status, 400);

    // Reviewer approves lesson
    const approved = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01/approve', {
      note: 'Verified KICD Grade 7 alignment and answers'
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.json.item.status, 'APPROVED');
    assert.equal(approved.json.item.provenance.reviewer, REVIEWER_ACTOR.adminId);

    // Reviewer CANNOT publish even after approving
    const reviewerPub = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01/publish');
    assert.equal(reviewerPub.status, 403);

    // Publisher publishes APPROVED lesson
    const published = await reqJson(publisherApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01/publish');
    assert.equal(published.status, 200);
    assert.equal(published.json.item.status, 'PUBLISHED');
    assert.ok(published.json.item.publishedVersionId);
    assert.equal(published.json.item.publishedVersion, 1);

    // Duplicate publish prevented (409)
    const dupPub = await reqJson(publisherApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01/publish');
    assert.equal(dupPub.status, 409);

    // Verify immutable audit log actors & sequence
    const detail = await reqJson(publisherApp, 'GET', '/api/admin/content-review/items/pilot-g7-math-1-1-lesson-01');
    assert.equal(detail.json.auditLogs.length, 2);
    assert.equal(detail.json.auditLogs[0].action, 'PUBLISH');
    assert.equal(detail.json.auditLogs[0].adminId, PUBLISHER_ACTOR.adminId);
    assert.equal(detail.json.auditLogs[1].action, 'APPROVE');
    assert.equal(detail.json.auditLogs[1].adminId, REVIEWER_ACTOR.adminId);
    assert.equal(detail.json.versions.length, 1);
    assert.equal(detail.json.versions[0].wasApproved, true);
  });

  await runTest('3. Meaningful rejection reason (>= 10 chars) enforced & rejected lesson cannot be published or reach learners', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-1-2-lesson-01', 'Factors')]);
    const wf = new PostgresContentReviewWorkflow(repo);
    const reviewerApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminRole: 'content_admin',
      canPublishContent: false
    });
    const publisherApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: PUBLISHER_ACTOR.adminId,
      adminRole: 'super_admin',
      canPublishContent: true
    });

    // Blank and too-short reasons blocked (400)
    assert.equal((await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-2-lesson-01/reject', { reason: '' })).status, 400);
    assert.equal((await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-2-lesson-01/reject', { reason: 'too short' })).status, 400);
    assert.ok('too short'.length < MIN_REJECTION_REASON_LENGTH);

    // Meaningful rejection succeeds
    const rej = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-2-lesson-01/reject', {
      reason: 'Worked example step 2 omits prime factorisation tree explanation.'
    });
    assert.equal(rej.status, 200);
    assert.equal(rej.json.item.status, 'REJECTED');
    assert.equal(isStrictlyLearnerPublishable(rej.json.item), false);

    // Publisher CANNOT publish rejected lesson
    const pubRej = await reqJson(publisherApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-2-lesson-01/publish');
    assert.equal(pubRej.status, 400);
  });

  await runTest('4. Unauthenticated, learner, parent, teacher & read-only admin access enforcement (403)', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-1-3-lesson-01', 'Fractions')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    for (const userRole of [null, 'STUDENT', 'PARENT', 'TEACHER'] as const) {
      const app = buildWorkflowApp(wf, { userRole });
      assert.equal((await reqJson(app, 'GET', '/api/admin/content-review/overview')).status, 403);
      assert.equal((await reqJson(app, 'GET', '/api/admin/content-review/items')).status, 403);
      assert.equal((await reqJson(app, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-3-lesson-01/approve')).status, 403);
      assert.equal((await reqJson(app, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-3-lesson-01/publish')).status, 403);
    }

    const readOnlyApp = buildWorkflowApp(wf, { userRole: 'ADMIN', adminRole: 'read_only_admin', canPublishContent: false });
    assert.equal((await reqJson(readOnlyApp, 'GET', '/api/admin/content-review/items')).status, 200);
    assert.equal((await reqJson(readOnlyApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-1-3-lesson-01/approve')).status, 403);
    assert.equal((await reqJson(readOnlyApp, 'POST', '/api/admin/content-review/bulk-reject', {
      itemIds: ['pilot-g7-math-1-3-lesson-01'],
      confirmBulkRejection: true,
      reason: 'Read-only admin should not reject items'
    })).status, 403);
  });

  await runTest('5. Controlled bulk approve & bulk reject enforce confirmation, reason, batch cap, individual audit & zero auto-publish', async () => {
    const repo = createFakePgRepo([
      makeGrade7Lesson('pilot-g7-math-2-1-lesson-01', 'Algebraic Expressions'),
      makeGrade7Lesson('pilot-g7-math-2-2-lesson-01', 'Linear Equations'),
      makeGrade7Lesson('pilot-g7-math-2-3-lesson-01', 'Linear Inequalities')
    ]);
    const wf = new PostgresContentReviewWorkflow(repo);
    const reviewerApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminRole: 'content_admin',
      canPublishContent: false
    });

    // Unconfirmed bulk approve blocked (400)
    assert.equal((await reqJson(reviewerApp, 'POST', '/api/admin/content-review/bulk-approve', {
      itemIds: ['pilot-g7-math-2-1-lesson-01'],
      confirmBulkApproval: false
    })).status, 400);

    // Batch cap (> 50) blocked (400)
    const oversizedIds = Array.from({ length: MAX_BULK_REVIEW_BATCH_SIZE + 1 }, (_, i) => `item-${i}`);
    assert.equal((await reqJson(reviewerApp, 'POST', '/api/admin/content-review/bulk-approve', {
      itemIds: oversizedIds,
      confirmBulkApproval: true
    })).status, 400);

    // Controlled bulk approve (deduplicated) -> APPROVED, never PUBLISHED
    const bulkApp = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/bulk-approve', {
      itemIds: ['pilot-g7-math-2-1-lesson-01', 'pilot-g7-math-2-1-lesson-01', 'pilot-g7-math-2-2-lesson-01'],
      confirmBulkApproval: true,
      note: 'Reviewed algebra strand lessons in batch'
    });
    assert.equal(bulkApp.status, 200);
    assert.deepEqual(bulkApp.json.approvedIds, ['pilot-g7-math-2-1-lesson-01', 'pilot-g7-math-2-2-lesson-01']);

    // Controlled bulk reject requires confirmation + meaningful reason
    assert.equal((await reqJson(reviewerApp, 'POST', '/api/admin/content-review/bulk-reject', {
      itemIds: ['pilot-g7-math-2-3-lesson-01'],
      confirmBulkRejection: true,
      reason: 'short'
    })).status, 400);

    const bulkRej = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/bulk-reject', {
      itemIds: ['pilot-g7-math-2-3-lesson-01'],
      confirmBulkRejection: true,
      reason: 'Inequality number-line visual explanation needs revision before approval.'
    });
    assert.equal(bulkRej.status, 200);
    assert.deepEqual(bulkRej.json.rejectedIds, ['pilot-g7-math-2-3-lesson-01']);

    // Verify all 3 decisions exist in global audit logs
    const logsRes = await reqJson(reviewerApp, 'GET', '/api/admin/content-review/audit-logs?limit=20');
    assert.equal(logsRes.status, 200);
    assert.equal(logsRes.json.logs.length, 3);
  });

  await runTest('6. Version history consistency: edit increments version, invalidates prior approval, preserves v1 snapshot & supports rollback', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-3-1-lesson-01', 'Pythagorean Relationship')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    assert.equal((await wf.approveItem('pilot-g7-math-3-1-lesson-01', REVIEWER_ACTOR, 'v1 approved')).ok, true);
    assert.equal((await wf.publishItem('pilot-g7-math-3-1-lesson-01', PUBLISHER_ACTOR)).ok, true);
    assert.equal((await wf.unpublishItem('pilot-g7-math-3-1-lesson-01', PUBLISHER_ACTOR, 'Preparing v2 clarity edit')).ok, true);

    const edited = await wf.editItem(
      'pilot-g7-math-3-1-lesson-01',
      {
        title: 'Right Triangles in Kenya',
        explanation: 'A right triangle has one 90 degree corner. The longest side sits across from that corner. We use it to measure roof slopes in Kenya.'
      },
      REVIEWER_ACTOR,
      'Clarified right-angle hypotenuse wording'
    );
    assert.equal(edited.ok, true);
    assert.equal(edited.data!.currentVersion, 2);
    assert.equal(edited.data!.status, 'PENDING_ADMIN_REVIEW');
    assert.equal(edited.data!.provenance.reviewer, null);

    // Cannot publish unapproved v2
    assert.equal((await wf.publishItem('pilot-g7-math-3-1-lesson-01', PUBLISHER_ACTOR)).ok, false);

    // Rollback to approved v1 works for super_admin, blocked for content_admin
    assert.equal((await wf.rollbackItem('pilot-g7-math-3-1-lesson-01', 1, REVIEWER_ACTOR, 'Should fail')).statusCode, 403);
    const rb = await wf.rollbackItem('pilot-g7-math-3-1-lesson-01', 1, PUBLISHER_ACTOR, 'Restoring approved v1');
    assert.equal(rb.ok, true);
    assert.equal(rb.data!.status, 'PUBLISHED');
    assert.equal(rb.data!.publishedVersion, 1);

    const detail = (await wf.getItemDetail('pilot-g7-math-3-1-lesson-01'))!;
    assert.equal(detail.versions.length, 2);
    assert.equal(detail.versions[0].versionNumber, 1);
    assert.equal(detail.versions[1].versionNumber, 2);
  });

  await runTest('7. Strict learner delivery gate blocks non-PUBLISHED items & formats Grade 7 lesson DTO cleanly', () => {
    const svc = new ContentReviewService({ autoSeedFromDisk: false });
    const lesson = makeGrade7Lesson('pilot-g7-math-4-1-lesson-01', 'Angles');
    svc.registerIngestedItem(lesson, PUBLISHER_ACTOR, true);
    const delivery = new LearnerPublishedContentService(svc);

    assert.equal(delivery.listPublishedLessons().length, 0);
    assert.equal(delivery.getPublishedLessonById('pilot-g7-math-4-1-lesson-01'), null);

    assert.equal(svc.approveItem('pilot-g7-math-4-1-lesson-01', REVIEWER_ACTOR).ok, true);
    assert.equal(delivery.getPublishedLessonById('pilot-g7-math-4-1-lesson-01'), null); // APPROVED != PUBLISHED

    const pub = svc.publishItem('pilot-g7-math-4-1-lesson-01', PUBLISHER_ACTOR);
    assert.equal(pub.ok, true);
    const dto = toLearnerLesson(pub.data!);
    assert.equal(dto.learningObjectives.length, 1);
    assert.ok(dto.workedExample);
    assert.equal(delivery.getPublishedLessonById('pilot-g7-math-4-1-lesson-01')!.id, 'pilot-g7-math-4-1-lesson-01');
  });

  await runTest('8. Frontend ContentReviewPanel includes full lesson preview, meaningful rejection validation & publish lock', () => {
    const panelSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/admin/ContentReviewPanel.tsx'),
      'utf-8'
    );
    assert.ok(panelSrc.includes('outcomeMappings'), 'Missing KICD outcomeMappings preview');
    assert.ok(panelSrc.includes('workedExamples'), 'Missing workedExamples preview');
    assert.ok(panelSrc.includes('practiceQuestions'), 'Missing embedded practiceQuestions preview');
    assert.ok(panelSrc.includes('MIN_REJECTION_REASON_LENGTH'), 'Missing meaningful rejection reason validation');
    assert.ok(panelSrc.includes('publish-restricted-badge'), 'Missing frontend publish restriction badge');
    assert.ok(panelSrc.includes('bulkRejectContentReviewItems'), 'Missing controlled bulk rejection handler');
    assert.ok(panelSrc.includes('global-audit-log-panel'), 'Missing global audit log inspector');
  });

  await runTest('10. Security Regression: Meaningless rejection reasons (punctuation/repeated chars) & duplicate rejections blocked (400)', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-sec-01', 'Decimals')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    for (const badReason of ['..........', '----------', 'aaaaaaaaaa', '1234567890', 'no']) {
      const res = await wf.rejectItem('pilot-g7-math-sec-01', REVIEWER_ACTOR, badReason);
      assert.equal(res.ok, false, `Expected meaningless reason "${badReason}" to fail`);
      assert.equal(res.statusCode, 400);
    }

    const okRej = await wf.rejectItem('pilot-g7-math-sec-01', REVIEWER_ACTOR, 'Decimal place value example omits tenths column.');
    assert.equal(okRej.ok, true);

    // Duplicate rejection on already-REJECTED item blocked (400)
    const dupRej = await wf.rejectItem('pilot-g7-math-sec-01', REVIEWER_ACTOR, 'Trying to reject an already rejected item again.');
    assert.equal(dupRej.ok, false);
    assert.equal(dupRej.statusCode, 400);
  });

  await runTest('11. Security Regression: Concurrent update race returns 409 Conflict via optimistic compare-and-swap', async () => {
    const baseRepo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-race-01', 'Squares')]);
    // Wrap updateItemOptimistic to simulate a concurrent state change returning null
    const racingRepo = {
      ...baseRepo,
      async updateItemOptimistic() {
        return null;
      }
    } as unknown as PostgresContentReviewRepository;
    const wf = new PostgresContentReviewWorkflow(racingRepo);

    const raceApprove = await wf.approveItem('pilot-g7-math-race-01', REVIEWER_ACTOR, 'Approving during race');
    assert.equal(raceApprove.ok, false);
    assert.equal(raceApprove.statusCode, 409);
    assert.ok(raceApprove.error?.includes('Concurrent modification'));
  });

  await runTest('12. Security Regression: Sanitized HTTP error messages never leak internal SQL/constraints & Cache-Control: no-store enforced', async () => {
    const failingRepo = {
      async listItems() {
        throw new GovernancePersistenceError(
          'Database error (content_review_items.select): relation "public.content_review_items" constraint "uq_secret_idx" failed on host 10.0.0.5',
          '42501',
          403
        );
      }
    } as unknown as PostgresContentReviewRepository;
    const wf = new PostgresContentReviewWorkflow(failingRepo);
    const app = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminRole: 'content_admin',
      canPublishContent: false
    });

    const res = await reqJson(app, 'GET', '/api/admin/content-review/items');
    assert.equal(res.status, 403);
    assert.ok(String(res.headers['cache-control'] || '').includes('no-store'));
    const bodyStr = JSON.stringify(res.json);
    assert.ok(!bodyStr.includes('uq_secret_idx'), 'Leaked internal constraint name!');
    assert.ok(!bodyStr.includes('10.0.0.5'), 'Leaked internal host!');
    assert.ok(!bodyStr.includes('public.content_review_items'), 'Leaked internal table name!');
  });

  await runTest('13. Security Regression: PostgreSQL editItem revalidates quality checks & requestRevision works in PostgreSQL mode', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-qual-01', 'Length')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    // Editing to insert non-Kenyan currency/units fails revalidation -> status becomes DRAFT (cannot be approved)
    const badEdit = await wf.editItem(
      'pilot-g7-math-qual-01',
      { explanation: 'A driver travels 50 miles and pays 100 dollars for fuel.' },
      REVIEWER_ACTOR,
      'Injected foreign units test'
    );
    assert.equal(badEdit.ok, true);
    assert.equal(badEdit.data!.qualityChecks.checks_passed, false);
    assert.equal(badEdit.data!.status, 'DRAFT');
    assert.equal((await wf.approveItem('pilot-g7-math-qual-01', REVIEWER_ACTOR)).ok, false);

    // Fix content back to Kenyan context, then test requestRevision via HTTP router in PostgreSQL mode
    const fixedEdit = await wf.editItem(
      'pilot-g7-math-qual-01',
      {
        title: 'Road Length in Kenya',
        explanation: 'A bus drives 50 km from Nairobi to Thika. Each km equals 1,000 m. We add distances to plan a safe trip.'
      },
      REVIEWER_ACTOR,
      'Restored Kenyan context'
    );
    assert.equal(fixedEdit.ok, true);
    assert.equal(fixedEdit.data!.status, 'PENDING_ADMIN_REVIEW');

    const reviewerApp = buildWorkflowApp(wf, {
      userRole: 'ADMIN',
      adminId: REVIEWER_ACTOR.adminId,
      adminRole: 'content_admin',
      canPublishContent: false
    });
    const revRes = await reqJson(reviewerApp, 'POST', '/api/admin/content-review/items/pilot-g7-math-qual-01/request-revision', {
      feedback: 'Show kilometres to metres conversion'
    });
    assert.equal(revRes.status, 200);
    assert.equal(revRes.json.item.currentVersion, 4);
    assert.equal(revRes.json.item.status, 'PENDING_ADMIN_REVIEW');
  });

  await runTest('14. Security Regression: content_admin cannot unpublish (403) or rollback (403); super_admin cannot rollback to unapproved version (400)', async () => {
    const repo = createFakePgRepo([makeGrade7Lesson('pilot-g7-math-unpub-01', 'Area')]);
    const wf = new PostgresContentReviewWorkflow(repo);

    assert.equal((await wf.approveItem('pilot-g7-math-unpub-01', REVIEWER_ACTOR)).ok, true);
    assert.equal((await wf.publishItem('pilot-g7-math-unpub-01', PUBLISHER_ACTOR)).ok, true);

    // content_admin (canPublishContent=false) CANNOT unpublish or rollback
    assert.equal((await wf.unpublishItem('pilot-g7-math-unpub-01', REVIEWER_ACTOR, 'Attempted unpublish')).statusCode, 403);
    assert.equal((await wf.rollbackItem('pilot-g7-math-unpub-01', 1, REVIEWER_ACTOR, 'Attempted rollback')).statusCode, 403);

    // Create an unapproved v2 after unpublishing; super_admin CANNOT rollback to unapproved v2
    assert.equal((await wf.unpublishItem('pilot-g7-math-unpub-01', PUBLISHER_ACTOR, 'Unpublishing for v2 edit')).ok, true);
    assert.equal((await wf.editItem('pilot-g7-math-unpub-01', { explanation: 'Clear v2 explanation for Kenyan learners.' }, PUBLISHER_ACTOR, 'Edit v2')).ok, true);
    const badRollback = await wf.rollbackItem('pilot-g7-math-unpub-01', 2, PUBLISHER_ACTOR, 'Attempting rollback to unapproved v2');
    assert.equal(badRollback.ok, false);
    assert.equal(badRollback.statusCode, 400);
  });

  const stagingEnv = loadStagingEnv();
  if (stagingEnv.url && stagingEnv.anonKey && stagingEnv.serviceKey) {
    await runTest('9. LIVE STAGING (read-only): 18 Grade 7 Math lessons pending, complete preview fields, 0 learner/anon visibility', async () => {
      assert.ok(
        stagingEnv.url.includes(EXPECTED_STAGING_REF) && !stagingEnv.url.includes(FORBIDDEN_PROD_REF),
        'SAFETY ABORT: Staging URL must match hmbpethyexejjvvizqpo and never production!'
      );

      const serviceClient = createClient(stagingEnv.url, stagingEnv.serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      const repo = new PostgresContentReviewRepository(serviceClient);
      const wf = new PostgresContentReviewWorkflow(repo);
      const learnerRepo = new PostgresLearnerPublishedRepository(serviceClient);

      const overview = await wf.getOverview();
      assert.ok(overview.totalGenerated >= 18);
      assert.equal(overview.publishedCount, 0);
      assert.ok(overview.facets.strands.length >= 5);

      const allCurriculumItems = (await wf.listItems({})).filter(i => !i.id.startsWith('audit-gate-fixture-'));
      assert.ok(allCurriculumItems.length >= 18);
      assert.equal(
        allCurriculumItems.filter(i => i.status === 'PENDING_ADMIN_REVIEW').length,
        allCurriculumItems.length,
        'All non-fixture curriculum items must remain PENDING_ADMIN_REVIEW'
      );
      assert.equal(allCurriculumItems.filter(i => i.status === 'APPROVED').length, 0);

      const allG7Items = await wf.listItems({ gradeId: 'grade-7', status: 'PENDING_ADMIN_REVIEW' });
      const items = allG7Items.filter(i => i.id.startsWith('pilot-g7-math-'));
      assert.equal(items.length, 18);
      let totalQuestions = 0;
      for (const item of items) {
        assert.ok(item.content.title, `Missing title on ${item.id}`);
        assert.ok(item.content.learningObjective, `Missing learningObjective on ${item.id}`);
        assert.ok(item.content.explanation, `Missing explanation on ${item.id}`);
        assert.ok((item.content.outcomeMappings?.length || 0) > 0, `Missing outcomeMappings on ${item.id}`);
        assert.ok((item.content.workedExamples?.length || 0) > 0, `Missing workedExamples on ${item.id}`);
        assert.equal(item.content.practiceQuestions?.length, 3, `Expected 3 questions on ${item.id}`);
        for (const pq of item.content.practiceQuestions || []) {
          assert.ok(pq.prompt && pq.correctAnswer && pq.explanation && pq.difficulty);
          totalQuestions++;
        }
      }
      assert.equal(totalQuestions, 54);

      // Learner published repository returns 0 Grade 7 lessons
      const learnerPublished = await learnerRepo.listPublishedItems('LESSON', 'grade-7');
      assert.equal(learnerPublished.length, 0);

      // Anonymous REST client sees 0 rows under live staging RLS
      const anonRes = await fetch(`${stagingEnv.url}/rest/v1/content_review_items?select=id,status`, {
        headers: {
          apikey: stagingEnv.anonKey,
          Authorization: `Bearer ${stagingEnv.anonKey}`
        }
      });
      assert.equal(anonRes.status, 200);
      const anonRows = await anonRes.json();
      assert.ok(Array.isArray(anonRows) && anonRows.length === 0, 'Anon client saw non-empty rows!');
    });
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
