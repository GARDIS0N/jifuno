/**
 * Jifuno Command Center — Operations API Router (/api/ops/*)
 *
 * Security & Integrity Guarantees:
 * - Every endpoint enforces server-side authentication + team role verification.
 * - Dedicated rate limiter (60 req/min per operator/IP).
 * - Never fabricates statistics or returns mock production data.
 * - Explicitly reports `availability: 'connected' | 'partial' | 'unavailable'`
 *   when upstream tables or services are not yet connected.
 * - Never exposes secrets, service keys, payment credentials, or raw env vars.
 */

import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createRateLimiter } from '../rateLimiter.js';
import { monitoringService } from '../monitoring.js';
import { isSupabaseConfigured } from '../../src/services/supabaseClient.js';
import {
  ALL_OPS_ROLES,
  maskEmail,
  maskPhone,
  requireOpsRole,
  type OpsSessionContext,
} from './opsAuth.js';
import {
  createApprovalProposal,
  decideApprovalProposal,
  executeApprovedProposal,
  getLocalAuditEntries,
  listApprovalProposals,
  recordOpsAudit,
  SAFE_RUNBOOK_ACTIONS,
} from './opsApprovals.js';
import {
  acknowledgeAlert,
  createIncident,
  getAlertAcknowledgement,
  listIncidents,
  updateIncidentStatus,
} from './opsIncidents.js';
import { opsExecutionEngine } from './opsExecutionEngine.js';

export const opsRouter = express.Router();

const opsRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Operations API rate limit exceeded. Please wait before retrying.',
});

opsRouter.use(opsRateLimiter);

function getSession(req: Request): OpsSessionContext {
  return req.opsSession!;
}

// -----------------------------------------------------------------------------
// 1. GET /api/ops/session — Verify team membership & return operator context
// -----------------------------------------------------------------------------
opsRouter.get('/session', requireOpsRole(ALL_OPS_ROLES), (req: Request, res: Response) => {
  const session = getSession(req);
  return res.json({
    authenticated: true,
    user: {
      id: session.userId,
      email: session.email,
      displayName: session.displayName,
      role: session.role,
      rawDbRole: session.rawDbRole,
    },
    permissions: session.permissions,
    serverTime: new Date().toISOString(),
  });
});

