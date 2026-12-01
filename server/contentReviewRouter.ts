import express, { Request, Response, Router } from 'express';
import { requireContentReviewCapability } from './contentReviewAuth.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';
import { curriculumInventoryService } from './curriculumInventoryService.js';
import { curriculumFactoryDashboardService } from './curriculumFactoryDashboardService.js';
import { ContentItemType, ContentReviewStatus } from '../src/types/contentReview.js';
import {
  enforceGovernancePersistenceMode,
  getGovernancePostgresRepositories
} from './governancePersistenceBridge.js';
import { GovernancePersistenceError } from './postgresGovernanceRepository.js';
import { PostgresContentReviewWorkflow } from './postgresContentReviewWorkflow.js';

function strParam(v: unknown): string {
  if (Array.isArray(v)) return String(v[0] ?? '');
  return typeof v === 'string' ? v : '';
}

function handleRouterError(res: Response, err: unknown, fallbackMessage: string) {
  // Always log full diagnostics server-side; NEVER expose raw SQL, constraint names,
  // table names, credentials, or internal driver strings to HTTP callers.
  console.error('[content-review]', fallbackMessage, err);
  if (err instanceof GovernancePersistenceError) {
    const safeMessage =
      err.httpStatus === 403
        ? 'Access denied by governance policy.'
        : err.httpStatus === 409
          ? 'Conflict: this content item was modified concurrently or is already published.'
          : err.httpStatus === 400
            ? 'Governance validation failed for this operation.'
            : fallbackMessage;
    return res.status(err.httpStatus).json({ error: safeMessage, code: err.code });
  }
  return res.status(500).json({ error: fallbackMessage });
}

