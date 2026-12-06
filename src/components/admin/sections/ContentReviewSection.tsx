import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import {
  adminService,
  AdminAICandidateItem,
  AdminServiceError
} from '../../../services/adminService.js';
import { getActiveGrades } from '../../../config/gradesConfig.js';
import { ContentReviewPanel } from '../ContentReviewPanel.js';
import {
  AdminCard,
  AdminDataTable,
  AdminDrawer,
  AdminTabs,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const ContentReviewSection: React.FC<Props> = ({ onToast }) => {
  const [subTab, setSubTab] = useState<'REVIEW_GATE' | 'AI_QUEUE'>('REVIEW_GATE');
  const [candidates, setCandidates] = useState<AdminAICandidateItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('PENDING_REVIEW');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewItem, setPreviewItem] = useState<AdminAICandidateItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    ids: string[];
    action: 'APPROVE' | 'REJECT';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const grades = getActiveGrades();

  const loadAiQueue = async () => {
    setLoading(true);
    setError(null);
    const res = await adminService.getAICandidates({
      status: statusFilter,
      grade: gradeFilter !== 'ALL' ? Number(gradeFilter.replace('grade-', '')) : undefined
    });
    if (res.error) setError(res.error);
    else setCandidates(res.candidates || []);
    setLoading(false);
  };

  useEffect(() => {
    if (subTab === 'AI_QUEUE') {
      loadAiQueue();
    }
  }, [subTab, statusFilter, gradeFilter]);

  const executeReview = async (reason?: string) => {
    if (!confirmAction) return;
    setBusy(true);
    let okCount = 0;
    for (const id of confirmAction.ids) {
      const res = await adminService.reviewAICandidate(id, confirmAction.action, reason);
      if (res.error) {
        onToast(res.error.message, 'error');
        break;
      }
      await adminService.writeAuditLog(
        confirmAction.action === 'APPROVE' ? 'APPROVE_REVIEW_ITEM' : 'REJECT_REVIEW_ITEM',
        'content_review',
        id,
        { reason: reason || null }
      );
      okCount++;
    }
    setBusy(false);
    setConfirmAction(null);
    setSelectedIds([]);
    if (okCount > 0) {
      onToast(`${okCount} item(s) ${confirmAction.action === 'APPROVE' ? 'approved' : 'rejected'}.`);
      loadAiQueue();
    }
  };

  const perGradeCounts = grades.map(g => {
    const num = Number(g.id.replace('grade-', ''));
    const count = candidates.filter(c => c.grade === num).length;
    return { id: g.id, label: g.label, count };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Content Review Gate
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Every curriculum lesson and question must pass human review before publishing. All decisions are recorded in the audit log.
          </p>
        </div>
      </div>

      <AdminTabs
        activeId={subTab}
        onChange={id => setSubTab(id as 'REVIEW_GATE' | 'AI_QUEUE')}
        tabs={[
          { id: 'REVIEW_GATE', label: 'Curriculum Review Queue' },
          { id: 'AI_QUEUE', label: 'AI Candidate Queue', badge: candidates.length || undefined }
        ]}
      />

      {subTab === 'REVIEW_GATE' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <ContentReviewPanel onToast={msg => onToast(msg, 'success')} />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Progress counter per grade */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
            {perGradeCounts.map(g => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGradeFilter(gradeFilter === g.id ? 'ALL' : g.id)}
                className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  gradeFilter === g.id
                    ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 truncate">
                  {g.label}
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {g.count}
                </div>
              </button>
            ))}
          </div>

          {error ? (
            <ErrorState message={error.message} onRetry={loadAiQueue} />
          ) : (
            <AdminCard
              title="AI Candidate Review Queue"
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by review status"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ALL">All Statuses</option>
                  </select>
                  <button
                    type="button"
                    onClick={loadAiQueue}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>
              }
            >
              <AdminDataTable
                rows={candidates}
                loading={loading}
                selectable
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                emptyTitle="No candidates in this queue"
                emptyDescription="Switch status or grade filters to inspect other review batches."
                onRowClick={row => setPreviewItem(row)}
                bulkActions={
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ ids: selectedIds, action: 'APPROVE' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ ids: selectedIds, action: 'REJECT' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-700 text-white hover:bg-rose-800"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject Selected
                    </button>
                  </>
                }
                columns={[
                  {
                    key: 'grade',
                    header: 'Grade / Subject',
                    sortable: true,
                    sortValue: r => r.grade,
                    render: r => (
                      <div>
                        <div className="font-semibold text-xs">Grade {r.grade}</div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">{r.subject}</div>
                      </div>
                    )
                  },
                  {
                    key: 'prompt',
                    header: 'Question Preview',
                    render: r => (
                      <div className="max-w-md">
                        <p className="text-xs font-medium line-clamp-2">{r.question_text}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{r.topic}</p>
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
                    key: 'actions',
                    header: 'Actions',
                    render: r => (
                      <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ ids: [r.id], action: 'APPROVE' })}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ ids: [r.id], action: 'REJECT' })}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800"
                        >
                          Reject
                        </button>
                      </div>
                    )
                  }
                ]}
              />
            </AdminCard>
          )}
        </div>
      )}

      <AdminDrawer
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title="Side-by-Side Candidate Preview"
        subtitle={previewItem ? `Grade ${previewItem.grade} • ${previewItem.subject} • ${previewItem.topic}` : undefined}
      >
        {previewItem && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <StatusBadge label={previewItem.status} tone={toneForStatus(previewItem.status)} />
              <StatusBadge label={previewItem.difficulty} tone="neutral" />
              <StatusBadge label={`Score: ${previewItem.quality_score}`} tone="gold" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Prompt</h3>
              <p className="mt-1 font-medium text-slate-900 dark:text-white">{previewItem.question_text}</p>
            </div>
            {Array.isArray(previewItem.options) && previewItem.options.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Options</h3>
                <ul className="mt-1 space-y-1.5">
                  {previewItem.options.map((opt, idx) => (
                    <li
                      key={idx}
                      className={`px-3 py-2 rounded-lg border text-xs ${
                        opt === previewItem.correct_answer
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 font-bold text-emerald-950 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {opt}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Explanation</h3>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{previewItem.explanation}</p>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setPreviewItem(null);
                  setConfirmAction({ ids: [previewItem.id], action: 'APPROVE' });
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewItem(null);
                  setConfirmAction({ ids: [previewItem.id], action: 'REJECT' });
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-700 text-white hover:bg-rose-800"
              >
                Reject with Reason
              </button>
            </div>
          </div>
        )}
      </AdminDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.action === 'APPROVE'
            ? `Approve ${confirmAction.ids.length} item(s)?`
            : `Reject ${confirmAction?.ids.length} item(s)?`
        }
        description="This review decision will be recorded in the admin audit log."
        confirmLabel={confirmAction?.action === 'APPROVE' ? 'Approve' : 'Reject'}
        tone={confirmAction?.action === 'REJECT' ? 'danger' : 'primary'}
        requireReason={confirmAction?.action === 'REJECT'}
        busy={busy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeReview}
      />
    </div>
  );
};

export default ContentReviewSection;