// -----------------------------------------------------------------------------
// 2. GET /api/ops/overview — Operational snapshot (strictly real or unavailable)
// -----------------------------------------------------------------------------
opsRouter.get('/overview', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const metrics = monitoringService.getMetrics();
  const approvalsResult = await listApprovalProposals(session);
  const pendingApprovals = approvalsResult.items.filter((p) => p.approvalStatus === 'pending').length;

  let dbStatus: 'connected' | 'degraded' | 'unavailable' = 'unavailable';
  let dbLatencyMs: number | null = null;
  let overviewData: Record<string, any> | null = null;
  let overviewAvailability: 'connected' | 'unavailable' = 'unavailable';
  let overviewNote = 'Supabase admin_get_overview RPC is not connected in this environment.';

  if (session.supabaseClient) {
    try {
      const start = Date.now();
      const { data, error } = await session.supabaseClient.rpc('admin_get_overview');
      dbLatencyMs = Date.now() - start;
      if (!error && data && typeof data === 'object') {
        dbStatus = 'connected';
        overviewData = data as Record<string, any>;
        overviewAvailability = 'connected';
        overviewNote = 'Live metrics from Supabase admin_get_overview RPC.';
      } else {
        dbStatus = 'degraded';
        overviewNote = 'Unable to query admin_get_overview RPC under current session.';
      }
    } catch {
      dbStatus = 'unavailable';
      overviewNote = 'Database RPC request failed.';
    }
  }

  const criticalAlertsCount =
    (metrics.slidingWindow.serverErrors >= 5 ? 1 : 0) +
    (dbStatus === 'degraded' ? 1 : 0);

  const platformStatus: 'operational' | 'degraded' | 'unavailable' =
    dbStatus === 'connected' && metrics.slidingWindow.serverErrors < 5
      ? 'operational'
      : dbStatus === 'unavailable' && !isSupabaseConfigured()
        ? 'unavailable'
        : 'degraded';

  return res.json({
    timestamp: new Date().toISOString(),
    availability: overviewAvailability === 'connected' ? 'connected' : 'partial',
    platformStatus,
    authStatus: {
      status: 'verified',
      provider: 'supabase_auth',
      operatorRole: session.role,
    },
    databaseStatus: {
      status: dbStatus,
      latencyMs: dbLatencyMs,
    },
    learners: overviewData
      ? {
          availability: 'connected',
          activeToday: Number(overviewData.dau ?? 0),
          active7d: Number(overviewData.wau ?? 0),
          active30d: Number(overviewData.mau ?? 0),
          totalRegistered: Number(overviewData.learners ?? 0),
          totalParents: Number(overviewData.parents ?? 0),
          d1RetentionPct: overviewData.d1_retention_pct ?? null,
          d7RetentionPct: overviewData.d7_retention_pct ?? null,
        }
      : {
          availability: 'unavailable',
          reason: overviewNote,
          activeToday: null,
          active7d: null,
          active30d: null,
          totalRegistered: null,
          totalParents: null,
          d1RetentionPct: null,
          d7RetentionPct: null,
        },
    apiErrors: {
      availability: 'connected',
      windowSeconds: metrics.slidingWindow.windowSeconds,
      windowRequests: metrics.slidingWindow.requests,
      serverErrors5xx: metrics.slidingWindow.serverErrors,
      errorRatePct: metrics.slidingWindow.errorRatePct,
      avgLatencyMs: metrics.slidingWindow.avgLatencyMs,
      lifetime4xx: metrics.statusCounts['4xx'],
      lifetime5xx: metrics.statusCounts['5xx'],
    },
    alerts: {
      criticalCount: criticalAlertsCount,
      openReports: overviewData ? Number(overviewData.open_reports ?? 0) : null,
      failedPayments7d: overviewData ? Number(overviewData.failed_payments_7d ?? 0) : null,
    },
    approvals: {
      pendingCount: pendingApprovals,
      totalCount: approvalsResult.items.length,
      persistence: approvalsResult.persistence,
    },
  });
});

// -----------------------------------------------------------------------------
// 3. GET /api/ops/health — Live system health & service diagnostics
// -----------------------------------------------------------------------------
opsRouter.get('/health', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const metrics = monitoringService.getMetrics();

  let dbStatus: 'connected' | 'degraded' | 'unavailable' = 'unavailable';
  let dbLatencyMs: number | null = null;
  let systemHealthRecord: Record<string, unknown> | null = null;

  if (session.supabaseClient) {
    try {
      const start = Date.now();
      const { error } = await session.supabaseClient.from('questions').select('id').limit(1);
      dbLatencyMs = Date.now() - start;
      dbStatus = error ? 'degraded' : 'connected';

      const { data: sysHealth } = await session.supabaseClient.rpc('get_system_health');
      if (sysHealth && typeof sysHealth === 'object') {
        systemHealthRecord = sysHealth as Record<string, unknown>;
      }
    } catch {
      dbStatus = 'unavailable';
    }
  }

  return res.json({
    timestamp: new Date().toISOString(),
    availability: dbStatus === 'connected' ? 'connected' : 'partial',
    service: 'jifuno-ops-api',
    runtime: {
      nodeEnv: process.env.NODE_ENV || 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      memory: metrics.memory,
    },
    services: {
      api: {
        status: metrics.slidingWindow.serverErrors >= 5 ? 'degraded' : 'operational',
        avgLatencyMs: metrics.slidingWindow.avgLatencyMs,
        errorRatePct: metrics.slidingWindow.errorRatePct,
        requestsInWindow: metrics.slidingWindow.requests,
      },
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      authentication: {
        status: isSupabaseConfigured() ? 'operational' : 'unavailable',
        provider: 'supabase_auth',
      },
    },
    supabaseSystemHealth: systemHealthRecord,
  });
});