export function createContentReviewRouter(
  service?: ContentReviewService,
  explicitPgWorkflow?: PostgresContentReviewWorkflow
): Router {
  const router = express.Router();
  const useInjectedMemoryService = Boolean(service) && !explicitPgWorkflow;
  const fallbackService = service || contentReviewService;

  const resolvePgWorkflow = (): PostgresContentReviewWorkflow | null => {
    if (explicitPgWorkflow) return explicitPgWorkflow;
    if (useInjectedMemoryService) return null;
    const bundle = getGovernancePostgresRepositories(process.env);
    if (bundle.mode === 'POSTGRES' && bundle.contentReview) {
      return new PostgresContentReviewWorkflow(bundle.contentReview);
    }
    return null;
  };

  router.use(enforceGovernancePersistenceMode);
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
  });

  // GET /api/admin/content-review/overview
  router.get('/overview', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    try {
      const pg = resolvePgWorkflow();
      const overview = pg ? await pg.getOverview() : fallbackService.getOverview();
      return res.json({ actor, overview });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load content review overview.');
    }
  });

  // GET /api/admin/content-review/items
  router.get('/items', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const filters = {
      gradeId: strParam(req.query.gradeId) || undefined,
      learningArea: strParam(req.query.learningArea) || undefined,
      strand: strParam(req.query.strand) || undefined,
      subStrand: strParam(req.query.subStrand) || undefined,
      wave: strParam(req.query.wave) || undefined,
      batchId: strParam(req.query.batchId) || undefined,
      status: (strParam(req.query.status) as ContentReviewStatus | 'ALL') || undefined,
      itemType: (strParam(req.query.itemType) as ContentItemType | 'ALL') || undefined,
      scopeStatus: (strParam(req.query.scopeStatus) as 'CROSS_REFERENCED_SCOPE' | 'UNVERIFIED' | 'ALL') || undefined,
      search: strParam(req.query.search) || undefined
    };
    try {
      const pg = resolvePgWorkflow();
      const items = pg ? await pg.listItems(filters) : fallbackService.listItems(filters);
      return res.json({ items, total: items.length });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to list content review items.');
    }
  });

  // GET /api/admin/content-review/items/:id
  router.get('/items/:id', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    try {
      const pg = resolvePgWorkflow();
      const detail = pg ? await pg.getItemDetail(id) : fallbackService.getItemDetail(id);
      if (!detail) {
        return res.status(404).json({ error: 'Content item not found.' });
      }
      return res.json(detail);
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load content review item detail.');
    }
  });

  // GET /api/admin/content-review/audit-logs
  router.get('/audit-logs', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
    try {
      const pg = resolvePgWorkflow();
      const logs = pg ? await pg.getAllAuditLogs(limit) : fallbackService.getAllAuditLogs(limit);
      return res.json({ logs });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load content review audit logs.');
    }
  });

  // GET /api/admin/content-review/inventory (Grades 1-9 Curriculum Inventory — live Postgres when active)
  router.get('/inventory', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const filters = {
      gradeId: strParam(req.query.gradeId) || undefined,
      learningAreaCode: strParam(req.query.learningAreaCode) || undefined,
      verificationStatus: strParam(req.query.verificationStatus) || undefined,
      track: strParam(req.query.track) || undefined
    };
    try {
      const bundle = !useInjectedMemoryService ? getGovernancePostgresRepositories(process.env) : null;
      if (bundle?.mode === 'POSTGRES' && bundle.curriculumInventory) {
        const records = await bundle.curriculumInventory.listInventoryRecords(filters);
        return res.json({
          generated_at: new Date().toISOString(),
          total_records: records.length,
          grade_summary: {},
          records
        });
      }
      return res.json(curriculumInventoryService.getInventory(filters));
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load curriculum inventory.');
    }
  });

  // GET /api/admin/content-review/acquisition-queue (Missing/Blocked KICD Documents — live Postgres when active)
  router.get('/acquisition-queue', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const gradeId = strParam(req.query.gradeId) || undefined;
    const priority = strParam(req.query.priority) || undefined;
    const blockerStatus = strParam(req.query.blockerStatus) || undefined;
    try {
      const bundle = !useInjectedMemoryService ? getGovernancePostgresRepositories(process.env) : null;
      if (bundle?.mode === 'POSTGRES' && bundle.curriculumInventory) {
        let items = await bundle.curriculumInventory.listAcquisitionQueue(gradeId);
        if (priority && priority !== 'ALL') items = items.filter(i => i.priority === priority);
        if (blockerStatus && blockerStatus !== 'ALL') items = items.filter(i => i.blocker_status === blockerStatus);
        return res.json({
          generated_at: new Date().toISOString(),
          total_items: items.length,
          high_priority_count: items.filter(i => i.priority === 'HIGH').length,
          grade_9_missing_or_broken: items.filter(
            i => i.grade_id === 'grade-9' && (i.blocker_status === 'MISSING_FROM_KICD_G9_PORTAL' || i.blocker_status === 'FAILED_HTTP_404')
          ),
          items
        });
      }
      return res.json(
        curriculumInventoryService.getAcquisitionQueue({ gradeId, priority, blockerStatus })
      );
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load curriculum acquisition queue.');
    }
  });

  // GET /api/admin/content-review/factory-dashboard (Grades 1-9 Overview, Explorer & Completeness — live Postgres when active)
  router.get('/factory-dashboard', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const gradeId = strParam(req.query.gradeId) || undefined;
    const learningAreaCode = strParam(req.query.learningAreaCode) || undefined;
    try {
      const pg = resolvePgWorkflow();
      const bundle = !useInjectedMemoryService ? getGovernancePostgresRepositories(process.env) : null;
      if (pg && bundle?.mode === 'POSTGRES' && bundle.curriculumInventory) {
        const [records, queueItems, reviewItems] = await Promise.all([
          bundle.curriculumInventory.listInventoryRecords({
            gradeId,
            learningAreaCode,
            track: 'REGULAR'
          }),
          bundle.curriculumInventory.listAcquisitionQueue(gradeId),
          pg.listItems({ gradeId })
        ]);
        return res.json(
          curriculumFactoryDashboardService.buildDashboardFromData(
            records,
            queueItems.filter(q => q.blocker_status !== 'RESOLVED').length,
            reviewItems
          )
        );
      }
      return res.json(
        curriculumFactoryDashboardService.getDashboard({ gradeId, learningAreaCode })
      );
    } catch (err) {
      return handleRouterError(res, err, 'Failed to load curriculum factory dashboard.');
    }
  });

  // POST /api/admin/content-review/ingest (super_admin only)
  router.post('/ingest', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'INGEST');
    if (!actor) return;
    const summary = fallbackService.seedFromGeneratedPipelineFiles(actor);
    return res.json({ success: true, ...summary });
  });

  // PUT /api/admin/content-review/items/:id (edit before approval)
  router.put('/items/:id', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'EDIT');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { content, reason } = req.body || {};
    if (!content || typeof content !== 'object') {
      return res.status(400).json({ error: 'Content payload object is required.' });
    }
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.editItem(id, content, actor, reason)
        : fallbackService.editItem(id, content, actor, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to edit content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/approve
  router.post('/items/:id/approve', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { note } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.approveItem(id, actor, note)
        : fallbackService.approveItem(id, actor, note);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to approve content item.');
    }
  });

  // POST /api/admin/content-review/bulk-approve (requires explicit admin confirmation)
  router.post('/bulk-approve', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const { itemIds, confirmBulkApproval, note } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.bulkApproveItems(itemIds, actor, confirmBulkApproval === true, note)
        : fallbackService.bulkApproveItems(itemIds, actor, confirmBulkApproval === true, note);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, ...result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to bulk approve content items.');
    }
  });

  // POST /api/admin/content-review/bulk-reject (requires explicit admin confirmation + meaningful reason)
  router.post('/bulk-reject', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const { itemIds, confirmBulkRejection, reason } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.bulkRejectItems(itemIds, actor, confirmBulkRejection === true, reason)
        : fallbackService.bulkRejectItems(itemIds, actor, confirmBulkRejection === true, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, ...result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to bulk reject content items.');
    }
  });

  // POST /api/admin/content-review/items/:id/reject
  router.post('/items/:id/reject', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.rejectItem(id, actor, reason)
        : fallbackService.rejectItem(id, actor, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to reject content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/request-revision
  router.post('/items/:id/request-revision', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { feedback } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.requestRevision(id, actor, feedback)
        : await fallbackService.requestRevision(id, actor, feedback);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err: any) {
      return handleRouterError(res, err, 'Revision generation failed. Please try again.');
    }
  });

  // POST /api/admin/content-review/items/:id/request-correction (holds item in REVISION_REQUIRED until corrected & resubmitted)
  router.post('/items/:id/request-correction', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { feedback } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      if (!pg) {
        return res.status(501).json({ error: 'Correction hold workflow requires PostgreSQL governance mode.' });
      }
      const result = await pg.requestCorrection(id, actor, feedback);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to request content correction.');
    }
  });

  // POST /api/admin/content-review/items/:id/resubmit (transitions REVISION_REQUIRED -> PENDING_ADMIN_REVIEW after correction)
  router.post('/items/:id/resubmit', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'EDIT');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { content, note } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      if (!pg) {
        return res.status(501).json({ error: 'Resubmission workflow requires PostgreSQL governance mode.' });
      }
      const result = await pg.resubmitItem(id, actor, content, note);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to resubmit content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/publish (separate from approve)
  router.post('/items/:id/publish', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'PUBLISH');
    if (!actor) return;
    const id = strParam(req.params.id);
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.publishItem(id, actor)
        : fallbackService.publishItem(id, actor);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to publish content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/unpublish
  router.post('/items/:id/unpublish', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'UNPUBLISH');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.unpublishItem(id, actor, reason)
        : fallbackService.unpublishItem(id, actor, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to unpublish content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/rollback (super_admin only)
  router.post('/items/:id/rollback', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'ROLLBACK');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { targetVersion, reason } = req.body || {};
    const parsedVersion = Number(targetVersion);
    if (!Number.isInteger(parsedVersion) || parsedVersion < 1) {
      return res.status(400).json({ error: 'A valid targetVersion integer >= 1 is required.' });
    }
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.rollbackItem(id, parsedVersion, actor, reason)
        : fallbackService.rollbackItem(id, parsedVersion, actor, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to roll back content item.');
    }
  });

  // POST /api/admin/content-review/items/:id/archive
  router.post('/items/:id/archive', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    try {
      const pg = resolvePgWorkflow();
      const result = pg
        ? await pg.archiveItem(id, actor, reason)
        : fallbackService.archiveItem(id, actor, reason);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err) {
      return handleRouterError(res, err, 'Failed to archive content item.');
    }
  });

  return router;
}
