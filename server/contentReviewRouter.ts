import express, { Request, Response, Router } from 'express';
import { requireContentReviewCapability } from './contentReviewAuth.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';
import { curriculumInventoryService } from './curriculumInventoryService.js';
import { curriculumFactoryDashboardService } from './curriculumFactoryDashboardService.js';
import { ContentItemType, ContentReviewItem, ContentReviewStatus } from '../src/types/contentReview.js';
import { isSupabaseConfigured } from '../src/services/supabaseClient.js';
import { supabaseServer } from './postgresStore.js';

/**
 * Guard-compliant Supabase persistence for an APPROVED + quality-checked QUESTION published via Content Review.
 * Respects Stage B guard_question_publication():
 *  1) Upserts row as REVIEW + VERIFIED (never INSERT as PUBLISHED)
 *  2) Updates row to PUBLISHED + VERIFIED so learners immediately see it via /api/curriculum/grade-missions
 */
export async function persistPublishedReviewQuestionToSupabase(
  item: ContentReviewItem,
  client: any = supabaseServer
): Promise<{ ok: boolean; error?: string }> {
  if (item.itemType !== 'QUESTION') return { ok: true };
  if (!client || typeof client.from !== 'function') return { ok: true };

  const opts = item.content?.options || {};
  const mappedOptions = Object.entries(opts).map(([key, text]) => ({
    id: key.toLowerCase(),
    text: String(text)
  }));
  const correctOptionId = item.content?.correct_option
    ? String(item.content.correct_option).trim().toLowerCase()
    : null;

  const baseRow = {
    id: item.id,
    grade_id: item.gradeId,
    sub_strand_id: item.topicId,
    type: 'MULTIPLE_CHOICE',
    prompt: item.content?.prompt || '',
    options: mappedOptions,
    correct_option_id: correctOptionId,
    explanation: item.content?.explanation || '',
    difficulty: item.difficulty || 'MEDIUM',
    content_status: 'REVIEW',
    verification_status: 'VERIFIED',
    source_reference: item.provenance?.source_ids?.[0] || 'ADMIN_CONTENT_REVIEW'
  };

  const { error: upsertErr } = await client
    .from('questions')
    .upsert(baseRow, { onConflict: 'id' });
  if (upsertErr) {
    return { ok: false, error: `Failed to stage verified question in Supabase: ${upsertErr.message}` };
  }

  const { error: pubErr } = await client
    .from('questions')
    .update({
      content_status: 'PUBLISHED',
      verification_status: 'VERIFIED',
      updated_at: new Date().toISOString()
    })
    .eq('id', item.id);
  if (pubErr) {
    return { ok: false, error: `Failed to publish verified question in Supabase: ${pubErr.message}` };
  }

  return { ok: true };
}

function strParam(v: unknown): string {
  if (Array.isArray(v)) return String(v[0] ?? '');
  return typeof v === 'string' ? v : '';
}