// -----------------------------------------------------------------------------
// 4. GET /api/ops/alerts — Operational alerts & open learner problem reports
// -----------------------------------------------------------------------------
opsRouter.get('/alerts', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const metrics = monitoringService.getMetrics();
  const alerts: Array<{
    id: string;
    severity: 'info' | 'warning' | 'error' | 'critical';
    service: string;
    title: string;
    message: string;
    status: string;
    source: string;
    createdAt: string;
  }> = [];

  // Live runtime error-spike alert (real telemetry from MonitoringService)
  if (metrics.slidingWindow.serverErrors >= 5) {
    alerts.push({
      id: 'runtime-5xx-spike',
      severity: 'critical',
      service: 'jifuno-api',
      title: 'High HTTP 5xx Error Rate Detected',
      message: `${metrics.slidingWindow.serverErrors} server errors observed in the last ${metrics.slidingWindow.windowSeconds}s (${metrics.slidingWindow.errorRatePct}%).`,
      status: 'open',
      source: 'runtime-monitoring',
      createdAt: new Date().toISOString(),
    });
  }

  let dbConnected = false;
  let openReports: Array<Record<string, unknown>> = [];

  if (session.supabaseClient) {
    // Check ops_alerts table if provisioned
    try {
      const { data: opsAlerts, error } = await session.supabaseClient
        .from('ops_alerts')
        .select('id, severity, service, title, message, status, source, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (!error && Array.isArray(opsAlerts)) {
        dbConnected = true;
        for (const row of opsAlerts) {
          alerts.push({
            id: String(row.id),
            severity: row.severity,
            service: String(row.service),
            title: String(row.title),
            message: String(row.message),
            status: String(row.status),
            source: String(row.source),
            createdAt: String(row.created_at),
          });
        }
      }
    } catch {
      // ops_alerts table is a Phase 2 additive table
    }

    // Check existing open problem reports RPC
    try {
      const { data: reports, error } = await session.supabaseClient.rpc('get_admin_open_reports');
      if (!error && Array.isArray(reports)) {
        dbConnected = true;
        openReports = reports.slice(0, 25).map((r: any) => ({
          reportId: String(r.report_id),
          questionId: String(r.question_id),
          note: String(r.note || ''),
          status: String(r.status || 'OPEN'),
          createdAt: String(r.created_at),
        }));
      }
    } catch {
      // Non-fatal
    }
  }

  return res.json({
    timestamp: new Date().toISOString(),
    availability: dbConnected ? 'connected' : 'partial',
    note: dbConnected
      ? 'Connected to live operational alerts and open problem reports.'
      : 'Persistent ops_alerts table is not yet connected; showing runtime API monitoring alerts only.',
    items: alerts.map((a) => {
      const ack = getAlertAcknowledgement(a.id);
      return ack
        ? { ...a, status: 'acknowledged', acknowledgedBy: ack.acknowledgedBy, acknowledgedAt: ack.acknowledgedAt }
        : a;
    }),
    openProblemReports: openReports,
  });
});

opsRouter.post(
  '/alerts/:id/acknowledge',
  requireOpsRole(['super_admin', 'admin', 'developer', 'support']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await acknowledgeAlert(session, id);
    return res.json(result);
  }
);

// -----------------------------------------------------------------------------
// 5. GET / POST / PATCH /api/ops/incidents — Incident management feed
// -----------------------------------------------------------------------------
opsRouter.get('/incidents', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const result = await listIncidents(session);

  return res.json({
    timestamp: new Date().toISOString(),
    availability: result.availability,
    persistence: result.persistence,
    note:
      result.persistence === 'supabase'
        ? 'Connected to public.ops_incidents.'
        : 'Incidents store (public.ops_incidents) is not yet provisioned; incidents logged here are stored ephemerally in process memory.',
    items: result.items,
  });
});

opsRouter.post(
  '/incidents',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await createIncident(session, {
      title: body.title,
      summary: body.summary,
      severity: body.severity,
      affectedService: body.affectedService,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(201).json({ incident: result.incident, persistence: result.persistence });
  }
);

opsRouter.patch(
  '/incidents/:id',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await updateIncidentStatus(session, id, body.status);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.json({ incident: result.incident });
  }
);

