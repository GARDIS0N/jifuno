/**
 * Jifuno Command Center — Incident Management & Alert Acknowledgment Store
 *
 * Persists to Supabase `public.ops_incidents` / `public.ops_alerts` under caller RLS
 * when provisioned, and falls back to an explicitly disclosed ephemeral store otherwise.
 * Every mutation records an administrative audit log entry.
 */

import crypto from 'node:crypto';
import type { OpsSessionContext } from './opsAuth.js';
import { recordOpsAudit } from './opsApprovals.js';

export type IncidentSeverity = 'sev1' | 'sev2' | 'sev3' | 'sev4';
export type IncidentStatus = 'investigating' | 'identified' | 'monitoring' | 'resolved';

export interface OpsIncidentRecord {
  id: string;
  title: string;
  summary: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  affectedService: string;
  commanderId: string | null;
  commanderEmail: string | null;
  startedAt: string;
  resolvedAt: string | null;
  updatedAt: string;
}

const VALID_SEVERITIES: readonly IncidentSeverity[] = ['sev1', 'sev2', 'sev3', 'sev4'] as const;
const VALID_STATUSES: readonly IncidentStatus[] = ['investigating', 'identified', 'monitoring', 'resolved'] as const;

const incidentStore = new Map<string, OpsIncidentRecord>();
const acknowledgedAlerts = new Map<string, { acknowledgedBy: string; acknowledgedAt: string }>();

export function resetIncidentStoreForTest(): void {
  if (process.env.NODE_ENV !== 'test') return;
  incidentStore.clear();
  acknowledgedAlerts.clear();
}

export function getAlertAcknowledgement(alertId: string) {
  return acknowledgedAlerts.get(alertId) ?? null;
}

export async function acknowledgeAlert(
  session: OpsSessionContext,
  alertId: string
): Promise<{ ok: true; alertId: string; acknowledgedBy: string; acknowledgedAt: string; persistence: 'supabase' | 'memory_ephemeral' }> {
  const acknowledgedAt = new Date().toISOString();
  let persistence: 'supabase' | 'memory_ephemeral' = 'memory_ephemeral';

  if (session.supabaseClient && /^[0-9a-f-]{36}$/i.test(alertId)) {
    try {
      const { error } = await session.supabaseClient
        .from('ops_alerts')
        .update({
          status: 'acknowledged',
          acknowledged_by: session.userId,
          acknowledged_at: acknowledgedAt,
        })
        .eq('id', alertId);

      if (!error) {
        persistence = 'supabase';
      }
    } catch {
      // Fallback to in-memory ack tracking for runtime alerts
    }
  }

  acknowledgedAlerts.set(alertId, {
    acknowledgedBy: session.email,
    acknowledgedAt,
  });

  await recordOpsAudit(session, 'ops.alert.acknowledged', 'ops_alert', alertId, {
    acknowledgedAt,
    persistence,
  });

  return {
    ok: true,
    alertId,
    acknowledgedBy: session.email,
    acknowledgedAt,
    persistence,
  };
}

export async function listIncidents(
  session: OpsSessionContext
): Promise<{ items: OpsIncidentRecord[]; availability: 'connected' | 'partial' | 'unavailable'; persistence: 'supabase' | 'memory_ephemeral' }> {
  if (session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_incidents')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(50);

      if (!error && Array.isArray(data)) {
        return {
          availability: 'connected',
          persistence: 'supabase',
          items: data.map((row: any) => ({
            id: String(row.id),
            title: String(row.title),
            summary: String(row.summary),
            severity: row.severity as IncidentSeverity,
            status: row.status as IncidentStatus,
            affectedService: String(row.affected_service),
            commanderId: row.commander_id ? String(row.commander_id) : null,
            commanderEmail: row.commander_email ? String(row.commander_email) : null,
            startedAt: String(row.started_at),
            resolvedAt: row.resolved_at ? String(row.resolved_at) : null,
            updatedAt: String(row.updated_at),
          })),
        };
      }
    } catch {
      // Table not provisioned yet
    }
  }

  const localItems = Array.from(incidentStore.values()).sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt)
  );

  return {
    availability: localItems.length > 0 ? 'partial' : 'unavailable',
    persistence: 'memory_ephemeral',
    items: localItems,
  };
}

export async function createIncident(
  session: OpsSessionContext,
  input: { title: unknown; summary: unknown; severity: unknown; affectedService: unknown }
): Promise<
  | { ok: true; incident: OpsIncidentRecord; persistence: 'supabase' | 'memory_ephemeral' }
  | { ok: false; status: number; code: string; error: string }