export function createContentReviewRouter(service: ContentReviewService = contentReviewService): Router {
  const router = express.Router();

  // GET /api/admin/content-review/overview
  router.get('/overview', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    return res.json({
      actor,
      overview: service.getOverview()
    });
  });

  // GET /api/admin/content-review/items
  router.get('/items', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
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
  router.get('/items/:id', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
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
  router.post('/items/:id/approve', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    const id = strParam(req.params.id);
    const { note } = req.body || {};
    const result = service.approveItem(id, actor, note);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    if (result.data && isSupabaseConfigured() && supabaseServer) {
      const nowIso = new Date().toISOString();
      if (result.data.itemType === 'QUESTION') {
        await supabaseServer
          .from('questions')
          .update({ verification_status: 'VERIFIED', updated_at: nowIso })
          .eq('id', id);
      } else if (result.data.itemType === 'LESSON') {
        await supabaseServer
          .from('lessons')
          .update({ verification_status: 'VERIFIED', updated_at: nowIso })
          .eq('id', id);
      }
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/bulk-approve (requires explicit admin confirmation)
  router.post('/bulk-approve', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    const { itemIds, confirmBulkApproval, note } = req.body || {};
    const result = service.bulkApproveItems(itemIds, actor, confirmBulkApproval === true, note);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    if (result.data && result.data.approvedIds.length > 0 && isSupabaseConfigured() && supabaseServer) {
      const nowIso = new Date().toISOString();
      const approvedQuestionIds: string[] = [];
      const approvedLessonIds: string[] = [];
      for (const id of result.data.approvedIds) {
        const detail = service.getItemDetail(id);
        if (detail?.item.itemType === 'LESSON') approvedLessonIds.push(id);
        else approvedQuestionIds.push(id);
      }
      if (approvedQuestionIds.length > 0) {
        await supabaseServer
          .from('questions')
          .update({ verification_status: 'VERIFIED', updated_at: nowIso })
          .in('id', approvedQuestionIds);
      }
      if (approvedLessonIds.length > 0) {
        await supabaseServer
          .from('lessons')
          .update({ verification_status: 'VERIFIED', updated_at: nowIso })
          .in('id', approvedLessonIds);
      }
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
  router.post('/items/:id/publish', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'PUBLISH');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    const id = strParam(req.params.id);
    const result = service.publishItem(id, actor);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    if (result.data && isSupabaseConfigured() && supabaseServer) {
      if (result.data.itemType === 'QUESTION') {
        const persisted = await persistPublishedReviewQuestionToSupabase(result.data);
        if (!persisted.ok) {
          service.unpublishItem(id, actor, `Automatic rollback: ${persisted.error}`);
          return res.status(500).json({ error: persisted.error || 'Failed to persist published question to database.' });
        }
      } else if (result.data.itemType === 'LESSON') {
        const { error } = await supabaseServer
          .from('lessons')
          .update({
            content_status: 'PUBLISHED',
            verification_status: 'VERIFIED',
            updated_at: new Date().toISOString()
          })
          .eq('id', id);
        if (error) {
          service.unpublishItem(id, actor, `Automatic rollback: ${error.message}`);
          return res.status(500).json({ error: error.message || 'Failed to persist published lesson to database.' });
        }
      }
    }
    return res.json({ success: true, item: result.data });
  });

  // POST /api/admin/content-review/bulk-publish (APPROVED items only; requires explicit admin confirmation)
  router.post('/bulk-publish', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'PUBLISH');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    const { itemIds, confirmBulkPublish } = req.body || {};
    const result = service.bulkPublishItems(itemIds, actor, confirmBulkPublish === true);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    const persistedIds: string[] = [];
    const blocked = [...(result.data?.blocked || [])];

    if (result.data && result.data.publishedIds.length > 0 && isSupabaseConfigured() && supabaseServer) {
      const nowIso = new Date().toISOString();
      for (const id of result.data.publishedIds) {
        const detail = service.getItemDetail(id);
        if (!detail) continue;
        if (detail.item.itemType === 'QUESTION') {
          const persisted = await persistPublishedReviewQuestionToSupabase(detail.item);
          if (!persisted.ok) {
            service.unpublishItem(id, actor, `Automatic rollback: ${persisted.error}`);
            blocked.push({ id, reason: persisted.error || 'Database persist failed' });
          } else {
            persistedIds.push(id);
          }
        } else if (detail.item.itemType === 'LESSON') {
          const { error } = await supabaseServer
            .from('lessons')
            .update({ content_status: 'PUBLISHED', verification_status: 'VERIFIED', updated_at: nowIso })
            .eq('id', id);
          if (error) {
            service.unpublishItem(id, actor, `Automatic rollback: ${error.message}`);
            blocked.push({ id, reason: error.message || 'Database persist failed' });
          } else {
            persistedIds.push(id);
          }
        }
      }
      return res.json({ success: true, publishedIds: persistedIds, blocked });
    }
    return res.json({ success: true, publishedIds: result.data?.publishedIds || [], blocked });
  });

  // POST /api/admin/content-review/items/:id/unpublish
  router.post('/items/:id/unpublish', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'UNPUBLISH');
    if (!actor) return;
    await service.hydrateFromSupabase(supabaseServer);
    const id = strParam(req.params.id);
    const { reason } = req.body || {};
    const result = service.unpublishItem(id, actor, reason);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    if (result.data && isSupabaseConfigured() && supabaseServer) {
      const nowIso = new Date().toISOString();
      if (result.data.itemType === 'QUESTION') {
        await supabaseServer
          .from('questions')
          .update({ content_status: 'DRAFT', updated_at: nowIso })
          .eq('id', id);
      } else if (result.data.itemType === 'LESSON') {
        await supabaseServer
          .from('lessons')
          .update({ content_status: 'DRAFT', updated_at: nowIso })
          .eq('id', id);
      }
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