// -----------------------------------------------------------------------------
// 6. GET /api/ops/learners — Role-gated learner lookup with PII minimization
// -----------------------------------------------------------------------------
opsRouter.get(
  '/learners',
  requireOpsRole(['super_admin', 'admin', 'support']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const limitRaw = Number(req.query.limit ?? 20);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.round(limitRaw), 1), 50) : 20;

    if (!session.supabaseClient) {
      return res.json({
        timestamp: new Date().toISOString(),
        availability: 'unavailable',
        note: 'Supabase database connection is not configured for learner queries.',
        query,
        items: [],
      });
    }

    if (query.length > 0 && query.length < 3) {
      return res.status(400).json({
        error: 'Search query must be at least 3 characters.',
        code: 'INVALID_QUERY',
      });
    }

    if (query.length >= 3) {
      try {
        const { data, error } = await session.supabaseClient.rpc('admin_search_users', {
          p_query: query,
          p_limit: limit,
        });

        if (error) {
          return res.json({
            timestamp: new Date().toISOString(),
            availability: 'unavailable',
            note: 'Learner search RPC (admin_search_users) returned an authorization or availability error.',
            query,
            items: [],
          });
        }

        await recordOpsAudit(session, 'ops.learners.search', 'profiles', null, {
          queryLength: query.length,
          resultCount: Array.isArray(data) ? data.length : 0,
        });

        const items = (Array.isArray(data) ? data : []).map((row: any) => ({
          userId: String(row.user_id),
          role: String(row.role || 'learner'),
          displayName: String(row.display_name || 'Learner'),
          gradeId: row.grade_id ? String(row.grade_id) : null,
          hasParentLink: Boolean(row.parent_user_id),
          emailMasked: maskEmail(row.email),
          createdAt: String(row.created_at),
        }));

        return res.json({
          timestamp: new Date().toISOString(),
          availability: 'connected',
          query,
          items,
        });
      } catch {
        return res.json({
          timestamp: new Date().toISOString(),
          availability: 'unavailable',
          note: 'Learner search failed to reach Supabase.',
          query,
          items: [],
        });
      }
    }

    // No search query provided: return recent summary count only (privacy-by-default)
    try {
      const { data: overview, error } = await session.supabaseClient.rpc('admin_get_overview');
      if (!error && overview && typeof overview === 'object') {
        const ov = overview as Record<string, any>;
        return res.json({
          timestamp: new Date().toISOString(),
          availability: 'connected',
          note: 'Enter a search term (min 3 characters) to look up specific learner records.',
          summary: {
            totalLearners: Number(ov.learners ?? 0),
            totalParents: Number(ov.parents ?? 0),
            dau: Number(ov.dau ?? 0),
            wau: Number(ov.wau ?? 0),
            mau: Number(ov.mau ?? 0),
          },
          items: [],
        });
      }
    } catch {
      // Fall through
    }

    return res.json({
      timestamp: new Date().toISOString(),
      availability: 'unavailable',
      note: 'Learner directory is currently unavailable.',
      items: [],
    });
  }
);

// -----------------------------------------------------------------------------
// 7. GET /api/ops/audit-logs — Immutable administrative audit trail
// -----------------------------------------------------------------------------
opsRouter.get(
  '/audit-logs',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const limitRaw = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.round(limitRaw), 1), 100) : 50;

    if (session.supabaseClient) {
      // Try canonical admin_audit_logs first, then legacy admin_audit_log
      for (const table of ['admin_audit_logs', 'admin_audit_log'] as const) {
        try {
          const { data, error } = await session.supabaseClient
            .from(table)
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

          if (!error && Array.isArray(data)) {
            return res.json({
              timestamp: new Date().toISOString(),
              availability: 'connected',
              source: table,
              items: data.map((row: any) => ({
                id: String(row.id),
                actorId: row.actor_id ? String(row.actor_id) : null,
                actorName: row.admin_name ? String(row.admin_name) : null,
                action: String(row.action || ''),
                entity: row.entity || row.target_entity || null,
                entityId: row.entity_id ? String(row.entity_id) : null,
                details: row.details && typeof row.details === 'object' ? row.details : {},
                createdAt: String(row.created_at),
              })),
            });
          }
        } catch {
          // Try next table
        }
      }
    }

    const localItems = getLocalAuditEntries(limit);
    return res.json({
      timestamp: new Date().toISOString(),
      availability: localItems.length > 0 ? 'partial' : 'unavailable',
      source: 'memory_ephemeral',
      note: 'Supabase audit log table is not connected; showing in-process Command Center audit entries only.',
      items: localItems.map((entry) => ({
        id: entry.id,
        actorId: entry.actorId,
        actorName: entry.actorEmail,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        details: entry.details,
        createdAt: entry.createdAt,
      })),
    });
  }
);

