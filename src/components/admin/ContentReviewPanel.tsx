import React, { useEffect, useState, useCallback } from 'react';
import { adminService } from '../../services/adminService.js';
import {
  ContentPayload,
  ContentReviewActor,
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewOverview,
  ContentReviewStatus,
  ContentReviewVersion
} from '../../types/contentReview.js';

export interface ContentReviewPanelProps {
  onToast?: (msg: string) => void;
}

const STATUS_BADGE: Record<ContentReviewStatus, string> = {
  DRAFT: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  PENDING_ADMIN_REVIEW: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  REVISION_REQUIRED: 'bg-orange-100 text-orange-900 dark:bg-orange-950/60 dark:text-orange-300',
  REJECTED: 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
  APPROVED: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  PUBLISHED: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
  ARCHIVED: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
};

export const ContentReviewPanel: React.FC<ContentReviewPanelProps> = ({ onToast }) => {
  const [overview, setOverview] = useState<ContentReviewOverview | null>(null);
  const [actor, setActor] = useState<ContentReviewActor | null>(null);
  const [items, setItems] = useState<ContentReviewItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    item: ContentReviewItem;
    versions: ContentReviewVersion[];
    auditLogs: ContentReviewAuditEntry[];
  } | null>(null);
  const [detailTab, setDetailTab] = useState<'PREVIEW' | 'QUALITY' | 'VERSIONS' | 'AUDIT'>('PREVIEW');

  // 12 Filters (including Wave & Batch ID)
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [strandFilter, setStrandFilter] = useState('ALL');
  const [subStrandFilter, setSubStrandFilter] = useState('ALL');
  const [waveFilter, setWaveFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [scopeFilter, setScopeFilter] = useState<string>('ALL');
  const [qaFilter, setQaFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Bulk selection + explicit controlled confirmation modal
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalMode, setBulkModalMode] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [bulkConfirmChecked, setBulkConfirmChecked] = useState(false);
  const [bulkReasonOrNote, setBulkReasonOrNote] = useState('');

  // Global audit log inspector
  const [showGlobalAudit, setShowGlobalAudit] = useState(false);
  const [globalAuditLogs, setGlobalAuditLogs] = useState<ContentReviewAuditEntry[]>([]);
  const [loadingGlobalAudit, setLoadingGlobalAudit] = useState(false);

  const MIN_REJECTION_REASON_LENGTH = 10;
  const isMeaningfulReason = (val: string): boolean => {
    const t = val.trim();
    if (t.length < MIN_REJECTION_REASON_LENGTH) return false;
    const words = t.match(/[A-Za-z]{2,}/g) || [];
    return words.length >= 2 && !/(.)\1{5,}/.test(t);
  };

  // Action modals / forms
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reasonModal, setReasonModal] = useState<{
    mode: 'REJECT' | 'REVISION' | 'CORRECTION' | 'UNPUBLISH' | 'ROLLBACK';
    targetVersion?: number;
  } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<ContentPayload>({});
  const [editReason, setEditReason] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [ovRes, listRes] = await Promise.all([
      adminService.getContentReviewOverview(),
      adminService.listContentReviewItems({
        gradeId: gradeFilter,
        learningArea: areaFilter,
        strand: strandFilter,
        subStrand: subStrandFilter,
        wave: waveFilter,
        batchId: batchFilter,
        status: statusFilter,
        itemType: typeFilter,
        search
      })
    ]);

    if (ovRes.error) {
      setErrorMsg(ovRes.error.message);
    } else {
      setOverview(ovRes.overview);
      if (ovRes.actor) setActor(ovRes.actor);
    }

    if (listRes.error) {
      setErrorMsg(listRes.error.message);
    } else {
      setItems(listRes.items);
      if (!selectedId && listRes.items.length > 0) {
        setSelectedId(listRes.items[0].id);
      }
    }
    setLoading(false);
  }, [gradeFilter, areaFilter, strandFilter, subStrandFilter, waveFilter, batchFilter, statusFilter, typeFilter, search, selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    const res = await adminService.getContentReviewItemDetail(id);
    if (res.error) {
      setErrorMsg(res.error.message);
    } else if (res.item) {
      setDetail({ item: res.item, versions: res.versions, auditLogs: res.auditLogs });
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    } else {
      setDetail(null);
    }
  }, [selectedId, loadDetail]);

  const canReview = actor?.role === 'super_admin' || actor?.role === 'content_admin';
  const canPublish = actor?.role === 'super_admin' || (actor?.role === 'content_admin' && actor?.canPublishContent);
  const isSuperAdmin = actor?.role === 'super_admin';

  // Apply client-side facets for Topic/Lesson, Difficulty, Curriculum Verification, and QA Check Status
  const topicOptions = Array.from(new Set(items.map(i => i.topicId))).sort();
  const filteredItems = items.filter(item => {
    if (topicFilter !== 'ALL' && item.topicId !== topicFilter) return false;
    if (difficultyFilter !== 'ALL' && item.difficulty !== difficultyFilter) return false;
    if (scopeFilter !== 'ALL' && item.scopeStatus !== scopeFilter) return false;
    if (qaFilter === 'PASS' && !item.qualityChecks.checks_passed) return false;
    if (qaFilter === 'FAIL' && item.qualityChecks.checks_passed) return false;
    return true;
  });

  const toggleSelectItem = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const selectAllPendingInView = () => {
    const pendingIds = filteredItems
      .filter(i => i.status === 'PENDING_ADMIN_REVIEW')
      .map(i => i.id);
    setSelectedIds(pendingIds);
  };

  const openBulkModal = (mode: 'APPROVE' | 'REJECT') => {
    setBulkConfirmChecked(false);
    setBulkReasonOrNote('');
    setBulkModalMode(mode);
  };

  const handleBulkConfirmSubmit = async () => {
    if (selectedIds.length === 0 || !bulkModalMode || !bulkConfirmChecked) return;
    if (bulkModalMode === 'REJECT' && !isMeaningfulReason(bulkReasonOrNote)) {
      setErrorMsg(`A meaningful rejection reason (at least ${MIN_REJECTION_REASON_LENGTH} characters and two words) is required.`);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    if (bulkModalMode === 'APPROVE') {
      const res = await adminService.bulkApproveContentReviewItems(
        selectedIds,
        true,
        bulkReasonOrNote.trim() || undefined
      );
      setBusy(false);
      setBulkModalMode(null);
      if (res.error) {
        setErrorMsg(res.error.message);
      } else {
        setSelectedIds([]);
        onToast?.(
          `Bulk approved ${res.approvedIds.length} item(s).${res.blocked.length > 0 ? ` ${res.blocked.length} blocked by QA/status.` : ''}`
        );
        await loadAll();
        if (selectedId) await loadDetail(selectedId);
      }
    } else {
      const res = await adminService.bulkRejectContentReviewItems(
        selectedIds,
        true,
        bulkReasonOrNote.trim()
      );
      setBusy(false);
      setBulkModalMode(null);
      if (res.error) {
        setErrorMsg(res.error.message);
      } else {
        setSelectedIds([]);
        onToast?.(
          `Bulk rejected ${res.rejectedIds.length} item(s).${res.blocked.length > 0 ? ` ${res.blocked.length} skipped.` : ''}`
        );
        await loadAll();
        if (selectedId) await loadDetail(selectedId);
      }
    }
  };

  const handleToggleGlobalAudit = async () => {
    const next = !showGlobalAudit;
    setShowGlobalAudit(next);
    if (next) {
      setLoadingGlobalAudit(true);
      const res = await adminService.getContentReviewAuditLogs(100);
      setLoadingGlobalAudit(false);
      if (res.error) setErrorMsg(res.error.message);
      else setGlobalAuditLogs(res.logs);
    }
  };

  const refreshAfterMutation = async (itemId: string, toastMsg: string) => {
    onToast?.(toastMsg);
    await Promise.all([loadAll(), loadDetail(itemId)]);
  };

  const handleApprove = async () => {
    if (!detail) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.approveContentReviewItem(detail.item.id);
    setBusy(false);
    if (res.error) setErrorMsg(res.error.message);
    else await refreshAfterMutation(detail.item.id, `Approved ${detail.item.id} (v${detail.item.currentVersion}).`);
  };

  const handlePublish = async () => {
    if (!detail) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.publishContentReviewItem(detail.item.id);
    setBusy(false);
    if (res.error) setErrorMsg(res.error.message);
    else await refreshAfterMutation(detail.item.id, `Published ${detail.item.id} (${res.item?.publishedVersionId}).`);
  };

  const handleArchive = async () => {
    if (!detail) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.archiveContentReviewItem(detail.item.id, 'Archived via Admin Control');
    setBusy(false);
    if (res.error) setErrorMsg(res.error.message);
    else await refreshAfterMutation(detail.item.id, `Archived ${detail.item.id}.`);
  };

  const handleResubmit = async () => {
    if (!detail) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.resubmitContentReviewItem(detail.item.id, undefined, 'Resubmitted after correction');
    setBusy(false);
    if (res.error) setErrorMsg(res.error.message);
    else await refreshAfterMutation(detail.item.id, `Resubmitted ${detail.item.id} as v${res.item?.currentVersion} for admin review.`);
  };

  const handleReasonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !reasonModal || !reasonText.trim()) return;
    if ((reasonModal.mode === 'REJECT' || reasonModal.mode === 'CORRECTION') && !isMeaningfulReason(reasonText)) {
      setErrorMsg(`A meaningful reason/feedback (at least ${MIN_REJECTION_REASON_LENGTH} characters and two words) is required.`);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    let res: { item?: ContentReviewItem; error?: { message: string } };
    if (reasonModal.mode === 'REJECT') {
      res = await adminService.rejectContentReviewItem(detail.item.id, reasonText.trim());
    } else if (reasonModal.mode === 'CORRECTION') {
      res = await adminService.requestContentCorrection(detail.item.id, reasonText.trim());
    } else if (reasonModal.mode === 'REVISION') {
      res = await adminService.requestContentRevision(detail.item.id, reasonText.trim());
    } else if (reasonModal.mode === 'UNPUBLISH') {
      res = await adminService.unpublishContentReviewItem(detail.item.id, reasonText.trim());
    } else {
      res = await adminService.rollbackContentReviewItem(
        detail.item.id,
        reasonModal.targetVersion || 1,
        reasonText.trim()
      );
    }
    setBusy(false);
    if (res.error) {
      setErrorMsg(res.error.message);
    } else {
      const label = reasonModal.mode;
      setReasonModal(null);
      setReasonText('');
      await refreshAfterMutation(detail.item.id, `${label} completed for ${detail.item.id}.`);
    }
  };

  const openEditor = () => {
    if (!detail) return;
    setEditDraft(JSON.parse(JSON.stringify(detail.item.content)));
    setEditReason('');
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.editContentReviewItem(detail.item.id, editDraft, editReason.trim() || undefined);
    setBusy(false);
    if (res.error) {
      setErrorMsg(res.error.message);
    } else {
      setIsEditing(false);
      await refreshAfterMutation(detail.item.id, `Saved edit as v${res.item?.currentVersion} and re-ran checks.`);
    }
  };

  return (
    <div className="space-y-5 text-left" data-testid="content-review-panel">
      {/* Header + Role Badge */}
      <div className="bg-app-card border border-app-line rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-black text-app-text">Content Review &amp; Approval</h2>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-app-primary/15 text-app-primary">
              Admin Governance
            </span>
          </div>
          <p className="text-xs text-app-text-muted mt-0.5">
            AI-generated lessons and practice questions require explicit Jifuno Admin approval and separate publication before reaching learners.
          </p>
        </div>
        {actor && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-app-surface border border-app-line font-bold text-app-text">
              Role: {actor.role}
            </span>
            {actor.role === 'read_only_admin' && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold">
                Read-Only Mode
              </span>
            )}
            {actor.role === 'content_admin' && (
              <span className="px-2.5 py-1 rounded-lg bg-app-surface border border-app-line text-app-text-muted font-semibold">
                Publish Auth: {actor.canPublishContent ? 'Granted' : 'Super Admin Only'}
              </span>
            )}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline ml-3 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* A. Review Overview KPI Cards */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {[
            { label: 'Total Generated', value: overview.totalGenerated, tone: 'text-app-text' },
            { label: 'Pending Review', value: overview.pendingAdminReview, tone: 'text-amber-600' },
            { label: 'Approved', value: overview.approvedCount, tone: 'text-emerald-600' },
            { label: 'Rejected', value: overview.rejectedCount, tone: 'text-rose-600' },
            { label: 'Revisions', value: overview.revisionRequired, tone: 'text-orange-600' },
            { label: 'Published', value: overview.publishedCount, tone: 'text-sky-600' },
            { label: 'Unverified Topics', value: overview.unverifiedTopicsCount, tone: 'text-purple-600' }
          ].map(card => (
            <div key={card.label} className="bg-app-card border border-app-line rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-app-text-muted">{card.label}</div>
              <div className={`text-xl font-black mt-1 ${card.tone}`}>{card.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* B. 10-Facet Filter Bar + Bulk Approval Bar */}
      <div className="bg-app-card border border-app-line rounded-2xl p-3 space-y-2.5">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
          <select aria-label="Filter by grade" value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">1. All Grades</option>
            {(overview?.facets.grades || []).map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select aria-label="Filter by learning area" value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">2. All Learning Areas</option>
            {(overview?.facets.learningAreas || []).map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select aria-label="Filter by strand" value={strandFilter} onChange={e => setStrandFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">3. All Strands</option>
            {(overview?.facets.strands || []).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Filter by sub-strand" value={subStrandFilter} onChange={e => setSubStrandFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">4. All Sub-Strands</option>
            {(overview?.facets.subStrands || []).map(ss => <option key={ss} value={ss}>{ss}</option>)}
          </select>
          <select aria-label="Filter by wave" value={waveFilter} onChange={e => setWaveFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">All Waves</option>
            {(overview?.facets.waves || []).map(w => <option key={w} value={String(w)}>Wave {w}</option>)}
          </select>
          <select aria-label="Filter by batch" value={batchFilter} onChange={e => setBatchFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">All Batches</option>
            {(overview?.facets.batchIds || []).map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select aria-label="Filter by lesson or topic" value={topicFilter} onChange={e => setTopicFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">5. All Topics / Lessons</option>
            {topicOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label="Filter by item type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">6. Lessons &amp; Questions</option>
            <option value="LESSON">Lessons Only</option>
            <option value="QUESTION">Questions Only</option>
          </select>
          <select aria-label="Filter by difficulty" value={difficultyFilter} onChange={e => setDifficultyFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">7. All Difficulties</option>
            <option value="CORE">CORE (Lessons)</option>
            <option value="EASY">EASY</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HARD">HARD</option>
            <option value="CHALLENGING">CHALLENGING</option>
          </select>
          <select aria-label="Filter by curriculum verification" value={scopeFilter} onChange={e => setScopeFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">8. All Verification Statuses</option>
            <option value="CROSS_REFERENCED_SCOPE">Cross-Referenced Scope</option>
            <option value="UNVERIFIED">UNVERIFIED</option>
          </select>
          <select aria-label="Filter by QA check status" value={qaFilter} onChange={e => setQaFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">9. All QA Check Statuses</option>
            <option value="PASS">QA Passed</option>
            <option value="FAIL">QA Failed</option>
          </select>
          <select aria-label="Filter by approval status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-semibold text-app-text">
            <option value="ALL">10. All Approval Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PENDING_ADMIN_REVIEW">PENDING_ADMIN_REVIEW</option>
            <option value="REVISION_REQUIRED">REVISION_REQUIRED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="APPROVED">APPROVED</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search id, topic, text..."
            className="col-span-2 bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs text-app-text"
          />
        </div>
        {/* Quick Queue Status Tabs + Controlled Bulk Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-app-line text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: `All (${overview?.totalGenerated ?? items.length})` },
              { id: 'PENDING_ADMIN_REVIEW', label: `Pending (${overview?.pendingAdminReview ?? 0})` },
              { id: 'APPROVED', label: `Approved (${overview?.approvedCount ?? 0})` },
              { id: 'REJECTED', label: `Rejected (${overview?.rejectedCount ?? 0})` },
              { id: 'PUBLISHED', label: `Published (${overview?.publishedCount ?? 0})` }
            ].map(pill => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                  statusFilter === pill.id
                    ? 'bg-app-primary text-white'
                    : 'bg-app-surface border border-app-line text-app-text-muted hover:text-app-text'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleToggleGlobalAudit}
            className="px-2.5 py-1 rounded-lg bg-app-surface border border-app-line text-app-text font-bold hover:border-app-primary cursor-pointer"
          >
            {showGlobalAudit ? 'Hide Global Audit Log' : 'Inspect Global Audit Log'}
          </button>
        </div>

        {canReview && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-app-line text-xs">
            <div className="flex items-center gap-2">
              <span className="text-app-text-muted">
                Selected for bulk review: <strong className="text-app-text">{selectedIds.length}</strong> item(s)
              </span>
              <button
                type="button"
                onClick={selectAllPendingInView}
                className="px-2 py-0.5 rounded bg-app-surface border border-app-line text-app-text font-semibold hover:border-app-primary cursor-pointer"
              >
                Select All Pending
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 rounded-lg bg-app-surface border border-app-line text-app-text font-semibold cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => openBulkModal('APPROVE')}
                className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
              >
                Bulk Approve ({selectedIds.length})
              </button>
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => openBulkModal('REJECT')}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer disabled:opacity-40"
              >
                Bulk Reject ({selectedIds.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Global Governance Audit History Panel */}
      {showGlobalAudit && (
        <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-2.5" data-testid="global-audit-log-panel">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wide text-app-text">
              Global Curriculum Governance Audit History ({globalAuditLogs.length})
            </h3>
            <button
              type="button"
              onClick={handleToggleGlobalAudit}
              className="text-xs font-bold text-app-text-muted hover:text-app-text cursor-pointer"
            >
              Close
            </button>
          </div>
          {loadingGlobalAudit ? (
            <div className="text-xs text-app-text-muted py-3">Loading audit history...</div>
          ) : globalAuditLogs.length === 0 ? (
            <div className="text-xs text-app-text-muted py-3">No review decisions recorded yet.</div>
          ) : (
            <div className="max-h-[260px] overflow-y-auto space-y-1.5 text-xs">
              {globalAuditLogs.map(log => (
                <div key={log.id} className="bg-app-surface border border-app-line rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-black text-app-text">{log.action}</span>{' '}
                    <span className="font-mono text-[11px] text-app-primary">{log.contentItemId}</span>{' '}
                    <span className="text-[11px] text-app-text-muted">
                      (v{log.versionNumber}) · {log.previousStatus || 'NONE'} → <strong>{log.newStatus}</strong>
                    </span>
                    <div className="text-[11px] text-app-text-muted">
                      Actor: <strong>{log.adminId}</strong> ({log.adminRole})
                      {log.reason ? ` · "${log.reason}"` : ''}
                    </div>
                  </div>
                  <span className="text-[10px] text-app-text-muted shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split View: Queue List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Queue */}
        <div className="lg:col-span-4 bg-app-card border border-app-line rounded-2xl p-3 space-y-2 max-h-[680px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-bold text-app-text-muted px-1">
            <span>Queue ({filteredItems.length})</span>
            {loading && <span>Loading...</span>}
          </div>
          {filteredItems.length === 0 && !loading && (
            <div className="text-xs text-app-text-muted p-4 text-center">No content items match your filters.</div>
          )}
          {filteredItems.map(item => {
            const active = item.id === selectedId;
            const checked = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2 ${
                  active
                    ? 'border-app-primary bg-app-primary/10'
                    : 'border-app-line bg-app-surface hover:border-app-primary/50'
                }`}
              >
                {canReview && (
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.id}`}
                    checked={checked}
                    onChange={() => toggleSelectItem(item.id)}
                    className="mt-1 cursor-pointer"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase text-app-text-muted">
                      {item.itemType} · v{item.currentVersion} · {item.difficulty}
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${STATUS_BADGE[item.status]}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-app-text mt-1 line-clamp-2">
                    {item.itemType === 'LESSON' ? item.content.title : item.content.prompt}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-app-text-muted mt-1.5">
                    <span>{item.gradeId} · {item.strand}</span>
                    <span className={item.scopeStatus === 'UNVERIFIED' ? 'text-purple-600 font-bold' : ''}>
                      {item.scopeStatus}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Right Detail Inspector */}
        <div className="lg:col-span-8 bg-app-card border border-app-line rounded-2xl p-4 space-y-4">
          {!detail ? (
            <div className="text-xs text-app-text-muted p-8 text-center">
              Select a lesson or practice question from the queue to inspect and review.
            </div>
          ) : (
            <>
              {/* Top Metadata + Action Buttons */}
              <div className="flex flex-col gap-3 border-b border-app-line pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-app-text">{detail.item.id}</span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${STATUS_BADGE[detail.item.status]}`}>
                        {detail.item.status}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-app-surface border border-app-line text-app-text-muted">
                        v{detail.item.currentVersion}
                      </span>
                      {detail.item.content.wave != null && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
                          Wave {detail.item.content.wave}
                        </span>
                      )}
                      {detail.item.content.batchId && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-app-surface border border-app-line text-app-text-muted">
                          {detail.item.content.batchId}
                        </span>
                      )}
                      {detail.item.content.verificationStatus && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/60 dark:text-purple-200">
                          {detail.item.content.verificationStatus}
                        </span>
                      )}
                      {detail.item.publishedVersionId && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                          Pub: {detail.item.publishedVersionId}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-app-text-muted mt-1">
                      {detail.item.gradeId} · {detail.item.learningArea} · {detail.item.strand} · {detail.item.subStrand}
                    </div>
                  </div>
                </div>

                {/* D. Admin Actions Bar */}
                <div className="flex flex-wrap gap-2">
                  {canReview && detail.item.status !== 'PUBLISHED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={openEditor}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-surface border border-app-line text-app-text hover:bg-app-card cursor-pointer disabled:opacity-50"
                    >
                      Edit Content
                    </button>
                  )}

                  {canReview && detail.item.status === 'PENDING_ADMIN_REVIEW' && (
                    <button
                      type="button"
                      disabled={busy || !detail.item.qualityChecks.checks_passed}
                      onClick={handleApprove}
                      title={!detail.item.qualityChecks.checks_passed ? 'Automated checks must pass before approval' : 'Approve item'}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
                    >
                      Approve
                    </button>
                  )}

                  {canReview && detail.item.status === 'PENDING_ADMIN_REVIEW' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { setReasonText(''); setReasonModal({ mode: 'CORRECTION' }); }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer disabled:opacity-50"
                    >
                      Request Correction
                    </button>
                  )}

                  {canReview && detail.item.status === 'REVISION_REQUIRED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResubmit}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                    >
                      Resubmit for Review
                    </button>
                  )}

                  {canReview && detail.item.status !== 'PUBLISHED' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => { setReasonText(''); setReasonModal({ mode: 'REVISION' }); }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-600 text-white hover:bg-orange-700 cursor-pointer disabled:opacity-50"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => { setReasonText(''); setReasonModal({ mode: 'REJECT' }); }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleArchive}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-600 text-white hover:bg-zinc-700 cursor-pointer disabled:opacity-50"
                      >
                        Archive
                      </button>
                    </>
                  )}

                  {canPublish && detail.item.status === 'APPROVED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublish}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer disabled:opacity-50"
                    >
                      Publish Approved Version
                    </button>
                  )}

                  {!canPublish && detail.item.status === 'APPROVED' && (
                    <span
                      data-testid="publish-restricted-badge"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-app-line text-app-text-muted"
                      title="Only Super Admins (or explicitly authorized publishers) can publish approved lessons."
                    >
                      🔒 Publish Restricted (Super Admin Only)
                    </span>
                  )}

                  {canPublish && detail.item.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { setReasonText(''); setReasonModal({ mode: 'UNPUBLISH' }); }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                  )}
                </div>
              </div>

              {/* Inspector Sub-Tabs */}
              <div className="flex gap-1.5 border-b border-app-line pb-2">
                {(['PREVIEW', 'QUALITY', 'VERSIONS', 'AUDIT'] as const).map(tab => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDetailTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      detailTab === tab
                        ? 'bg-app-primary text-white'
                        : 'bg-app-surface text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    {tab === 'PREVIEW' && 'Content Preview'}
                    {tab === 'QUALITY' && 'Quality & Provenance'}
                    {tab === 'VERSIONS' && `Versions (${detail.versions.length})`}
                    {tab === 'AUDIT' && `Audit Trail (${detail.auditLogs.length})`}
                  </button>
                ))}
              </div>

              {/* B. Content Preview Tab */}
              {detailTab === 'PREVIEW' && (
                <div className="space-y-4 text-xs" data-testid="content-preview-pane">
                  {detail.item.itemType === 'LESSON' ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-black text-app-text text-sm">{detail.item.content.title}</div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-app-surface border border-app-line text-app-text-muted">
                          Difficulty: {detail.item.difficulty}
                        </span>
                      </div>

                      {/* Learning Objectives (supports learning_objectives, learningObjectives, and singular learningObjective) */}
                      {(() => {
                        const objectives =
                          detail.item.content.learning_objectives && detail.item.content.learning_objectives.length > 0
                            ? detail.item.content.learning_objectives
                            : detail.item.content.learningObjectives && detail.item.content.learningObjectives.length > 0
                              ? detail.item.content.learningObjectives
                              : detail.item.content.learningObjective
                                ? [detail.item.content.learningObjective]
                                : [];
                        if (objectives.length === 0) return null;
                        return (
                          <div className="bg-app-surface border border-app-line rounded-xl p-3">
                            <div className="font-bold text-app-text mb-1">Learning Objectives</div>
                            <ul className="list-disc pl-4 space-y-1 text-app-text-muted">
                              {objectives.map((obj, idx) => (
                                <li key={idx}>{obj}</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}

                      {detail.item.content.introduction && (
                        <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                          <div className="font-bold text-app-text">Lesson Introduction</div>
                          <p className="text-app-text-muted leading-relaxed">{detail.item.content.introduction}</p>
                        </div>
                      )}

                      {/* KICD Learning Outcomes Mapping */}
                      {detail.item.content.outcomeMappings && detail.item.content.outcomeMappings.length > 0 && (
                        <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1.5">
                          <div className="font-bold text-app-text">
                            KICD Learning Outcomes ({detail.item.content.outcomeMappings.length})
                          </div>
                          <ul className="space-y-1 text-app-text-muted">
                            {detail.item.content.outcomeMappings.map((om, idx) => (
                              <li key={om.outcomeCode || idx} className="flex items-start gap-2">
                                <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-app-card border border-app-line text-app-primary shrink-0">
                                  {om.outcomeCode}
                                </span>
                                <span className="flex-1 text-app-text">{om.summary}</span>
                                {om.printedPages && om.printedPages.length > 0 && (
                                  <span className="text-[10px] text-app-text-muted shrink-0">
                                    pp. {om.printedPages.join(', ')}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Prerequisites & Kenyan Context */}
                      {(detail.item.content.kenyanContext || (detail.item.content.prerequisites && detail.item.content.prerequisites.length > 0)) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {detail.item.content.kenyanContext && (
                            <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                              <div className="font-bold text-app-text">Kenyan Real-Life Context</div>
                              <p className="text-app-text-muted leading-relaxed">{detail.item.content.kenyanContext}</p>
                            </div>
                          )}
                          {detail.item.content.prerequisites && detail.item.content.prerequisites.length > 0 && (
                            <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                              <div className="font-bold text-app-text">Prerequisites</div>
                              <ul className="list-disc pl-4 space-y-0.5 text-app-text-muted">
                                {detail.item.content.prerequisites.map((pre, idx) => (
                                  <li key={idx}>{pre}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                        <div className="font-bold text-app-text">Lesson Explanation</div>
                        <p className="text-app-text leading-relaxed">{detail.item.content.explanation}</p>
                      </div>

                      {/* Worked Examples (supports plural workedExamples[] and legacy singular worked_example) */}
                      {(() => {
                        const examples =
                          detail.item.content.workedExamples && detail.item.content.workedExamples.length > 0
                            ? detail.item.content.workedExamples
                            : detail.item.content.worked_example
                              ? [detail.item.content.worked_example]
                              : [];
                        if (examples.length === 0) return null;
                        return (
                          <div className="space-y-2">
                            {examples.map((ex, idx) => (
                              <div key={idx} className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2">
                                <div className="font-bold text-app-text">
                                  Worked Example{examples.length > 1 ? ` ${idx + 1}` : ''}
                                </div>
                                <p className="font-semibold text-app-text">{ex.problem}</p>
                                <ol className="list-decimal pl-4 space-y-1 text-app-text-muted">
                                  {ex.steps.map((s, i) => (
                                    <li key={i}>{s}</li>
                                  ))}
                                </ol>
                                <div className="font-bold text-emerald-700 dark:text-emerald-400">
                                  Answer: {ex.answer}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Interactive Activities */}
                      {detail.item.content.interactiveActivities && detail.item.content.interactiveActivities.length > 0 && (
                        <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2">
                          <div className="font-bold text-app-text">
                            Interactive Activities ({detail.item.content.interactiveActivities.length})
                          </div>
                          {detail.item.content.interactiveActivities.map((act, idx) => (
                            <div key={idx} className="border-t first:border-t-0 border-app-line pt-2 first:pt-0 space-y-1">
                              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-app-card border border-app-line text-app-text-muted">
                                {act.type}
                              </span>
                              <p className="text-app-text">{act.instructions}</p>
                              {act.mobileFriendlyTip && (
                                <p className="text-[11px] text-app-text-muted">Tip: {act.mobileFriendlyTip}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Embedded Practice Questions with Answers, Explanations & Difficulty Levels */}
                      {detail.item.content.practiceQuestions && detail.item.content.practiceQuestions.length > 0 && (
                        <div className="space-y-2.5" data-testid="lesson-practice-questions-preview">
                          <div className="font-bold text-app-text">
                            Embedded Practice Questions ({detail.item.content.practiceQuestions.length})
                          </div>
                          {detail.item.content.practiceQuestions.map((pq, qIdx) => (
                            <div key={pq.id || qIdx} className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold text-app-text-muted">
                                  Q{qIdx + 1} · {pq.id} ({pq.type})
                                </span>
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-app-card border border-app-line text-app-text">
                                  Difficulty: {pq.difficulty}
                                </span>
                              </div>
                              <p className="font-bold text-app-text">{pq.prompt}</p>
                              {(pq.options || []).length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {(pq.options || []).map((opt, oIdx) => {
                                    const isCorrect = opt === pq.correctAnswer;
                                    const letter = String.fromCharCode(65 + oIdx);
                                    return (
                                      <div
                                        key={oIdx}
                                        className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                                          isCorrect
                                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                            : 'border-app-line bg-app-card text-app-text'
                                        }`}
                                      >
                                        <span className="font-black mr-1.5">{letter}:</span>
                                        {opt} {isCorrect && '✓ (Correct)'}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="px-2.5 py-1.5 rounded-lg border border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold">
                                  <strong className="mr-1.5">Expected Answer:</strong>
                                  {pq.correctAnswer} ✓
                                </div>
                              )}
                              <div className="text-[11px] text-app-text-muted bg-app-card border border-app-line rounded-lg px-2.5 py-1.5">
                                <strong className="text-app-text">Explanation:</strong> {pq.explanation}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-app-text">Practice Question</span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-app-card border border-app-line">
                            Difficulty: {detail.item.difficulty}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-app-text">{detail.item.content.prompt}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {Object.entries(detail.item.content.options || {}).map(([key, val]) => {
                            const isCorrect = key === detail.item.content.correct_option;
                            return (
                              <div
                                key={key}
                                className={`px-3 py-2 rounded-lg border font-semibold ${
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                    : 'border-app-line bg-app-card text-app-text'
                                }`}
                              >
                                <span className="font-black mr-1.5">{key}:</span>
                                {val} {isCorrect && '✓ (Correct)'}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                        <div className="font-bold text-app-text">Answer Explanation</div>
                        <p className="text-app-text">{detail.item.content.answer_explanation}</p>
                      </div>
                    </>
                  )}

                  {/* Curriculum Scope References */}
                  <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                    <div className="font-bold text-app-text">Curriculum Scope References</div>
                    <div className="text-app-text-muted">
                      Topic: <strong className="text-app-text">{detail.item.topicTitle}</strong> ({detail.item.topicId}) · Status:{' '}
                      <strong className={detail.item.scopeStatus === 'UNVERIFIED' ? 'text-purple-600' : 'text-emerald-600'}>
                        {detail.item.scopeStatus}
                      </strong>
                    </div>
                    {detail.item.scopeSourceUrls.length > 0 && (
                      <div className="text-[11px] text-app-text-muted break-all">
                        Scope URLs (topic names only): {detail.item.scopeSourceUrls.join(' | ')}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* C. Quality Information & Provenance Tab */}
              {detailTab === 'QUALITY' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="bg-app-surface border border-app-line rounded-xl p-3">
                      <div className="font-bold text-app-text">Mathematics Verification</div>
                      <div className="text-app-text-muted mt-1">
                        {detail.item.qualityChecks.math_status || 'N/A'}
                        {detail.item.qualityChecks.recomputed_answer ? ` (Recomputed: ${detail.item.qualityChecks.recomputed_answer})` : ''}
                      </div>
                    </div>
                    <div className="bg-app-surface border border-app-line rounded-xl p-3">
                      <div className="font-bold text-app-text">Distractor Check</div>
                      <div className="text-app-text-muted mt-1">{detail.item.qualityChecks.distractor_note || 'N/A'}</div>
                    </div>
                    <div className="bg-app-surface border border-app-line rounded-xl p-3">
                      <div className="font-bold text-app-text">Reading Level / Question Clarity</div>
                      <div className="text-app-text-muted mt-1">
                        {detail.item.itemType === 'LESSON'
                          ? `FKGL: ${detail.item.qualityChecks.fkgl ?? 'N/A'} (${detail.item.qualityChecks.reading_level_note})`
                          : `Max sentence: ${detail.item.qualityChecks.max_sentence_words ?? 'N/A'} words (${detail.item.qualityChecks.clarity_note})`}
                      </div>
                    </div>
                    <div className="bg-app-surface border border-app-line rounded-xl p-3">
                      <div className="font-bold text-app-text">Duplicate &amp; Kenyan Context</div>
                      <div className="text-app-text-muted mt-1">
                        Duplicates: {detail.item.qualityChecks.duplicate_ok ? 'PASS' : 'FAIL'} · Kenyan Context:{' '}
                        {detail.item.qualityChecks.kenyan_context_ok ? 'PASS' : 'FAIL'}
                      </div>
                    </div>
                    <div className="bg-app-surface border border-app-line rounded-xl p-3 sm:col-span-2">
                      <div className="font-bold text-app-text">Similarity Check &amp; Limitations</div>
                      <div className="text-app-text-muted mt-1">
                        Score: {detail.item.qualityChecks.similarity_score} · Sources Compared:{' '}
                        {detail.item.qualityChecks.similarity_sources_compared.join(', ') || 'None'}
                      </div>
                      <div className="text-[11px] text-app-text-muted mt-1">
                        {detail.item.qualityChecks.similarity_note}
                      </div>
                    </div>
                    <div className="bg-app-surface border border-app-line rounded-xl p-3 sm:col-span-2">
                      <div className="font-bold text-app-text">Template Variety &amp; Scope Verification</div>
                      <div className="text-app-text-muted mt-1">
                        Max Stem Share:{' '}
                        {detail.item.qualityChecks.template_variety_share != null
                          ? `${Math.round(detail.item.qualityChecks.template_variety_share * 100)}%`
                          : 'N/A'}{' '}
                        · Flagged (&gt;50%): {detail.item.qualityChecks.template_variety_flagged ? 'YES' : 'NO'} · Scope:{' '}
                        {detail.item.qualityChecks.scope_status}
                      </div>
                    </div>
                  </div>

                  {/* Provenance Record */}
                  <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1">
                    <div className="font-bold text-app-text">AI Generation Provenance</div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] text-app-text-muted">
                      <div><strong>source_ids:</strong> {detail.item.provenance.source_ids.join(', ') || 'None'}</div>
                      <div><strong>scope_use_only:</strong> {String(detail.item.provenance.scope_use_only)}</div>
                      <div><strong>licence:</strong> {detail.item.provenance.licence}</div>
                      <div><strong>author_type:</strong> {detail.item.provenance.author_type}</div>
                      <div><strong>model:</strong> {detail.item.provenance.model}</div>
                      <div><strong>generation_date:</strong> {detail.item.provenance.generation_date}</div>
                      <div><strong>reviewer:</strong> {detail.item.provenance.reviewer || 'null (unreviewed)'}</div>
                      <div><strong>status:</strong> {detail.item.provenance.status}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Version History + Rollback Tab */}
              {detailTab === 'VERSIONS' && (
                <div className="space-y-2.5 text-xs">
                  {detail.versions.slice().reverse().map(v => (
                    <div key={v.versionNumber} className="bg-app-surface border border-app-line rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-app-text">
                          Version v{v.versionNumber}{' '}
                          <span className="text-[10px] font-semibold text-app-text-muted">
                            ({v.statusAtSnapshot} · {v.wasApproved ? 'Approved Snapshot' : 'Unapproved'})
                          </span>
                        </div>
                        <div className="text-[11px] text-app-text-muted mt-0.5">
                          By {v.createdBy} · {new Date(v.createdAt).toLocaleString()}
                          {v.revisionFeedback ? ` · Feedback: "${v.revisionFeedback}"` : ''}
                        </div>
                      </div>
                      {isSuperAdmin && v.wasApproved && detail.item.publishedVersion !== v.versionNumber && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setReasonText('');
                            setReasonModal({ mode: 'ROLLBACK', targetVersion: v.versionNumber });
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Rollback to v{v.versionNumber}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Immutable Audit Trail Tab */}
              {detailTab === 'AUDIT' && (
                <div className="space-y-2 text-xs max-h-[380px] overflow-y-auto">
                  {detail.auditLogs.map(log => (
                    <div key={log.id} className="bg-app-surface border border-app-line rounded-xl p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-app-text">
                          {log.action} (v{log.versionNumber})
                        </span>
                        <span className="text-[10px] text-app-text-muted">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-app-text-muted mt-0.5">
                        Admin: <strong>{log.adminId}</strong> ({log.adminRole}) · {log.previousStatus || 'NONE'} →{' '}
                        <strong>{log.newStatus}</strong>
                      </div>
                      {log.reason && <div className="text-[11px] text-app-text mt-1">Reason: {log.reason}</div>}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Reason / Feedback Modal (Reject, Request Revision, Unpublish, Rollback) */}
      {reasonModal && detail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleReasonSubmit}
            className="bg-app-card border border-app-line rounded-2xl p-5 w-full max-w-md space-y-3 shadow-xl"
          >
            <h3 className="text-sm font-black text-app-text">
              {reasonModal.mode === 'REJECT' && 'Reject Content Item'}
              {reasonModal.mode === 'CORRECTION' && 'Request Content Correction (Hold for Resubmission)'}
              {reasonModal.mode === 'REVISION' && 'Request AI Revision'}
              {reasonModal.mode === 'UNPUBLISH' && 'Unpublish Content Item'}
              {reasonModal.mode === 'ROLLBACK' && `Rollback to Version v${reasonModal.targetVersion}`}
            </h3>
            <p className="text-xs text-app-text-muted">
              A clear, meaningful reason is required and recorded in the immutable admin audit log
              {reasonModal.mode === 'REJECT' ? ` (minimum ${MIN_REJECTION_REASON_LENGTH} characters).` : '.'}
            </p>
            <textarea
              required
              minLength={reasonModal.mode === 'REJECT' ? MIN_REJECTION_REASON_LENGTH : 1}
              rows={4}
              value={reasonText}
              onChange={e => setReasonText(e.target.value)}
              placeholder={
                reasonModal.mode === 'REVISION'
                  ? 'Describe what the content generator should revise...'
                  : 'Enter meaningful governance reason (e.g. mathematical step or KICD alignment issue)...'
              }
              className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-xs text-app-text"
            />
            {reasonModal.mode === 'REJECT' && (
              <div className={`text-[11px] font-semibold ${reasonText.trim().length >= MIN_REJECTION_REASON_LENGTH ? 'text-emerald-600' : 'text-amber-600'}`}>
                {reasonText.trim().length} / {MIN_REJECTION_REASON_LENGTH} minimum characters
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-surface border border-app-line text-app-text cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  busy ||
                  !reasonText.trim() ||
                  (reasonModal.mode === 'REJECT' && reasonText.trim().length < MIN_REJECTION_REASON_LENGTH)
                }
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-primary text-white cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Submitting...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Content Modal */}
      {isEditing && detail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-app-card border border-app-line rounded-2xl p-5 w-full max-w-lg space-y-3 shadow-xl max-h-[85vh] overflow-y-auto"
          >
            <h3 className="text-sm font-black text-app-text">Edit Content Before Approval ({detail.item.id})</h3>
            {detail.item.itemType === 'LESSON' ? (
              <>
                <label className="block text-xs font-bold text-app-text">
                  Lesson Title
                  <input
                    type="text"
                    value={editDraft.title || ''}
                    onChange={e => setEditDraft(d => ({ ...d, title: e.target.value }))}
                    className="mt-1 w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-normal"
                  />
                </label>
                <label className="block text-xs font-bold text-app-text">
                  Lesson Explanation
                  <textarea
                    rows={5}
                    value={editDraft.explanation || ''}
                    onChange={e => setEditDraft(d => ({ ...d, explanation: e.target.value }))}
                    className="mt-1 w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-normal"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="block text-xs font-bold text-app-text">
                  Question Prompt
                  <textarea
                    rows={3}
                    value={editDraft.prompt || ''}
                    onChange={e => setEditDraft(d => ({ ...d, prompt: e.target.value }))}
                    className="mt-1 w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-normal"
                  />
                </label>
                <label className="block text-xs font-bold text-app-text">
                  Answer Explanation
                  <textarea
                    rows={3}
                    value={editDraft.answer_explanation || ''}
                    onChange={e => setEditDraft(d => ({ ...d, answer_explanation: e.target.value }))}
                    className="mt-1 w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-normal"
                  />
                </label>
              </>
            )}
            <label className="block text-xs font-bold text-app-text">
              Edit Summary (logged in audit trail)
              <input
                type="text"
                value={editReason}
                onChange={e => setEditReason(e.target.value)}
                placeholder="e.g. Clarified wording for Grade 7 learners"
                className="mt-1 w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-normal"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-surface border border-app-line text-app-text cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-primary text-white cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save New Version & Re-Check'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Controlled Bulk Review Confirmation Modal (Approve or Reject) */}
      {bulkModalMode && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-app-card border border-app-line rounded-2xl p-5 w-full max-w-lg space-y-3 shadow-xl">
            <h3 className="text-sm font-black text-app-text">
              {bulkModalMode === 'APPROVE'
                ? 'Confirm Controlled Bulk Approval'
                : 'Confirm Controlled Bulk Rejection'}
            </h3>
            <p className="text-xs text-app-text-muted">
              {bulkModalMode === 'APPROVE' ? (
                <>
                  You are about to approve <strong className="text-app-text">{selectedIds.length}</strong> selected item(s).
                  Items that failed automated QA or are not in <code>PENDING_ADMIN_REVIEW</code> will be skipped automatically.
                  Each decision is individually audited. <strong>Nothing will be published</strong> — publication remains a separate Super Admin action.
                </>
              ) : (
                <>
                  You are about to reject <strong className="text-app-text">{selectedIds.length}</strong> selected item(s).
                  A meaningful rejection reason (minimum {MIN_REJECTION_REASON_LENGTH} characters) is required and will be recorded on every item&apos;s immutable audit log.
                </>
              )}
            </p>
            <div className="max-h-28 overflow-y-auto bg-app-surface border border-app-line rounded-xl p-2 text-[11px] font-mono text-app-text-muted space-y-0.5">
              {selectedIds.map(id => (
                <div key={id}>{id}</div>
              ))}
            </div>
            <label className="block text-xs font-bold text-app-text">
              {bulkModalMode === 'APPROVE' ? 'Reviewer Note (optional, logged per item)' : `Rejection Reason (required, min ${MIN_REJECTION_REASON_LENGTH} chars)`}
              <textarea
                rows={3}
                value={bulkReasonOrNote}
                onChange={e => setBulkReasonOrNote(e.target.value)}
                placeholder={
                  bulkModalMode === 'APPROVE'
                    ? 'e.g. Verified KICD Grade 7 alignment and worked examples'
                    : 'Explain why these items are being rejected...'
                }
                className="mt-1 w-full bg-app-surface border border-app-line rounded-xl p-2 text-xs font-normal text-app-text"
              />
            </label>
            {bulkModalMode === 'REJECT' && (
              <div className={`text-[11px] font-semibold ${bulkReasonOrNote.trim().length >= MIN_REJECTION_REASON_LENGTH ? 'text-emerald-600' : 'text-amber-600'}`}>
                {bulkReasonOrNote.trim().length} / {MIN_REJECTION_REASON_LENGTH} minimum characters
              </div>
            )}
            <label className="flex items-start gap-2 text-xs text-app-text cursor-pointer">
              <input
                type="checkbox"
                checked={bulkConfirmChecked}
                onChange={e => setBulkConfirmChecked(e.target.checked)}
                className="mt-0.5 cursor-pointer"
              />
              <span>
                I confirm that I have reviewed the selected {selectedIds.length} item(s) and want to apply this controlled bulk{' '}
                {bulkModalMode === 'APPROVE' ? 'approval' : 'rejection'}.
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkModalMode(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-surface border border-app-line text-app-text cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  !bulkConfirmChecked ||
                  (bulkModalMode === 'REJECT' && bulkReasonOrNote.trim().length < MIN_REJECTION_REASON_LENGTH)
                }
                onClick={handleBulkConfirmSubmit}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer disabled:opacity-40 ${
                  bulkModalMode === 'APPROVE'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {busy
                  ? 'Processing...'
                  : bulkModalMode === 'APPROVE'
                    ? `Confirm Bulk Approve (${selectedIds.length})`
                    : `Confirm Bulk Reject (${selectedIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
