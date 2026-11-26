import express, { Request, Response, Router } from 'express';
import { requireContentReviewCapability } from './contentReviewAuth.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';
import { curriculumInventoryService } from './curriculumInventoryService.js';
import { curriculumFactoryDashboardService } from './curriculumFactoryDashboardService.js';
import { ContentItemType, ContentReviewStatus } from '../src/types/contentReview.js';
import { enforceGovernancePersistenceMode } from './governancePersistenceBridge.js';

function strParam(v: unknown): string {
  if (Array.isArray(v)) return String(v[0] ?? '');
  return typeof v === 'string' ? v : '';
}

export function createContentReviewRouter(service: ContentReviewService = contentReviewService): Router {
  const router = express.Router();
  router.use(enforceGovernancePersistenceMode);

  // GET /api/admin/content-review/overview
  router.get('/overview', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    return res.json({
      actor,
      overview: service.getOverview()
    });
  });

  // GET /api/admin/content-review/items
  router.get('/items', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const items = service.listItems({
      gradeId: strParam(req.query.gradeId) || undefined,
      learningArea: strParam(req.query.learningArea) || undefined,
      strand: strParam(req.query.strand) || undefined,
      subStrand: strParam(req.query.subStrand) || undefined,
      status: (strParam(req.query.status) as ContentReviewStatus | 'ALL') || undefined,
      itemType: (strParam(req.query.itemType) as ContentItemType | 'ALL') || undefined,
      scopeStatus: (strParam(req.query.scopeStatus) as 'CROSS_REFERENCED_SCOPE' | 'UNVERIFIED' | 'ALL') || undefined,
      search: strParam(req.query.search) || undefined
    });
    return res.json({ items, total: items.length });
  });

  // GET /api/admin/content-review/items/:id
  router.get('/items/:id', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const detail = service.getItemDetail(id);
    if (!detail) {
      return res.status(404).json({ error: 'Content item not found.' });
    }
    return res.json(detail);
  });

  // GET /api/admin/content-review/audit-logs
  router.get('/audit-logs', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
    return res.json({ logs: service.getAllAuditLogs(limit) });
  });

  // GET /api/admin/content-review/inventory (Phase 1 Grades 1-9 Curriculum Inventory)
  router.get('/inventory', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    return res.json(
      curriculumInventoryService.getInventory({
        gradeId: strParam(req.query.gradeId) || undefined,
        learningAreaCode: strParam(req.query.learningAreaCode) || undefined,
        verificationStatus: strParam(req.query.verificationStatus) || undefined,
        track: strParam(req.query.track) || undefined
      })
    );
  });

  // GET /api/admin/content-review/acquisition-queue (Missing/Blocked KICD Documents)
  router.get('/acquisition-queue', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    return res.json(
      curriculumInventoryService.getAcquisitionQueue({
        gradeId: strParam(req.query.gradeId) || undefined,
        priority: strParam(req.query.priority) || undefined,
        blockerStatus: strParam(req.query.blockerStatus) || undefined
      })
    );
  });

  // GET /api/admin/content-review/factory-dashboard (Phase D Overview, Explorer & Completeness)
  router.get('/factory-dashboard', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    return res.json(
      curriculumFactoryDashboardService.getDashboard({
        gradeId: strParam(req.query.gradeId) || undefined,
        learningAreaCode: strParam(req.query.learningAreaCode) || undefined
      })
    );
  });

  // POST /api/admin/content-review/ingest (super_admin only)
  router.post('/ingest', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'INGEST');
    if (!actor) return;
    const summary = service.seedFromGeneratedPipelineFiles(actor);
    return res.json({ success: true, ...summary });
  });

  // PUT /api/admin/content-review/items/:id (edit before approval)
  router.put('/items/:id', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'EDIT');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { content, reason } = req.body || {};
    if (!content || typeof content !== 'object') {
      return res.status(400).json({ error: 'Content payload object is required.' });
    }
    const result = service.editItem(id, content, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/items/:id/approve
  router.post('/items/:id/approve', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { note } = req.body || {};
    const result = service.approveItem(id, actor, note);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/bulk-approve (requires explicit admin confirmation)
  router.post('/bulk-approve', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const { itemIds, confirmBulkApproval, note } = req.body || {};
    const result = service.bulkApproveItems(itemIds, actor, confirmBulkApproval === true, note);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, ...result.data });
  });

  // POST /api/admin/content-review/items/:id/reject
  router.post('/items/:id/reject', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    const result = service.rejectItem(id, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/items/:id/request-revision
  router.post('/items/:id/request-revision', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { feedback } = req.body || {};
    try {
      const result = await service.requestRevision(id, actor, feedback);
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      return res.json({ success: true, item: result.data });
    } catch (err: any) {
      console.error('[content-review] request-revision failed:', err);
      return res.status(500).json({ error: 'Revision generation failed. Please try again.' });
    }
  });

  // POST /api/admin/content-review/items/:id/publish (separate from approve)
  router.post('/items/:id/publish', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'PUBLISH');
    if (!actor) return;
    const id = strParam(req.params.id);
    const result = service.publishItem(id, actor);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/items/:id/unpublish
  router.post('/items/:id/unpublish', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'UNPUBLISH');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    const result = service.unpublishItem(id, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/items/:id/rollback (super_admin only)
  router.post('/items/:id/rollback', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'ROLLBACK');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { targetVersion, reason } = req.body || {};
    const parsedVersion = Number(targetVersion);
    if (!Number.isInteger(parsedVersion) || parsedVersion < 1) {
      return res.status(400).json({ error: 'A valid targetVersion integer >= 1 is required.' });
    }
    const result = service.rollbackItem(id, parsedVersion, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/items/:id/archive
  router.post('/items/:id/archive', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    const result = service.archiveItem(id, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.json({ success: true, item: result.data });
  });

  return router;
}