// -----------------------------------------------------------------------------
// 8. GET /api/ops/approvals & POST /api/ops/approvals — Human-controlled queue
// -----------------------------------------------------------------------------
opsRouter.get('/approvals', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const { items, persistence } = await listApprovalProposals(session);

  return res.json({
    timestamp: new Date().toISOString(),
    availability: persistence === 'supabase' ? 'connected' : 'partial',
    persistence,
    note:
      persistence === 'supabase'
        ? 'Connected to public.ops_approval_proposals.'
        : 'Using ephemeral in-memory approval queue until public.ops_approval_proposals is provisioned.',
    items,
  });
});

opsRouter.post(
  '/approvals',
  requireOpsRole(['super_admin', 'admin', 'developer', 'support']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Reject any attempt to bypass approval via client-supplied status/execution flags
    if (body.executeImmediately === true || body.autoExecute === true) {
      return res.status(400).json({
        error: 'Automatic execution is strictly prohibited. All actions require explicit human approval.',
        code: 'AUTO_EXECUTION_FORBIDDEN',
      });
    }

    const result = await createApprovalProposal(session, {
      proposedAction: body.proposedAction,
      reason: body.reason,
      affectedService: body.affectedService,
      riskLevel: body.riskLevel,
      expiresInMinutes: body.expiresInMinutes,
    });

    if (!result.ok) {
      return res.status(result.status).json({
        error: result.error,
        code: result.code,
      });
    }

    return res.status(201).json({
      proposal: result.proposal,
      persistence: result.persistence,
    });
  }
);

opsRouter.post(
  '/approvals/:id/decision',
  requireOpsRole(['super_admin', 'admin']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const decision = body.decision;

    if (decision !== 'approved' && decision !== 'rejected') {
      return res.status(400).json({
        error: 'decision must be either "approved" or "rejected".',
        code: 'INVALID_DECISION',
      });
    }

    const result = await decideApprovalProposal(session, id, decision, body.decisionNote);
    if (!result.ok) {
      return res.status(result.status).json({
        error: result.error,
        code: result.code,
      });
    }

    return res.json({ proposal: result.proposal });
  }
);

opsRouter.post(
  '/approvals/:id/execute',
  requireOpsRole(['super_admin', 'admin']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const dryRun = body.dryRun === true;

    const result = await executeApprovedProposal(session, id, { dryRun });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.json({
      dryRun: result.dryRun,
      summary: result.summary,
      proposal: result.proposal,
      availableSafeRunbooks: Object.keys(SAFE_RUNBOOK_ACTIONS),
    });
  }
);

