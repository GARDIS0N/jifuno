import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getActiveGrades } from '../../../config/gradesConfig.js';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  X,
  XCircle
} from 'lucide-react';
import {
  adminService,
  AdminRoleAssignment,
  AdminServiceError,
  BulkReviewResult,
  QuestionReviewAction,
  QuestionReviewEventItem,
  QuestionReviewListFilters,
  QuestionReviewSummary
} from '../../../services/adminService.js';
import { ReviewQuestionRow } from '../../../utils/questionReviewValidator.js';
import { ContentReviewPanel } from '../ContentReviewPanel.js';
import { QuestionReviewWorkspace } from '../QuestionReviewWorkspace.js';
import {
  AdminCard,
  AdminDataTable,
  AdminDrawer,
  AdminSectionSkeleton,
  AdminTabs,
  ConfirmDialog,
  ErrorState,
  StatTile,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const QUESTION_TYPES = [
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'FILL_BLANK',
  'MATCHING',
  'ORDERING',
  'NUMBER_ENTRY',
  'SCENARIO',
  'IMAGE_LABEL',
  'LISTEN_CHOOSE',
  'READING_COMPREHENSION',
  'WORD_BUILDER',
  'KENYAN_MONEY'
] as const;

const REVIEW_STATUSES = [
  'GENERATED',
  'IMPORTED',
  'REVIEW',
  'UNDER_REVIEW',
  'CORRECTION_REQUIRED',
  'REJECTED',
  'APPROVED',
  'VERIFIED',
  'PUBLISHED'
] as const;

const CONTENT_STATUSES = ['DRAFT', 'REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED'] as const;
const VERIFICATION_STATUSES = ['UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW'] as const;
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;

const PAGE_SIZE = 25;

interface BulkConfirmState {
  action: QuestionReviewAction;
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'primary' | 'danger';
  requireReason: boolean;
}

const ContentReviewSection: React.FC<Props> = ({ onToast }) => {
  const [subTab, setSubTab] = useState<'QUESTION_QUEUE' | 'LEGACY_PIPELINE'>('QUESTION_QUEUE');

  // Role & reviewer directory
  const [canReview, setCanReview] = useState(false);
  const [canPublish, setCanPublish] = useState(false);
  const [roleName, setRoleName] = useState<string>('viewer');
  const [adminUsers, setAdminUsers] = useState<AdminRoleAssignment[]>([]);

  // Live summary stats
  const [summary, setSummary] = useState<QuestionReviewSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<AdminServiceError | null>(null);

  // Filters (all 12 Phase 2 dimensions + search + sort + pagination)
  const [gradeId, setGradeId] = useState('');
  const [learningAreaId, setLearningAreaId] = useState('');
  const [strandId, setStrandId] = useState('');
  const [subStrandId, setSubStrandId] = useState('');
  const [questionType, setQuestionType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [contentStatus, setContentStatus] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [batchId, setBatchId] = useState('');
  const [importedDate, setImportedDate] = useState('');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<QuestionReviewListFilters['sortBy']>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  // Cascading strand/sub-strand facets
  const [strands, setStrands] = useState<Array<{ id: string; title: string }>>([]);
  const [subStrands, setSubStrands] = useState<Array<{ id: string; title: string }>>([]);

  // Queue rows
  const [rows, setRows] = useState<ReviewQuestionRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<AdminServiceError | null>(null);

  // Selection & bulk execution
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkConfirm, setBulkConfirm] = useState<BulkConfirmState | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkReviewResult | null>(null);

  // Individual review drawer
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [detailQuestion, setDetailQuestion] = useState<ReviewQuestionRow | null>(null);
  const [detailEvents, setDetailEvents] = useState<QuestionReviewEventItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const searchTimerRef = useRef<number | null>(null);

  // Debounce search input
  useEffect(() => {
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    };
  }, [searchInput]);

  // Load role permissions & admin directory once
  useEffect(() => {
    let active = true;
    (async () => {
      const [roleRes, listRes] = await Promise.all([
        adminService.getAdminRoles(),
        adminService.listAdminRoles()
      ]);
      if (!active) return;
      if (roleRes.roleInfo) {
        const r = roleRes.roleInfo.role || 'viewer';
        setRoleName(r);
        const reviewerRoles = new Set(['super_admin', 'content_admin', 'content_editor', 'admin']);
        setCanReview(reviewerRoles.has(r));
        setCanPublish(r === 'super_admin' || (roleRes.roleInfo.permissions || []).includes('content:publish'));
      }
      if (listRes.roles) {
        setAdminUsers(listRes.roles);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load summary metrics from DB
  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    const res = await adminService.getQuestionReviewSummary();
    if (res.error) setSummaryError(res.error);
    else if (res.summary) setSummary(res.summary);
    setSummaryLoading(false);
  }, []);

  // Load paginated, filtered question queue from DB
  const loadQueue = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    const res = await adminService.listReviewQuestions({
      gradeId: gradeId || undefined,
      learningAreaId: learningAreaId || undefined,
      strandId: strandId || undefined,
      subStrandId: subStrandId || undefined,
      type: questionType || undefined,
      difficulty: difficulty || undefined,
      contentStatus: contentStatus || undefined,
      verificationStatus: verificationStatus || undefined,
      reviewStatus: reviewStatus || undefined,
      batch: batchId || undefined,
      importedDate: importedDate || undefined,
      onlyErrors,
      search: debouncedSearch || undefined,
      sortBy,
      sortDir,
      page,
      pageSize: PAGE_SIZE
    });
    if (res.error) {
      setListError(res.error);
      setRows([]);
      setTotalCount(0);
    } else {
      setRows(res.items || []);
      setTotalCount(res.total || 0);
    }
    setListLoading(false);
  }, [
    gradeId,
    learningAreaId,
    strandId,
    subStrandId,
    questionType,
    difficulty,
    contentStatus,
    verificationStatus,
    reviewStatus,
    batchId,
    importedDate,
    onlyErrors,
    debouncedSearch,
    sortBy,
    sortDir,
    page
  ]);

  useEffect(() => {
    if (subTab === 'QUESTION_QUEUE') {
      loadSummary();
    }
  }, [subTab, loadSummary]);

  useEffect(() => {
    if (subTab === 'QUESTION_QUEUE') {
      loadQueue();
    }
  }, [subTab, loadQueue]);

  // Cascading strand / sub-strand options
  useEffect(() => {
    let active = true;
    (async () => {
      const facets = await adminService.getReviewHierarchyFacets({
        gradeId: gradeId || undefined,
        learningAreaId: learningAreaId || undefined,
        strandId: strandId || undefined
      });
      if (!active) return;
      setStrands(facets.strands);
      setSubStrands(facets.subStrands);
    })();
    return () => {
      active = false;
    };
  }, [gradeId, learningAreaId, strandId]);

  // Load individual question detail when drawer opens
  const loadDetail = useCallback(async (qId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    const res = await adminService.getReviewQuestionDetail(qId);
    if (res.error || !res.item) {
      setDetailError(res.error?.message || 'Unable to load question detail.');
      setDetailQuestion(null);
      setDetailEvents([]);
    } else {
      setDetailQuestion(res.item as ReviewQuestionRow);
      setDetailEvents(res.events || []);
    }
    setDetailLoading(false);
  }, []);

  const openReviewDrawer = (row: ReviewQuestionRow) => {
    setActiveQuestionId(row.id);
    loadDetail(row.id);
  };

  const closeReviewDrawer = () => {
    setActiveQuestionId(null);
    setDetailQuestion(null);
    setDetailEvents([]);
    setDetailError(null);
  };

  const handleDrawerRefresh = async () => {
    if (activeQuestionId) {
      await Promise.all([loadDetail(activeQuestionId), loadSummary(), loadQueue()]);
    } else {
      await Promise.all([loadSummary(), loadQueue()]);
    }
  };

  const clearAllFilters = () => {
    setGradeId('');
    setLearningAreaId('');
    setStrandId('');
    setSubStrandId('');
    setQuestionType('');
    setDifficulty('');
    setContentStatus('');
    setVerificationStatus('');
    setReviewStatus('');
    setBatchId('');
    setImportedDate('');
    setOnlyErrors(false);
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
    setSelectedIds([]);
  };

  const activeFilterCount = useMemo(() => {
    return [
      gradeId,
      learningAreaId,
      strandId,
      subStrandId,
      questionType,
      difficulty,
      contentStatus,
      verificationStatus,
      reviewStatus,
      batchId,
      importedDate,
      onlyErrors ? '1' : '',
      debouncedSearch
    ].filter(Boolean).length;
  }, [
    gradeId,
    learningAreaId,
    strandId,
    subStrandId,
    questionType,
    difficulty,
    contentStatus,
    verificationStatus,
    reviewStatus,
    batchId,
    importedDate,
    onlyErrors,
    debouncedSearch
  ]);

  const filteredLearningAreas = useMemo(() => {
    const all = summary?.learning_areas || [];
    return [...all].sort((a, b) => a.name.localeCompare(b.name));
  }, [summary]);

  const executeBulkAction = async (reason?: string) => {
    if (!bulkConfirm || selectedIds.length === 0) return;
    setBulkBusy(true);
    setBulkResult(null);
    const res = await adminService.bulkReviewQuestions(
      selectedIds,
      bulkConfirm.action,
      true,
      { reason }
    );
    setBulkBusy(false);
    setBulkConfirm(null);

    if (res.error) {
      onToast(res.error.message, 'error');
      return;
    }

    if (res.result) {
      setBulkResult(res.result);
      if (res.result.failed_count === 0) {
        onToast(
          `Bulk ${bulkConfirm.action}: ${res.result.succeeded_count} of ${res.result.requested} question(s) updated.`,
          'success'
        );
      } else {
        onToast(
          `Bulk ${bulkConfirm.action} completed with partial failures: ${res.result.succeeded_count} succeeded, ${res.result.failed_count} failed.`,
          'error'
        );
      }
    }
    setSelectedIds([]);
    await Promise.all([loadSummary(), loadQueue()]);
  };

  const totals = summary?.totals;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Content Review &amp; Quality Assurance
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Human-verified Kenyan CBE review gate. Structural checks assist reviewers but never auto-approve or auto-publish questions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label={`Role: ${roleName}`} tone={toneForStatus(roleName)} />
          {!canReview && (
            <StatusBadge label="Read-only access" tone="neutral" />
          )}
          <button
            type="button"
            onClick={() => {
              loadSummary();
              loadQueue();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <AdminTabs
        activeId={subTab}
        onChange={id => setSubTab(id as 'QUESTION_QUEUE' | 'LEGACY_PIPELINE')}
        tabs={[
          {
            id: 'QUESTION_QUEUE',
            label: 'Question Review Queue (Live DB)',
            badge: totals ? totals.awaiting_review.toLocaleString() : undefined
          },
          {
            id: 'LEGACY_PIPELINE',
            label: 'Curriculum Lesson Pipeline'
          }
        ]}
      />

      {subTab === 'LEGACY_PIPELINE' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <ContentReviewPanel onToast={msg => onToast(msg, 'success')} />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Phase 2: Live Overview KPI Strip (9 required metrics) */}
          {summaryError ? (
            <ErrorState message={summaryError.message} onRetry={loadSummary} />
          ) : summaryLoading && !totals ? (
            <AdminSectionSkeleton rows={2} />
          ) : totals ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5">
                <StatTile
                  label="Total Imported"
                  value={totals.total_imported.toLocaleString()}
                  tone="neutral"
                  onClick={() => {
                    clearAllFilters();
                  }}
                />
                <StatTile
                  label="Awaiting Review"
                  value={totals.awaiting_review.toLocaleString()}
                  tone="gold"
                  onClick={() => {
                    setReviewStatus('REVIEW');
                    setOnlyErrors(false);
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Under Review"
                  value={totals.under_review.toLocaleString()}
                  tone="gold"
                  onClick={() => {
                    setReviewStatus('UNDER_REVIEW');
                    setOnlyErrors(false);
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Approved"
                  value={totals.approved.toLocaleString()}
                  tone="green"
                  onClick={() => {
                    setReviewStatus('APPROVED');
                    setOnlyErrors(false);
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Rejected"
                  value={totals.rejected.toLocaleString()}
                  tone="red"
                  onClick={() => {
                    setReviewStatus('REJECTED');
                    setOnlyErrors(false);
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Correction Req."
                  value={totals.correction_required.toLocaleString()}
                  tone="red"
                  onClick={() => {
                    setReviewStatus('CORRECTION_REQUIRED');
                    setOnlyErrors(false);
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Verified"
                  value={totals.verified.toLocaleString()}
                  tone="green"
                  onClick={() => {
                    setVerificationStatus('VERIFIED');
                    setReviewStatus('');
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Published"
                  value={totals.published.toLocaleString()}
                  tone="green"
                  onClick={() => {
                    setContentStatus('PUBLISHED');
                    setReviewStatus('');
                    setPage(1);
                  }}
                />
                <StatTile
                  label="Detected Errors"
                  value={totals.detected_errors.toLocaleString()}
                  tone={totals.detected_errors > 0 ? 'red' : 'green'}
                  onClick={() => {
                    setOnlyErrors(v => !v);
                    setPage(1);
                  }}
                />
              </div>

              {/* Phase 2: Per-Grade Progress Indicators */}
              {summary?.by_grade && summary.by_grade.length > 0 && (
                <AdminCard
                  title="Review Progress by Grade"
                  subtitle="Click any grade card to filter the review queue below."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {summary.by_grade.map(g => {
                      const active = gradeId === g.grade_id;
                      const reviewedCount = g.approved + g.verified + g.published + g.rejected;
                      const pct = g.total > 0 ? Math.round((reviewedCount / g.total) * 100) : 0;
                      const pubPct = g.total > 0 ? Math.round((g.published / g.total) * 100) : 0;
                      return (
                        <button
                          key={g.grade_id}
                          type="button"
                          onClick={() => {
                            const next = active ? '' : g.grade_id;
                            setGradeId(next);
                            setLearningAreaId('');
                            setStrandId('');
                            setSubStrandId('');
                            setPage(1);
                          }}
                          className={`text-left rounded-xl border p-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                            active
                              ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:border-emerald-500'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {g.grade_id.replace('grade-', 'Grade ')}
                            </span>
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                              {g.total.toLocaleString()} Qs
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                            <span>Awaiting: {g.awaiting_review.toLocaleString()}</span>
                            <span>Verified: {g.verified.toLocaleString()}</span>
                            <span>Pub: {pubPct}%</span>
                          </div>
                          {g.detected_errors > 0 && (
                            <div className="mt-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                              {g.detected_errors} error(s) detected
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </AdminCard>
              )}
            </div>
          ) : null}

          {/* Partial-failure banner from last bulk operation */}
          {bulkResult && bulkResult.failed_count > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Bulk {bulkResult.action}: {bulkResult.succeeded_count} succeeded, {bulkResult.failed_count} failed (partial failures handled safely)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkResult(null)}
                  aria-label="Dismiss bulk result"
                  className="p-1 rounded hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <ul className="max-h-36 overflow-y-auto space-y-1 text-[11px] text-amber-900 dark:text-amber-200 font-mono">
                {(bulkResult.failed || []).map(f => (
                  <li key={f.id}>
                    {f.id}: {f.error || 'Rejected by database policy'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Phase 2: Filters, Search & Sort Panel */}
          <AdminCard
            title="Filter & Search Question Queue"
            subtitle={`Showing ${rows.length} of ${totalCount.toLocaleString()} matching questions (page ${page} of ${Math.max(1, Math.ceil(totalCount / PAGE_SIZE))})`}
            actions={
              <div className="flex items-center gap-2">
                {activeFilterCount > 0 && (
                  <StatusBadge label={`${activeFilterCount} active filter(s)`} tone="gold" />
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  disabled={activeFilterCount === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Filters
                </button>
              </div>
            }
          >
            <div className="space-y-3">
              {/* Row 1: Search + Sort + Detected Errors toggle */}
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-500 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    aria-label="Search by question text or ID"
                    value={searchInput}
                    onChange={e => setSearchInput(e.target.value)}
                    placeholder="Search by question text or question ID..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Sort questions by"
                      value={sortBy}
                      onChange={e => {
                        setSortBy(e.target.value as QuestionReviewListFilters['sortBy']);
                        setPage(1);
                      }}
                      className="h-9 min-w-[165px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="created_at">Sort: Date Imported</option>
                      <option value="id">Sort: Question ID</option>
                      <option value="grade_id">Sort: Grade</option>
                      <option value="type">Sort: Question Type</option>
                      <option value="difficulty">Sort: Difficulty</option>
                      <option value="review_status">Sort: Review Status</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
                        setPage(1);
                      }}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {sortDir === 'asc' ? 'Asc' : 'Desc'}
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={onlyErrors}
                      onChange={e => {
                        setOnlyErrors(e.target.checked);
                        setPage(1);
                      }}
                      className="h-3.5 w-3.5 rounded border-slate-400 text-rose-700 focus:ring-rose-600"
                    />
                    <Filter className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    Only Detected Errors
                  </label>
                </div>
              </div>

              {/* Row 2: Curriculum hierarchy filters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  aria-label="Filter by Grade"
                  value={gradeId}
                  onChange={e => {
                    setGradeId(e.target.value);
                    setLearningAreaId('');
                    setStrandId('');
                    setSubStrandId('');
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Grades</option>
                  {getActiveGrades().map(cfg => {
                    const stats = (summary?.by_grade || []).find(g => g.grade_id === cfg.id);
                    return (
                      <option key={cfg.id} value={cfg.id}>
                        {cfg.label}{stats ? ` (${stats.total})` : ''}
                      </option>
                    );
                  })}
                </select>

                <select
                  aria-label="Filter by Learning Area"
                  value={learningAreaId}
                  onChange={e => {
                    setLearningAreaId(e.target.value);
                    setStrandId('');
                    setSubStrandId('');
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Learning Areas</option>
                  {filteredLearningAreas.map(la => (
                    <option key={la.id} value={la.id}>
                      {la.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Strand"
                  value={strandId}
                  onChange={e => {
                    setStrandId(e.target.value);
                    setSubStrandId('');
                    setPage(1);
                  }}
                  disabled={strands.length === 0}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 disabled:opacity-50"
                >
                  <option value="">All Strands</option>
                  {strands.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Sub-strand"
                  value={subStrandId}
                  onChange={e => {
                    setSubStrandId(e.target.value);
                    setPage(1);
                  }}
                  disabled={subStrands.length === 0}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 disabled:opacity-50"
                >
                  <option value="">All Sub-strands</option>
                  {subStrands.map(ss => (
                    <option key={ss.id} value={ss.id}>
                      {ss.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 3: Type, Difficulty, Statuses, Batch, Date Imported */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                <select
                  aria-label="Filter by Question Type"
                  value={questionType}
                  onChange={e => {
                    setQuestionType(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Types</option>
                  {QUESTION_TYPES.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Difficulty"
                  value={difficulty}
                  onChange={e => {
                    setDifficulty(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Difficulties</option>
                  {DIFFICULTIES.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Review Status"
                  value={reviewStatus}
                  onChange={e => {
                    setReviewStatus(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Review Statuses</option>
                  {REVIEW_STATUSES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Content Status"
                  value={contentStatus}
                  onChange={e => {
                    setContentStatus(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Content Statuses</option>
                  {CONTENT_STATUSES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Verification Status"
                  value={verificationStatus}
                  onChange={e => {
                    setVerificationStatus(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Verification</option>
                  {VERIFICATION_STATUSES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Generation Batch"
                  value={batchId}
                  onChange={e => {
                    setBatchId(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="">All Batches</option>
                  {(summary?.batches || []).map(b => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  aria-label="Filter by Date Imported"
                  value={importedDate}
                  onChange={e => {
                    setImportedDate(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </AdminCard>

          {/* Queue Data Table */}
          {listError ? (
            <ErrorState message={listError.message} onRetry={loadQueue} />
          ) : (
            <AdminDataTable<ReviewQuestionRow>
              rows={rows}
              loading={listLoading}
              page={page}
              pageSize={PAGE_SIZE}
              totalCount={totalCount}
              onPageChange={next => setPage(next)}
              selectable={canReview}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              emptyTitle="No questions match the current filters"
              emptyDescription="Adjust or clear your filters to view questions awaiting review."
              onRowClick={openReviewDrawer}
              bulkActions={
                canReview ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkConfirm({
                          action: 'START_REVIEW',
                          title: `Start Review on ${selectedIds.length} question(s)?`,
                          description:
                            'Marks the selected questions as UNDER_REVIEW and logs an immutable review event for each item.',
                          confirmLabel: `Start Review (${selectedIds.length})`,
                          tone: 'primary',
                          requireReason: false
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white hover:bg-sky-800"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Start Review
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkConfirm({
                          action: 'APPROVE',
                          title: `Approve ${selectedIds.length} question(s)?`,
                          description:
                            'Confirm you have genuinely reviewed these questions. Structural checks never auto-approve educational correctness. Every question will be logged individually.',
                          confirmLabel: `Approve (${selectedIds.length})`,
                          tone: 'primary',
                          requireReason: false
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkConfirm({
                          action: 'VERIFY',
                          title: `Mark ${selectedIds.length} question(s) Verified?`,
                          description:
                            'Marks selected questions as educationally VERIFIED after human review. Only verified & approved questions can later be published.',
                          confirmLabel: `Verify (${selectedIds.length})`,
                          tone: 'primary',
                          requireReason: false
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkConfirm({
                          action: 'REQUEST_CORRECTION',
                          title: `Request Correction on ${selectedIds.length} question(s)?`,
                          description:
                            'Moves selected questions to CORRECTION_REQUIRED. A specific reason is required and logged for every item.',
                          confirmLabel: `Request Correction (${selectedIds.length})`,
                          tone: 'danger',
                          requireReason: true
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Correction
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkConfirm({
                          action: 'REJECT',
                          title: `Reject ${selectedIds.length} question(s)?`,
                          description:
                            'Rejects the selected questions. A specific reason is required and recorded in both question_review_events and admin_audit_log.',
                          confirmLabel: `Reject (${selectedIds.length})`,
                          tone: 'danger',
                          requireReason: true
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-700 text-white hover:bg-rose-800"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() =>
                          setBulkConfirm({
                            action: 'PUBLISH',
                            title: `Publish ${selectedIds.length} question(s) to Learners?`,
                            description:
                              'High-impact operation. The database will only publish items that are already APPROVED and VERIFIED; any unverified items will safely fail and be reported.',
                            confirmLabel: `Publish (${selectedIds.length})`,
                            tone: 'primary',
                            requireReason: false
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-emerald-950 hover:bg-amber-400"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Publish
                      </button>
                    )}
                  </>
                ) : undefined
              }
              columns={[
                {
                  key: 'curriculum',
                  header: 'Grade / Curriculum',
                  render: r => (
                    <div className="min-w-[170px] max-w-[230px]">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {(r.grade_id || '').replace('grade-', 'Grade ')} • {r.learning_area_name || r.learning_area_id}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {r.strand_title || r.strand_id || '—'} › {r.sub_strand_title || r.sub_strand_id}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {r.id}
                      </div>
                    </div>
                  )
                },
                {
                  key: 'prompt',
                  header: 'Question',
                  render: r => (
                    <div className="min-w-[220px] max-w-md">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                        {r.prompt}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <StatusBadge label={r.type} tone="blue" className="text-[10px] py-0" />
                        <StatusBadge label={r.difficulty} tone="neutral" className="text-[10px] py-0" />
                        {r.curriculum_mapping_flagged && (
                          <StatusBadge label="Mapping Flagged" tone="red" className="text-[10px] py-0" />
                        )}
                      </div>
                    </div>
                  )
                },
                {
                  key: 'status',
                  header: 'Lifecycle / Verification',
                  render: r => (
                    <div className="flex flex-col gap-1 items-start">
                      <StatusBadge
                        label={r.review_status || r.content_status || 'REVIEW'}
                        tone={toneForStatus(r.review_status || r.content_status || 'REVIEW')}
                      />
                      <StatusBadge
                        label={r.verification_status || 'UNVERIFIED'}
                        tone={toneForStatus(r.verification_status || 'UNVERIFIED')}
                        className="text-[10px] py-0"
                      />
                    </div>
                  )
                },
                {
                  key: 'errors',
                  header: 'QA Check',
                  render: r => {
                    const errs = Array.isArray(r.detected_errors) ? r.detected_errors : [];
                    if (errs.length === 0) {
                      return (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          0 errors
                        </span>
                      );
                    }
                    return (
                      <span
                        title={errs.join(', ')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {errs.length} error(s)
                      </span>
                    );
                  }
                },
                {
                  key: 'actions',
                  header: 'Review',
                  render: r => (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        openReviewDrawer(r);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                  )
                }
              ]}
            />
          )}
        </div>
      )}

      {/* Phase 3/4/5/6 Individual Question Review Workspace Drawer */}
      <AdminDrawer
        open={Boolean(activeQuestionId)}
        onClose={closeReviewDrawer}
        widthClass="max-w-4xl"
        title={detailQuestion ? `Review Question: ${detailQuestion.id}` : 'Loading Question...'}
        subtitle={
          detailQuestion
            ? `${(detailQuestion.grade_id || '').replace('grade-', 'Grade ')} • ${detailQuestion.learning_area_name || detailQuestion.learning_area_id} • ${detailQuestion.type}`
            : activeQuestionId || undefined
        }
      >
        {detailLoading && !detailQuestion ? (
          <AdminSectionSkeleton rows={4} />
        ) : detailError ? (
          <ErrorState
            message={detailError}
            onRetry={activeQuestionId ? () => loadDetail(activeQuestionId) : undefined}
          />
        ) : detailQuestion ? (
          <QuestionReviewWorkspace
            key={detailQuestion.id + ':' + (detailQuestion.updated_at || '')}
            question={detailQuestion}
            events={detailEvents}
            adminUsers={adminUsers}
            canReview={canReview}
            canPublish={canPublish}
            onRefresh={handleDrawerRefresh}
            onToast={onToast}
          />
        ) : null}
      </AdminDrawer>

      {/* Bulk Review Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        title={bulkConfirm?.title || 'Confirm Bulk Action'}
        description={bulkConfirm?.description || ''}
        confirmLabel={bulkConfirm?.confirmLabel || 'Confirm'}
        tone={bulkConfirm?.tone || 'primary'}
        requireReason={bulkConfirm?.requireReason || false}
        busy={bulkBusy}
        onCancel={() => setBulkConfirm(null)}
        onConfirm={executeBulkAction}
      />
    </div>
  );
};

export default ContentReviewSection;
