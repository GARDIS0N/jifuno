import React, { useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import type { OpsIncidentsResponse, OpsPermissions } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface IncidentsViewProps {
  permissions?: OpsPermissions;
  data: OpsIncidentsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onCreateIncident?: (input: {
    title: string;
    summary: string;
    severity: 'sev1' | 'sev2' | 'sev3' | 'sev4';
    affectedService: string;
  }) => Promise<void>;
  onUpdateStatus?: (
    incidentId: string,
    status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  ) => Promise<void>;
}

export function IncidentsView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
  onCreateIncident,
  onUpdateStatus,
}: IncidentsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [severity, setSeverity] = useState<'sev1' | 'sev2' | 'sev3' | 'sev4'>('sev3');
  const [affectedService, setAffectedService] = useState('jifuno-api');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const canManage = Boolean(permissions?.canViewAuditLogs && onCreateIncident);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateIncident) return;
    setActionError(null);
    setSubmitting(true);
    try {
      await onCreateIncident({ title, summary, severity, affectedService });
      setTitle('');
      setSummary('');
      setShowForm(false);
    } catch (err) {
      setActionError((err as Error).message || 'Could not log incident.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Incidents" subtitle="Active & historical service incidents" />
        <LoadingSkeleton rows={2} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Incidents"
        subtitle="Incident response timeline & status"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}
      {actionError && <ErrorBanner message={actionError} />}

      {canManage && (
        <div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {showForm ? 'Cancel' : 'Log Incident'}
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2.5"
        >
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title (e.g., Elevated M-Pesa callback latency)"
            className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <textarea
            required
            minLength={5}
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Impact summary & initial observations…"
            className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
              className="rounded-lg bg-[#0B1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="sev1">SEV1 — Critical Outage</option>
              <option value="sev2">SEV2 — Major Degradation</option>
              <option value="sev3">SEV3 — Minor Issue</option>
              <option value="sev4">SEV4 — Advisory</option>
            </select>
            <input
              type="text"
              required
              value={affectedService}
              onChange={(e) => setAffectedService(e.target.value)}
              placeholder="Affected service"
              className="rounded-lg bg-[#0B1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
          >
            {submitting ? 'Logging…' : 'Create Incident Record'}
          </button>
        </form>
      )}

      {data && data.availability !== 'connected' && (
        <UnavailableBanner
          title="Incidents Store Status"
          message={
            data.note ||
            'Apply supabase/migrations/20261123000001_command_center_ops_tables.sql to persist incidents in Supabase.'
          }
        />
      )}

      {data && data.availability === 'connected' && data.items.length === 0 && (
        <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-4 text-xs text-slate-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-emerald-400" />
          <span>No incidents recorded.</span>
        </div>
      )}

      {data && data.items.length > 0 && (
        <div className="space-y-2.5">
          {data.items.map((inc) => (
            <div
              key={inc.id}
              className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">{inc.title}</span>
                <StatusPill
                  status={inc.status === 'resolved' ? 'operational' : 'critical'}
                  label={`${inc.severity.toUpperCase()} · ${inc.status}`}
                />
              </div>
              <p className="text-xs text-slate-400">{inc.summary}</p>
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                <span>
                  Service: {inc.affectedService} · Started: {new Date(inc.startedAt).toLocaleString()}
                </span>
                {canManage && onUpdateStatus && inc.status !== 'resolved' && (
                  <select
                    aria-label={`Update status for ${inc.title}`}
                    value={inc.status}
                    onChange={(e) =>
                      onUpdateStatus(
                        inc.id,
                        e.target.value as 'investigating' | 'identified' | 'monitoring' | 'resolved'
                      )
                    }
                    className="rounded bg-[#0B1120] border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-200"
                  >
                    <option value="investigating">investigating</option>
                    <option value="identified">identified</option>
                    <option value="monitoring">monitoring</option>
                    <option value="resolved">resolved</option>
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