// -----------------------------------------------------------------------------
// 9. GET /api/ops/payments — Read-only M-Pesa & subscriptions telemetry
// -----------------------------------------------------------------------------
opsRouter.get(
  '/payments',
  requireOpsRole(['super_admin', 'admin', 'support']),
  async (req: Request, res: Response) => {
    const session = getSession(req);

    if (!session.supabaseClient) {
      return res.json({
        timestamp: new Date().toISOString(),
        availability: 'unavailable',
        note: 'Supabase database connection is not configured for payment telemetry. No mock figures are shown.',
        summary: {
          activeSubscriptions: null,
          trialingSubscriptions: null,
          revenue30dKes: null,
          failedPayments7d: null,
        },
        transactions: [],
      });
    }

    let summary = {
      activeSubscriptions: null as number | null,
      trialingSubscriptions: null as number | null,
      revenue30dKes: null as number | null,
      failedPayments7d: null as number | null,
    };
    let connected = false;

    try {
      const { data: overview, error } = await session.supabaseClient.rpc('admin_get_overview');
      if (!error && overview && typeof overview === 'object') {
        const ov = overview as Record<string, any>;
        connected = true;
        summary = {
          activeSubscriptions: Number(ov.active_subscriptions ?? 0),
          trialingSubscriptions: Number(ov.trialing ?? 0),
          revenue30dKes: Number(ov.revenue_30d_kes ?? 0),
          failedPayments7d: Number(ov.failed_payments_7d ?? 0),
        };
      }
    } catch {
      // Non-fatal
    }

    let transactions: Array<{
      id: string;
      plan: string;
      amountKes: number;
      phoneMasked: string;
      status: string;
      receipt: string | null;
      resultDesc: string | null;
      createdAt: string;
    }> = [];

    try {
      const { data: rows, error } = await session.supabaseClient
        .from('mpesa_payments')
        .select('id, plan, amount, phone, status, mpesa_receipt, result_desc, created_at')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && Array.isArray(rows)) {
        connected = true;
        transactions = rows.map((r: any) => ({
          id: String(r.id),
          plan: String(r.plan || 'unknown'),
          amountKes: Number(r.amount ?? 0),
          phoneMasked: maskPhone(r.phone),
          status: String(r.status || 'pending'),
          receipt: r.mpesa_receipt ? String(r.mpesa_receipt) : null,
          resultDesc: r.result_desc ? String(r.result_desc) : null,
          createdAt: String(r.created_at),
        }));
      }
    } catch {
      // Non-fatal
    }

    return res.json({
      timestamp: new Date().toISOString(),
      availability: connected ? 'connected' : 'unavailable',
      note: connected
        ? 'Read-only M-Pesa & subscription telemetry (phone numbers masked; zero payment mutation access).'
        : 'Unable to query payment tables under current session.',
      summary,
      transactions,
    });
  }
);

// -----------------------------------------------------------------------------
// 10. GET /api/ops/content & PATCH /api/ops/reports/:id — Content & Report Triage
// -----------------------------------------------------------------------------
opsRouter.get('/content', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);

  if (!session.supabaseClient) {
    return res.json({
      timestamp: new Date().toISOString(),
      availability: 'unavailable',
      note: 'Supabase database connection is not configured for curriculum telemetry.',
      hardestQuestions: [],
      lessonCompletion: [],
      openReports: [],
    });
  }

  let connected = false;
  let hardestQuestions: Array<Record<string, unknown>> = [];
  let lessonCompletion: Array<Record<string, unknown>> = [];
  let openReports: Array<Record<string, unknown>> = [];

  try {
    const [qRes, lRes, rRes] = await Promise.all([
      session.supabaseClient.rpc('get_admin_question_failure_rates', { p_limit: 15 }),
      session.supabaseClient.rpc('get_admin_lesson_completion_rates'),
      session.supabaseClient.rpc('get_admin_open_reports'),
    ]);

    if (!qRes.error && Array.isArray(qRes.data)) {
      connected = true;
      hardestQuestions = qRes.data.slice(0, 15).map((q: any) => ({
        questionId: String(q.question_id),
        prompt: String(q.prompt || ''),
        difficulty: String(q.difficulty || 'medium'),
        totalAttempts: Number(q.total_attempts ?? 0),
        failureRatePct: Number(q.failure_rate_pct ?? 0),
      }));
    }

    if (!lRes.error && Array.isArray(lRes.data)) {
      connected = true;
      lessonCompletion = lRes.data.slice(0, 15).map((l: any) => ({
        lessonId: String(l.lesson_id),
        totalLearners: Number(l.total_learners ?? 0),
        completionRatePct: Number(l.completion_rate_pct ?? 0),
        avgScorePct: Number(l.avg_score_pct ?? 0),
      }));
    }

    if (!rRes.error && Array.isArray(rRes.data)) {
      connected = true;
      openReports = rRes.data.slice(0, 25).map((r: any) => ({
        reportId: String(r.report_id),
        questionId: String(r.question_id),
        prompt: String(r.prompt || ''),
        note: String(r.note || ''),
        status: String(r.status || 'OPEN'),
        createdAt: String(r.created_at),
      }));
    }
  } catch {
    // Non-fatal; report unavailable cleanly
  }

  return res.json({
    timestamp: new Date().toISOString(),
    availability: connected ? 'connected' : 'unavailable',
    note: connected
      ? 'Live curriculum failure rates, lesson completion, and open problem reports.'
      : 'Unable to query curriculum RPCs under current session.',
    hardestQuestions,
    lessonCompletion,
    openReports,
  });
});

