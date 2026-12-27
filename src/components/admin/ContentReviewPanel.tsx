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

  // 12 Filters (including Batch and Language)
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [strandFilter, setStrandFilter] = useState('ALL');
  const [subStrandFilter, setSubStrandFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [languageFilter, setLanguageFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [scopeFilter, setScopeFilter] = useState<string>('ALL');
  const [qaFilter, setQaFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Bulk selection + explicit confirmation modals
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [showBulkPublishConfirm, setShowBulkPublishConfirm] = useState(false);

  // Action modals / forms
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reasonModal, setReasonModal] = useState<{
    mode: 'REJECT' | 'REVISION' | 'UNPUBLISH' | 'ROLLBACK';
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
  }, [gradeFilter, areaFilter, strandFilter, subStrandFilter, statusFilter, typeFilter, search, selectedId]);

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

  // Apply client-side facets for Topic/Lesson, Batch, Language, Difficulty, Curriculum Verification, and QA Check Status
  const topicOptions = Array.from(new Set(items.map(i => i.topicId))).sort();
  const batchOptions = Array.from(new Set(items.map(i => i.batchId).filter((b): b is string => Boolean(b)))).sort();
  const filteredItems = items.filter(item => {
    if (topicFilter !== 'ALL' && item.topicId !== topicFilter) return false;
    if (batchFilter !== 'ALL' && item.batchId !== batchFilter) return false;
    if (languageFilter !== 'ALL') {
      const mode = item.languageMode || (item.content.swahili_prompt ? 'BILINGUAL_EN_SW' : 'EN_ONLY');
      if (languageFilter === 'BILINGUAL_EN_SW' && mode !== 'BILINGUAL_EN_SW') return false;
      if (languageFilter === 'EN_ONLY' && mode !== 'EN_ONLY') return false;
      if (languageFilter === 'SW_ONLY' && mode !== 'SW_ONLY') return false;
    }
    if (difficultyFilter !== 'ALL' && item.difficulty !== difficultyFilter) return false;
    if (scopeFilter !== 'ALL' && item.scopeStatus !== scopeFilter) return false;
    if (qaFilter === 'PASS' && !item.qualityChecks.checks_passed) return false;
    if (qaFilter === 'FAIL' && item.qualityChecks.checks_passed) return false;
    return true;
  });

  const toggleSelectItem = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const eligibleFilteredIds = filteredItems
    .filter(item => item.status === 'PENDING_ADMIN_REVIEW' && item.qualityChecks.checks_passed)
    .map(item => item.id);

  const eligibleLessonIds = filteredItems
    .filter(
      item =>
        item.itemType === 'LESSON' &&
        item.status === 'PENDING_ADMIN_REVIEW' &&
        item.qualityChecks.checks_passed
    )
    .map(item => item.id);

  const eligibleQuestionIds = filteredItems
    .filter(
      item =>
        item.itemType === 'QUESTION' &&
        item.status === 'PENDING_ADMIN_REVIEW' &&
        item.qualityChecks.checks_passed
    )
    .map(item => item.id);

  const approvedFilteredIds = filteredItems
    .filter(item => item.status === 'APPROVED')
    .map(item => item.id);

  const selectedApprovedIds = selectedIds.filter(id => approvedFilteredIds.includes(id));

  const allEligibleSelected =
    eligibleFilteredIds.length > 0 && eligibleFilteredIds.every(id => selectedIds.includes(id));

  const toggleSelectAllEligible = () => {
    if (allEligibleSelected) {
      setSelectedIds(prev => prev.filter(id => !eligibleFilteredIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...eligibleFilteredIds])));
    }
  };

  const selectAllEligibleLessons = () => {
    setSelectedIds(Array.from(new Set([...selectedIds, ...eligibleLessonIds])));
  };

  const selectAllEligibleQuestions = () => {
    setSelectedIds(Array.from(new Set([...selectedIds, ...eligibleQuestionIds])));
  };

  const selectAllApprovedForPublish = () => {
    setSelectedIds(Array.from(new Set([...selectedIds, ...approvedFilteredIds])));
  };

  const handleBulkApproveConfirm = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.bulkApproveContentReviewItems(selectedIds, true);
    setBusy(false);
    setShowBulkConfirm(false);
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
  };

  const handleBulkPublishConfirm = async () => {
    if (selectedApprovedIds.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.bulkPublishContentReviewItems(selectedApprovedIds, true);
    setBusy(false);
    setShowBulkPublishConfirm(false);
    if (res.error) {
      setErrorMsg(res.error.message);
    } else {
      setSelectedIds([]);
      onToast?.(
        `Bulk published ${res.publishedIds.length} approved item(s).${res.blocked.length > 0 ? ` ${res.blocked.length} skipped/blocked.` : ''}`
      );
      await loadAll();
      if (selectedId) await loadDetail(selectedId);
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

  const handleReasonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !reasonModal || !reasonText.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    let res: { item?: ContentReviewItem; error?: { message: string } };
    if (reasonModal.mode === 'REJECT') {
      res = await adminService.rejectContentReviewItem(detail.item.id, reasonText.trim());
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-black text-slate-900 dark:text-slate-100">Content Review &amp; Approval</h2>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              Admin Governance
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            AI-generated lessons and practice questions require explicit Jifuno Admin approval and separate publication before reaching learners.
          </p>
        </div>
        {actor && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100">
              Role: {actor.role}
            </span>
            {actor.role === 'read_only_admin' && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-bold">
                Read-Only Mode
              </span>
            )}
            {actor.role === 'content_admin' && (
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold">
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
            { label: 'Total Generated', value: overview.totalGenerated, tone: 'text-slate-900 dark:text-slate-100' },
            { label: 'Pending Review', value: overview.pendingAdminReview, tone: 'text-amber-700 dark:text-amber-400' },
            { label: 'Approved', value: overview.approvedCount, tone: 'text-emerald-700 dark:text-emerald-400' },
            { label: 'Rejected', value: overview.rejectedCount, tone: 'text-rose-700 dark:text-rose-400' },
            { label: 'Revisions', value: overview.revisionRequired, tone: 'text-orange-700 dark:text-orange-400' },
            { label: 'Published', value: overview.publishedCount, tone: 'text-sky-700 dark:text-sky-400' },
            { label: 'Unverified Topics', value: overview.unverifiedTopicsCount, tone: 'text-purple-700 dark:text-purple-400' }
          ].map(card => (
            <div key={card.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">{card.label}</div>
              <div className={`text-xl font-black mt-1 ${card.tone}`}>{card.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* B. 10-Facet Filter Bar + Bulk Approval Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 space-y-2.5">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
          <select aria-label="Filter by grade" value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">1. All Grades</option>
            {(overview?.facets.grades || []).map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select aria-label="Filter by learning area" value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">2. All Learning Areas</option>
            {(overview?.facets.learningAreas || []).map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select aria-label="Filter by strand" value={strandFilter} onChange={e => setStrandFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">3. All Strands</option>
            {(overview?.facets.strands || []).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Filter by sub-strand" value={subStrandFilter} onChange={e => setSubStrandFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">4. All Sub-Strands</option>
            {(overview?.facets.subStrands || []).map(ss => <option key={ss} value={ss}>{ss}</option>)}
          </select>
          <select aria-label="Filter by lesson or topic" value={topicFilter} onChange={e => setTopicFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">5. All Topics / Lessons</option>
            {topicOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label="Filter by item type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">6. Lessons &amp; Questions</option>
            <option value="LESSON">Lessons Only</option>
            <option value="QUESTION">Questions Only</option>
          </select>
          <select aria-label="Filter by difficulty" value={difficultyFilter} onChange={e => setDifficultyFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">7. All Difficulties</option>
            <option value="CORE">CORE (Lessons)</option>
            <option value="EASY">EASY</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HARD">HARD</option>
            <option value="CHALLENGING">CHALLENGING</option>
          </select>
          <select aria-label="Filter by curriculum verification" value={scopeFilter} onChange={e => setScopeFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">8. All Verification Statuses</option>
            <option value="CROSS_REFERENCED_SCOPE">Cross-Referenced Scope</option>
            <option value="UNVERIFIED">UNVERIFIED</option>
          </select>
          <select aria-label="Filter by QA check status" value={qaFilter} onChange={e => setQaFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">9. All QA Check Statuses</option>
            <option value="PASS">QA Passed</option>
            <option value="FAIL">QA Failed</option>
          </select>
          <select aria-label="Filter by approval status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">10. All Approval Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PENDING_ADMIN_REVIEW">PENDING_ADMIN_REVIEW</option>
            <option value="REVISION_REQUIRED">REVISION_REQUIRED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="APPROVED">APPROVED</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
          <select aria-label="Filter by batch" value={batchFilter} onChange={e => setBatchFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">11. All Batches</option>
            {batchOptions.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select aria-label="Filter by language" value={languageFilter} onChange={e => setLanguageFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <option value="ALL">12. All Languages</option>
            <option value="BILINGUAL_EN_SW">Bilingual (EN + SW)</option>
            <option value="EN_ONLY">English Only</option>
            <option value="SW_ONLY">Kiswahili Only</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search id, topic, text..."
            className="col-span-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
        {canReview && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  aria-label="Select all eligible items"
                  checked={allEligibleSelected}
                  disabled={eligibleFilteredIds.length === 0}
                  onChange={toggleSelectAllEligible}
                  className="cursor-pointer"
                />
                <span>Select All ({eligibleFilteredIds.length})</span>
              </label>
              {eligibleLessonIds.length > 0 && eligibleLessonIds.length !== eligibleFilteredIds.length && (
                <button
                  type="button"
                  onClick={selectAllEligibleLessons}
                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer hover:border-emerald-500"
                >
                  Select All Lessons ({eligibleLessonIds.length})
                </button>
              )}
              {eligibleQuestionIds.length > 0 && eligibleQuestionIds.length !== eligibleFilteredIds.length && (
                <button
                  type="button"
                  onClick={selectAllEligibleQuestions}
                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer hover:border-emerald-500"
                >
                  Select All Questions ({eligibleQuestionIds.length})
                </button>
              )}
              {canPublish && approvedFilteredIds.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllApprovedForPublish}
                  className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-900/30 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 font-semibold cursor-pointer hover:border-sky-500"
                >
                  Select All Approved ({approvedFilteredIds.length})
                </button>
              )}
              <span className="text-slate-600 dark:text-slate-400">
                Selected: <strong className="text-slate-900 dark:text-slate-100">{selectedIds.length}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => setShowBulkConfirm(true)}
                className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
              >
                Bulk Approve Selected ({selectedIds.length})
              </button>
              {canPublish && approvedFilteredIds.length > 0 && (
                <button
                  type="button"
                  disabled={busy || selectedApprovedIds.length === 0}
                  onClick={() => setShowBulkPublishConfirm(true)}
                  className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold hover:bg-sky-700 cursor-pointer disabled:opacity-40"
                >
                  Bulk Publish Approved ({selectedApprovedIds.length})
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Split View: Queue List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Queue */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 space-y-2 max-h-[680px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400 px-1">
            <span>Queue ({filteredItems.length})</span>
            {loading && <span>Loading...</span>}
          </div>
          {filteredItems.length === 0 && !loading && (
            <div className="text-xs text-slate-600 dark:text-slate-400 p-4 text-center">No content items match your filters.</div>
          )}
          {filteredItems.map(item => {
            const active = item.id === selectedId;
            const checked = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2 ${
                  active
                    ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-emerald-500/60 dark:hover:border-emerald-400/50'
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
                    <span className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-400">
                      {item.itemType} · v{item.currentVersion} · {item.difficulty}
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${STATUS_BADGE[item.status]}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1 line-clamp-2">
                    {item.itemType === 'LESSON' ? item.content.title : item.content.prompt}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400 mt-1.5">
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
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-4">
          {!detail ? (
            <div className="text-xs text-slate-600 dark:text-slate-400 p-8 text-center">
              Select a lesson or practice question from the queue to inspect and review.
            </div>
          ) : (
            <>
              {/* Top Metadata + Action Buttons */}
              <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100">{detail.item.id}</span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${STATUS_BADGE[detail.item.status]}`}>
                        {detail.item.status}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                        v{detail.item.currentVersion}
                      </span>
                      {detail.item.publishedVersionId && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300">
                          Pub: {detail.item.publishedVersionId}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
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
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-white dark:bg-slate-900 cursor-pointer disabled:opacity-50"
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
              <div className="flex gap-1.5 border-b border-slate-200 dark:border-slate-700 pb-2">
                {(['PREVIEW', 'QUALITY', 'VERSIONS', 'AUDIT'] as const).map(tab => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDetailTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      detailTab === tab
                        ? 'bg-emerald-800 dark:bg-emerald-700 text-white'
                        : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100'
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
                <div className="space-y-4 text-xs">
                  {detail.item.itemType === 'LESSON' ? (
                    <>
                      <div>
                        <div className="font-black text-slate-900 dark:text-slate-100 text-sm">{detail.item.content.title}</div>
                      </div>
                      {detail.item.content.learning_objectives && detail.item.content.learning_objectives.length > 0 && (
                        <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                          <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">Learning Objectives</div>
                          <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                            {detail.item.content.learning_objectives.map((obj, idx) => (
                              <li key={idx}>{obj}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-1">
                        <div className="font-bold text-slate-900 dark:text-slate-100">Lesson Explanation</div>
                        <p className="text-slate-900 dark:text-slate-100 leading-relaxed">{detail.item.content.explanation}</p>
                      </div>
                      {detail.item.content.worked_example && (
                        <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
                          <div className="font-bold text-slate-900 dark:text-slate-100">Worked Example</div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{detail.item.content.worked_example.problem}</p>
                          <ol className="list-decimal pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                            {detail.item.content.worked_example.steps.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ol>
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            Answer: {detail.item.content.worked_example.answer}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-slate-100">Practice Question</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {detail.item.batchId && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200">
                                Batch: {detail.item.batchId}
                              </span>
                            )}
                            {detail.item.languageMode && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
                                {detail.item.languageMode}
                              </span>
                            )}
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              Difficulty: {detail.item.difficulty}
                            </span>
                          </div>
                        </div>
                        {detail.item.content.story_scenario && (
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                            <span className="font-bold text-slate-900 dark:text-slate-100">Scenario (EN): </span>
                            {detail.item.content.story_scenario}
                          </div>
                        )}
                        {detail.item.content.swahili_story_scenario && detail.item.content.swahili_story_scenario !== detail.item.content.story_scenario && (
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                            <span className="font-bold text-slate-900 dark:text-slate-100">Muktadha (SW): </span>
                            {detail.item.content.swahili_story_scenario}
                          </div>
                        )}
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{detail.item.content.prompt}</p>
                        {detail.item.content.swahili_prompt && detail.item.content.swahili_prompt !== detail.item.content.prompt && (
                          <p className="text-xs italic text-slate-700 dark:text-slate-300">
                            <span className="font-bold not-italic">SW: </span>
                            {detail.item.content.swahili_prompt}
                          </p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {Object.entries(detail.item.content.options || {}).map(([key, val]) => {
                            const isCorrect = key === detail.item.content.correct_option;
                            return (
                              <div
                                key={key}
                                className={`px-3 py-2 rounded-lg border font-semibold ${
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                <span className="font-black mr-1.5">{key}:</span>
                                {val} {isCorrect && '✓ (Correct)'}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-slate-100">Answer Explanation</div>
                        <p className="text-slate-900 dark:text-slate-100">{detail.item.content.answer_explanation}</p>
                        {detail.item.content.swahili_explanation && detail.item.content.swahili_explanation !== detail.item.content.answer_explanation && (
                          <p className="text-slate-700 dark:text-slate-300 italic">
                            <span className="font-bold not-italic">SW: </span>
                            {detail.item.content.swahili_explanation}
                          </p>
                        )}
                      </div>
                      {(detail.item.content.hint || detail.item.content.swahili_hint) && (
                        <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 space-y-1">
                          <div className="font-bold text-amber-900 dark:text-amber-200">Learner Hint</div>
                          {detail.item.content.hint && (
                            <p className="text-slate-900 dark:text-slate-100">{detail.item.content.hint}</p>
                          )}
                          {detail.item.content.swahili_hint && detail.item.content.swahili_hint !== detail.item.content.hint && (
                            <p className="text-slate-700 dark:text-slate-300 italic">
                              <span className="font-bold not-italic">SW: </span>
                              {detail.item.content.swahili_hint}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* Curriculum Scope References */}
                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-slate-100">Curriculum Scope References</div>
                    <div className="text-slate-600 dark:text-slate-400">
                      Topic: <strong className="text-slate-900 dark:text-slate-100">{detail.item.topicTitle}</strong> ({detail.item.topicId}) · Status:{' '}
                      <strong className={detail.item.scopeStatus === 'UNVERIFIED' ? 'text-purple-600' : 'text-emerald-600'}>
                        {detail.item.scopeStatus}
                      </strong>
                    </div>
                    {detail.item.scopeSourceUrls.length > 0 && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 break-all">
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
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Mathematics Verification</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">
                        {detail.item.qualityChecks.math_status || 'N/A'}
                        {detail.item.qualityChecks.recomputed_answer ? ` (Recomputed: ${detail.item.qualityChecks.recomputed_answer})` : ''}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Distractor Check</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">{detail.item.qualityChecks.distractor_note || 'N/A'}</div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Reading Level / Question Clarity</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">
                        {detail.item.itemType === 'LESSON'
                          ? `FKGL: ${detail.item.qualityChecks.fkgl ?? 'N/A'} (${detail.item.qualityChecks.reading_level_note})`
                          : `Max sentence: ${detail.item.qualityChecks.max_sentence_words ?? 'N/A'} words (${detail.item.qualityChecks.clarity_note})`}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Duplicate &amp; Kenyan Context</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">
                        Duplicates: {detail.item.qualityChecks.duplicate_ok ? 'PASS' : 'FAIL'} · Kenyan Context:{' '}
                        {detail.item.qualityChecks.kenyan_context_ok ? 'PASS' : 'FAIL'}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 sm:col-span-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Similarity Check &amp; Limitations</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">
                        Score: {detail.item.qualityChecks.similarity_score} · Sources Compared:{' '}
                        {detail.item.qualityChecks.similarity_sources_compared.join(', ') || 'None'}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                        {detail.item.qualityChecks.similarity_note}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 sm:col-span-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100">Template Variety &amp; Scope Verification</div>
                      <div className="text-slate-600 dark:text-slate-400 mt-1">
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
                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-slate-100">AI Generation Provenance</div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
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
                    <div key={v.versionNumber} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          Version v{v.versionNumber}{' '}
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            ({v.statusAtSnapshot} · {v.wasApproved ? 'Approved Snapshot' : 'Unapproved'})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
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
                    <div key={log.id} className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-slate-900 dark:text-slate-100">
                          {log.action} (v{log.versionNumber})
                        </span>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        Admin: <strong>{log.adminId}</strong> ({log.adminRole}) · {log.previousStatus || 'NONE'} →{' '}
                        <strong>{log.newStatus}</strong>
                      </div>
                      {log.reason && <div className="text-[11px] text-slate-900 dark:text-slate-100 mt-1">Reason: {log.reason}</div>}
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
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 w-full max-w-md space-y-3 shadow-xl"
          >
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
              {reasonModal.mode === 'REJECT' && 'Reject Content Item'}
              {reasonModal.mode === 'REVISION' && 'Request AI Revision'}
              {reasonModal.mode === 'UNPUBLISH' && 'Unpublish Content Item'}
              {reasonModal.mode === 'ROLLBACK' && `Rollback to Version v${reasonModal.targetVersion}`}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              A clear reason or feedback is required and recorded in the immutable admin audit log.
            </p>
            <textarea
              required
              rows={4}
              value={reasonText}
              onChange={e => setReasonText(e.target.value)}
              placeholder={
                reasonModal.mode === 'REVISION'
                  ? 'Describe what the content generator should revise...'
                  : 'Enter required governance reason...'
              }
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !reasonText.trim()}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 dark:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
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
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 w-full max-w-lg space-y-3 shadow-xl max-h-[85vh] overflow-y-auto"
          >
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Edit Content Before Approval ({detail.item.id})</h3>
            {detail.item.itemType === 'LESSON' ? (
              <>
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  Lesson Title
                  <input
                    type="text"
                    value={editDraft.title || ''}
                    onChange={e => setEditDraft(d => ({ ...d, title: e.target.value }))}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-normal text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  Lesson Explanation
                  <textarea
                    rows={5}
                    value={editDraft.explanation || ''}
                    onChange={e => setEditDraft(d => ({ ...d, explanation: e.target.value }))}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-normal text-slate-900 dark:text-slate-100"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  Question Prompt
                  <textarea
                    rows={3}
                    value={editDraft.prompt || ''}
                    onChange={e => setEditDraft(d => ({ ...d, prompt: e.target.value }))}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-normal text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  Answer Explanation
                  <textarea
                    rows={3}
                    value={editDraft.answer_explanation || ''}
                    onChange={e => setEditDraft(d => ({ ...d, answer_explanation: e.target.value }))}
                    className="mt-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-normal text-slate-900 dark:text-slate-100"
                  />
                </label>
              </>
            )}
            <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
              Edit Summary (logged in audit trail)
              <input
                type="text"
                value={editReason}
                onChange={e => setEditReason(e.target.value)}
                placeholder="e.g. Clarified wording for Grade 7 learners"
                className="mt-1 w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-normal text-slate-900 dark:text-slate-100"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 dark:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save New Version & Re-Check'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Explicit Bulk Approval Confirmation Modal */}
      {showBulkConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Confirm Bulk Approval</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              You are about to approve <strong className="text-slate-900 dark:text-slate-100">{selectedIds.length}</strong> selected item(s).
              Items that failed automated QA or are not in <code>PENDING_ADMIN_REVIEW</code> will be skipped automatically.
              Nothing will be published — publication remains a separate admin action.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleBulkApproveConfirm}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Approving...' : 'Confirm Bulk Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Explicit Bulk Publish Confirmation Modal (APPROVED items only) */}
      {showBulkPublishConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Confirm Bulk Publish</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              You are about to publish <strong className="text-slate-900 dark:text-slate-100">{selectedApprovedIds.length}</strong> already-approved item(s) to learners.
              Unapproved or unverified items are automatically blocked by governance safeguards.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkPublishConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleBulkPublishConfirm}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Publishing...' : 'Confirm Bulk Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