> {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  const severity = typeof input.severity === 'string' ? input.severity.trim().toLowerCase() : '';
  const affectedService = typeof input.affectedService === 'string' ? input.affectedService.trim() : '';

  if (title.length < 3 || title.length > 160) {
    return { ok: false, status: 400, code: 'INVALID_TITLE', error: 'title must be between 3 and 160 characters.' };
  }
  if (summary.length < 5 || summary.length > 2000) {
    return { ok: false, status: 400, code: 'INVALID_SUMMARY', error: 'summary must be between 5 and 2000 characters.' };
  }
  if (!(VALID_SEVERITIES as readonly string[]).includes(severity)) {
    return { ok: false, status: 400, code: 'INVALID_SEVERITY', error: 'severity must be one of: sev1, sev2, sev3, sev4.' };
  }
  if (affectedService.length < 2 || affectedService.length > 100) {
    return { ok: false, status: 400, code: 'INVALID_SERVICE', error: 'affectedService must be between 2 and 100 characters.' };
  }

  const now = new Date().toISOString();
  const incident: OpsIncidentRecord = {
    id: crypto.randomUUID(),
    title,
    summary,
    severity: severity as IncidentSeverity,
    status: 'investigating',
    affectedService,
    commanderId: session.userId,
    commanderEmail: session.email,
    startedAt: now,
    resolvedAt: null,
    updatedAt: now,
  };

  let persistence: 'supabase' | 'memory_ephemeral' = 'memory_ephemeral';

  if (session.supabaseClient) {
    try {
      const { error } = await session.supabaseClient.from('ops_incidents').insert({
        id: incident.id,
        title: incident.title,
        summary: incident.summary,
        severity: incident.severity,
        status: incident.status,
        affected_service: incident.affectedService,
        commander_id: incident.commanderId,
        commander_email: incident.commanderEmail,
        started_at: incident.startedAt,
        updated_at: incident.updatedAt,
      });

      if (!error) {
        persistence = 'supabase';
      } else {
        incidentStore.set(incident.id, incident);
      }
    } catch {
      incidentStore.set(incident.id, incident);
    }
  } else {
    incidentStore.set(incident.id, incident);
  }

  await recordOpsAudit(session, 'ops.incident.created', 'ops_incident', incident.id, {
    title: incident.title,
    severity: incident.severity,
    affectedService: incident.affectedService,
  });

  return { ok: true, incident, persistence };
}

export async function updateIncidentStatus(
  session: OpsSessionContext,
  incidentId: string,
  nextStatus: unknown
): Promise<
  | { ok: true; incident: OpsIncidentRecord }
  | { ok: false; status: number; code: string; error: string }
> {
  if (typeof nextStatus !== 'string' || !(VALID_STATUSES as readonly string[]).includes(nextStatus)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_STATUS',
      error: 'status must be one of: investigating, identified, monitoring, resolved.',
    };
  }

  const status = nextStatus as IncidentStatus;
  const now = new Date().toISOString();
  const resolvedAt = status === 'resolved' ? now : null;

  let incident = incidentStore.get(incidentId) ?? null;
  let storedInSupabase = false;

  if (!incident && session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_incidents')
        .select('*')
        .eq('id', incidentId)
        .maybeSingle();

      if (!error && data) {
        storedInSupabase = true;
        incident = {
          id: String(data.id),
          title: String(data.title),
          summary: String(data.summary),
          severity: data.severity as IncidentSeverity,
          status: data.status as IncidentStatus,
          affectedService: String(data.affected_service),
          commanderId: data.commander_id ? String(data.commander_id) : null,
          commanderEmail: data.commander_email ? String(data.commander_email) : null,
          startedAt: String(data.started_at),
          resolvedAt: data.resolved_at ? String(data.resolved_at) : null,
          updatedAt: String(data.updated_at),
        };
      }
    } catch {
      // Ignore
    }
  }

  if (!incident) {
    return { ok: false, status: 404, code: 'INCIDENT_NOT_FOUND', error: 'Incident not found.' };
  }

  const previousStatus = incident.status;
  incident.status = status;
  incident.resolvedAt = resolvedAt;
  incident.updatedAt = now;

  if (storedInSupabase && session.supabaseClient) {
    try {
      await session.supabaseClient
        .from('ops_incidents')
        .update({ status, resolved_at: resolvedAt, updated_at: now })
        .eq('id', incidentId);
    } catch {
      // Ignore
    }
  } else {
    incidentStore.set(incident.id, incident);
  }

  await recordOpsAudit(session, 'ops.incident.status_changed', 'ops_incident', incident.id, {
    from: previousStatus,
    to: status,
  });

  return { ok: true, incident };
}