const VALID_REPORT_STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED'] as const;

opsRouter.patch(
  '/reports/:id',
  requireOpsRole(['super_admin', 'admin', 'developer', 'support']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const status = typeof body.status === 'string' ? body.status.trim().toUpperCase() : '';

    if (!(VALID_REPORT_STATUSES as readonly string[]).includes(status)) {
      return res.status(400).json({
        error: 'status must be one of: OPEN, INVESTIGATING, RESOLVED, DISMISSED.',
        code: 'INVALID_REPORT_STATUS',
      });
    }

    if (!session.supabaseClient) {
      return res.status(503).json({
        error: 'Supabase database connection is required to update problem reports.',
        code: 'DB_NOT_CONNECTED',
      });
    }

    let updated = false;
    for (const table of ['problem_reports', 'reports'] as const) {
      try {
        const { error } = await session.supabaseClient
          .from(table)
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', id);
        if (!error) {
          updated = true;
          break;
        }
      } catch {
        // Try next table
      }
    }

    await recordOpsAudit(session, 'ops.report.triaged', 'problem_report', id, { status, updated });

    return res.json({
      ok: true,
      reportId: id,
      status,
      persisted: updated,
    });
  }
);

// -----------------------------------------------------------------------------
// 11. GET /api/ops/health-monitor — Health & Drift Monitor Snapshot (Read-Only)
// -----------------------------------------------------------------------------
opsRouter.get('/health-monitor', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  let knownGapsCount: number | null = null;
  let lastReportExcerpt: string | null = null;
  let supabaseHealth: Record<string, unknown> | null = null;

  try {
    const gapsPath = path.resolve(process.cwd(), 'scripts', 'health_known_gaps.json');
    if (fs.existsSync(gapsPath)) {
      const parsed = JSON.parse(fs.readFileSync(gapsPath, 'utf8'));
      if (Array.isArray(parsed)) knownGapsCount = parsed.length;
      else if (parsed && typeof parsed === 'object') knownGapsCount = Object.keys(parsed).length;
    }
  } catch {
    // Non-fatal
  }

  try {
    const reportPath = path.resolve(process.cwd(), 'health-report.md');
    if (fs.existsSync(reportPath)) {
      const raw = fs.readFileSync(reportPath, 'utf8');
      lastReportExcerpt = raw.split('\n').slice(0, 12).join('\n').trim();
    }
  } catch {
    // Non-fatal
  }

  if (session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient.rpc('get_system_health');
      if (!error && data && typeof data === 'object') {
        supabaseHealth = data as Record<string, unknown>;
      }
    } catch {
      // Non-fatal
    }
  }

  const hasAnySource = supabaseHealth !== null || lastReportExcerpt !== null || knownGapsCount !== null;

  return res.json({
    timestamp: new Date().toISOString(),
    availability: supabaseHealth ? 'connected' : hasAnySource ? 'partial' : 'unavailable',
    workflow: '.github/workflows/health-monitor.yml (5m cadence)',
    knownGapsCount,
    lastReportExcerpt,
    supabaseHealth,
  });
});

