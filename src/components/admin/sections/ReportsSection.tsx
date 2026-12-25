import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flag, RefreshCw, XCircle } from 'lucide-react';
import {
  adminService,
  AdminServiceError,
  HardestQuestionItem,
  ProblemReportItem
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  AdminTabs,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const ReportsSection: React.FC<Props> = ({ onToast }) => {
  const [subTab, setSubTab] = useState<'REPORTS' | 'FAILURES'>('REPORTS');
  const [statusFilter, setStatusFilter] = useState<'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('OPEN');
  const [reports, setReports] = useState<ProblemReportItem[]>([]);
  const [failures, setFailures] = useState<HardestQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [confirmResolve, setConfirmResolve] = useState<{
    reportId: string;
    status: 'RESOLVED' | 'DISMISSED';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    const [repRes, failRes] = await Promise.all([
      adminService.getProblemReports(statusFilter),
      adminService.getHardestQuestions()
    ]);
    if (repRes.error) setError(repRes.error);
    setReports(repRes.reports || []);
    setFailures(failRes.failures || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleResolveReport = async () => {
    if (!confirmResolve) return;
    setBusy(true);
    const res = await adminService.updateReportStatus(confirmResolve.reportId, confirmResolve.status);
    setBusy(false);
    setConfirmResolve(null);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      onToast(`Report marked ${confirmResolve.status} and logged.`);
      loadData();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Learner Reports & Question Quality
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Triage learner-submitted problem reports and investigate High Friction questions.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <AdminTabs
        activeId={subTab}
        onChange={id => setSubTab(id as any)}
        tabs={[
          { id: 'REPORTS', label: 'Learner Reports', badge: reports.length },
          { id: 'FAILURES', label: 'High Friction Questions', badge: failures.filter(f => f.failure_rate_pct >= 50).length }
        ]}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadData} />
      ) : subTab === 'REPORTS' ? (
        <AdminCard
          title="Problem Reports Queue"
          actions={
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              {(['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    statusFilter === st
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          }
        >
          <AdminDataTable
            rows={reports.map(r => ({ ...r, id: r.report_id }))}
            loading={loading}
            emptyTitle="No reports in this queue"
            emptyDescription="All learner reports matching this filter have been addressed."
            columns={[
              {
                key: 'question',
                header: 'Question & Learner Note',
                render: r => (
                  <div className="max-w-md">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                      <span className="line-clamp-1">{r.prompt}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-md">
                      {r.note || 'No note provided'}
                    </p>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Question: {r.question_id} • Learner: {r.learner_id}
                    </div>
                  </div>
                )
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                sortValue: r => r.status,
                render: r => <StatusBadge label={r.status} tone={toneForStatus(r.status)} />
              },
              {
                key: 'created',
                header: 'Reported',
                sortable: true,
                sortValue: r => r.created_at,
                render: r => <span className="text-xs text-slate-600 dark:text-slate-400">{new Date(r.created_at).toLocaleString()}</span>
              },
              {
                key: 'actions',
                header: 'Triage',
                render: r =>
                  r.status === 'OPEN' ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmResolve({ reportId: r.report_id, status: 'RESOLVED' })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResolve({ reportId: r.report_id, status: 'DISMISSED' })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Closed</span>
                  )
              }
            ]}
          />
        </AdminCard>
      ) : (
        <AdminCard title="Question Failure Rates">
          <AdminDataTable
            rows={failures.map(f => ({ ...f, id: f.question_id }))}
            loading={loading}
            emptyTitle="No failure-rate analytics yet"
            columns={[
              {
                key: 'prompt',
                header: 'Question',
                render: f => (
                  <div className="max-w-md">
                    <p className="text-xs font-medium line-clamp-2">{f.prompt}</p>
                    <span className="text-[11px] text-slate-500">{f.question_id} • {f.sub_strand_id}</span>
                  </div>
                )
              },
              {
                key: 'rate',
                header: 'Failure Rate',
                sortable: true,
                sortValue: f => f.failure_rate_pct,
                render: f => (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums">{f.failure_rate_pct}%</span>
                    {f.failure_rate_pct >= 50 && <StatusBadge label="High Friction" tone="red" />}
                  </div>
                )
              },
              {
                key: 'attempts',
                header: 'Attempts',
                sortable: true,
                sortValue: f => f.total_attempts,
                render: f => <span className="text-xs tabular-nums">{f.failed_attempts} / {f.total_attempts}</span>
              }
            ]}
          />
        </AdminCard>
      )}

      <ConfirmDialog
        open={Boolean(confirmResolve)}
        title={`Mark report as ${confirmResolve?.status}?`}
        description="This triage decision will update public.reports and write an entry to admin_audit_log."
        confirmLabel={confirmResolve?.status === 'RESOLVED' ? 'Mark Resolved' : 'Dismiss Report'}
        tone={confirmResolve?.status === 'DISMISSED' ? 'danger' : 'primary'}
        busy={busy}
        onCancel={() => setConfirmResolve(null)}
        onConfirm={handleResolveReport}
      />
    </div>
  );
};

export default ReportsSection;
