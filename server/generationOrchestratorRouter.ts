import express, { Request, Response, Router } from 'express';
import { requireContentReviewCapability } from './contentReviewAuth.js';
import {
  GenerationOrchestratorService,
  generationOrchestratorService
} from './generationOrchestratorService.js';
import { enforceGovernancePersistenceMode } from './governancePersistenceBridge.js';

function strParam(v: unknown): string {
  if (Array.isArray(v)) return String(v[0] ?? '');
  return typeof v === 'string' ? v : '';
}

export function createGenerationOrchestratorRouter(
  service: GenerationOrchestratorService = generationOrchestratorService
): Router {
  const router = express.Router();
  router.use(enforceGovernancePersistenceMode);

  // POST /api/admin/generation-jobs — Create a controlled generation job
  router.post('/', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = service.createJob(req.body || {}, actor);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.status(201).json({ success: true, job: result.data });
  });

  // GET /api/admin/generation-jobs — List all generation jobs
  router.get('/', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    return res.json({ jobs: service.listJobs() });
  });

  // GET /api/admin/generation-jobs/cost-ledger — Cost ledger & monthly totals
  router.get('/cost-ledger', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const jobId = strParam(req.query.jobId) || undefined;
    return res.json(service.getCostLedger(jobId));
  });

  // GET /api/admin/generation-jobs/:id — Inspect single job detail
  router.get('/:id', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const job = service.getJobDetail(strParam(req.params.id));
    if (!job) return res.status(404).json({ error: 'Generation job not found.' });
    return res.json({ job });
  });

  // POST /api/admin/generation-jobs/:id/run-batch — Run one controlled batch
  router.post('/:id/run-batch', async (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = await service.runNextBatch(strParam(req.params.id), actor);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.json({ success: true, job: result.data });
  });

  // POST /api/admin/generation-jobs/:id/pause
  router.post('/:id/pause', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = service.pauseJob(strParam(req.params.id), actor, req.body?.reason);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.json({ success: true, job: result.data });
  });

  // POST /api/admin/generation-jobs/:id/resume
  router.post('/:id/resume', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = service.resumeJob(strParam(req.params.id), actor);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.json({ success: true, job: result.data });
  });

  // POST /api/admin/generation-jobs/:id/retry-failed
  router.post('/:id/retry-failed', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = service.retryFailedUnits(strParam(req.params.id), actor);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.json({ success: true, job: result.data });
  });

  // POST /api/admin/generation-jobs/:id/cancel
  router.post('/:id/cancel', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'REVIEW');
    if (!actor) return;
    const result = service.cancelJob(strParam(req.params.id), actor, req.body?.reason);
    if (!result.ok) return res.status(result.statusCode).json({ error: result.error });
    return res.json({ success: true, job: result.data });
  });

  // GET /api/admin/generation-jobs/:id/logs — Structured observability logs
  router.get('/:id/logs', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    if (!service.getJobDetail(id)) return res.status(404).json({ error: 'Generation job not found.' });
    return res.json({ logs: service.getJobLogs(id) });
  });

  // GET /api/admin/generation-jobs/:id/checkpoints — Per-unit checkpoint history
  router.get('/:id/checkpoints', (req: Request, res: Response) => {
    const actor = requireContentReviewCapability(req, res, 'VIEW');
    if (!actor) return;
    const id = strParam(req.params.id);
    if (!service.getJobDetail(id)) return res.status(404).json({ error: 'Generation job not found.' });
    return res.json({ checkpoints: service.getJobCheckpoints(id) });
  });

  return router;
}