// -----------------------------------------------------------------------------
// 12. GET /api/ops/control-plane — Command Centre Control Plane Summary
// -----------------------------------------------------------------------------
opsRouter.get('/control-plane', requireOpsRole(ALL_OPS_ROLES), async (req: Request, res: Response) => {
  const session = getSession(req);
  const metrics = monitoringService.getMetrics();
  const [approvalsResult, incidentsResult] = await Promise.all([
    listApprovalProposals(session),
    listIncidents(session),
  ]);

  const pendingApprovals = approvalsResult.items.filter((p) => p.approvalStatus === 'pending');
  const executedApprovals = approvalsResult.items.filter((p) => p.approvalStatus === 'executed');
  const activeIncidents = incidentsResult.items.filter((i) => i.status !== 'resolved');
  const recentExecutions = getLocalAuditEntries(15).map((entry) => ({
    id: entry.id,
    action: entry.action,
    entity: entry.entity,
    actor: entry.actorEmail,
    role: entry.actorRole,
    createdAt: entry.createdAt,
  }));

  return res.json({
    timestamp: new Date().toISOString(),
    availability: session.supabaseClient ? 'connected' : 'partial',
    operator: {
      role: session.role,
      canApprove: session.permissions.canDecideApprovals,
      canExecuteSafeRunbooks: session.permissions.canDecideApprovals,
    },
    capabilities: [
      { id: 'ops-api', name: 'Operations API (/api/ops/*)', status: 'operational', scope: '12 RBAC endpoints' },
      { id: 'supabase-rls', name: 'Supabase Auth & RLS', status: isSupabaseConfigured() ? 'operational' : 'unavailable', scope: 'User-scoped JWT' },
      { id: 'approval-gate', name: 'Human Approval Gate', status: 'operational', scope: `${Object.keys(SAFE_RUNBOOK_ACTIONS).length} allowlisted safe runbooks` },
      { id: 'runtime-monitor', name: 'Runtime Error Monitor', status: metrics.slidingWindow.serverErrors >= 5 ? 'degraded' : 'operational', scope: `${metrics.slidingWindow.requests} reqs / 5m` },
      { id: 'incident-tracker', name: 'Incident Tracker', status: incidentsResult.persistence === 'supabase' ? 'operational' : 'partial', scope: incidentsResult.persistence },
    ],
    summary: {
      pendingApprovalsCount: pendingApprovals.length,
      executedRunbooksCount: executedApprovals.length,
      activeIncidentsCount: activeIncidents.length,
      safeRunbooks: Object.entries(SAFE_RUNBOOK_ACTIONS).map(([id, rb]) => ({
        id,
        description: rb.description,
      })),
    },
    recentExecutions,
    guardrails: {
      autoDbMutationsBlocked: true,
      autoPaymentsBlocked: true,
      autoAccountDeletionBlocked: true,
      autoDeployBlocked: true,
    },
    engine: opsExecutionEngine.getStatus(),
  });
});

// -----------------------------------------------------------------------------
// 13. Autonomous Execution Engine API (/api/ops/engine/*)
// -----------------------------------------------------------------------------
opsRouter.get('/engine/status', requireOpsRole(ALL_OPS_ROLES), (_req: Request, res: Response) => {
  return res.json({
    timestamp: new Date().toISOString(),
    ...opsExecutionEngine.getStatus(),
  });
});

opsRouter.post(
  '/engine/tasks',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await opsExecutionEngine.enqueueTask(session, {
      capabilityId: body.capabilityId,
      title: body.title,
      priority: body.priority,
      dedupeKey: body.dedupeKey,
      maxRetries: body.maxRetries,
      timeoutMs: body.timeoutMs,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.status(result.deduplicated ? 200 : 201).json(result);
  }
);

opsRouter.post(
  '/engine/run-next',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const result = await opsExecutionEngine.runNextTask(session);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.json({ task: result.task });
  }
);

opsRouter.post(
  '/engine/recover',
  requireOpsRole(['super_admin', 'admin', 'developer']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const result = await opsExecutionEngine.recoverRetryPending(session);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error, code: result.code });
    }
    return res.json({ processed: result.processed });
  }
);

opsRouter.post(
  '/engine/stop',
  requireOpsRole(['super_admin', 'admin']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await opsExecutionEngine.triggerEmergencyStop(session, body.reason);
    return res.json(result);
  }
);

opsRouter.post(
  '/engine/resume',
  requireOpsRole(['super_admin']),
  async (req: Request, res: Response) => {
    const session = getSession(req);
    const result = await opsExecutionEngine.resumeFromEmergencyStop(session);
    return res.json(result);
  }
);
