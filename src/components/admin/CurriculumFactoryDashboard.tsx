import React, { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';
import { supabase } from '../../services/supabaseClient.js';

export interface CurriculumFactoryDashboardProps {
  adminRole?: string | null;
  onToast?: (msg: string) => void;
  onOpenContentReview?: () => void;
}

const VER_BADGE: Record<string, string> = {
  KICD_VERIFIED: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
  BACKFILLED_UNVERIFIED_CITATION: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  OER_SCOPE_ONLY: 'bg-purple-100 text-purple-900 dark:bg-purple-950/60 dark:text-purple-300',
  UNVERIFIED: 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
};

const JOB_BADGE: Record<string, string> = {
  QUEUED: 'bg-slate-200 text-slate-800',
  RUNNING: 'bg-sky-100 text-sky-900',
  PAUSED: 'bg-amber-100 text-amber-900',
  COMPLETED: 'bg-emerald-100 text-emerald-900',
  FAILED: 'bg-rose-100 text-rose-900',
  CANCELLED: 'bg-zinc-200 text-zinc-700',
  NEEDS_ADMIN_ATTENTION: 'bg-orange-100 text-orange-900'
};

export const CurriculumFactoryDashboard: React.FC<CurriculumFactoryDashboardProps> = ({
  adminRole,
  onToast,
  onOpenContentReview
}) => {
  const [subTab, setSubTab] = useState<'OVERVIEW' | 'EXPLORER' | 'JOBS' | 'ACQUISITION'>('OVERVIEW');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [dashboard, setDashboard] = useState<any | null>(null);
  const [expansionCoverage, setExpansionCoverage] = useState<any | null>(null);
  const [acqQueue, setAcqQueue] = useState<any | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [costLedger, setCostLedger] = useState<{ entries: any[]; summary?: any }>({ entries: [] });
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [jobLogs, setJobLogs] = useState<any[]>([]);
  const [jobCheckpoints, setJobCheckpoints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Explorer selection state
  const [expGrade, setExpGrade] = useState<string>('grade-3');
  const [expArea, setExpArea] = useState<string>('');
  const [expStrand, setExpStrand] = useState<string>('');
  const [expSubStrand, setExpSubStrand] = useState<string>('');

  // Create Job form (defaults strictly to zero-spend dry-run)
  const [newJobGrade, setNewJobGrade] = useState('grade-3');
  const [newJobBatchSize, setNewJobBatchSize] = useState(5);
  const [newJobDryRun, setNewJobDryRun] = useState(true);
  const [newJobBudget, setNewJobBudget] = useState(0);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    body: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const isReadOnly = adminRole === 'read_only_admin' || adminRole === 'analyst';
  const isSuperAdmin = adminRole === 'super_admin';

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [dashRes, qRes, jobsRes, ledgerRes] = await Promise.all([
      adminService.getCurriculumFactoryDashboard({ gradeId: gradeFilter }),
      adminService.getCurriculumAcquisitionQueue(gradeFilter),
      adminService.listGenerationJobs(),
      adminService.getGenerationCostLedger()
    ]);
    if (dashRes.error) setErrorMsg(dashRes.error.message);
    else setDashboard(dashRes.data);
    if (!qRes.error) setAcqQueue(qRes.data);
    if (!jobsRes.error) setJobs(jobsRes.jobs);
    if (!ledgerRes.error) setCostLedger({ entries: ledgerRes.entries, summary: ledgerRes.summary });
    try {
      const sess = await supabase?.auth.getSession();
      const token = sess?.data?.session?.access_token;
      const expRes = await fetch('/api/admin/content-expansion/coverage', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (expRes.ok) {
        setExpansionCoverage(await expRes.json());
      }
    } catch {
      // non-fatal
    }
    setLoading(false);
  }, [gradeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedJobId) {
      setJobLogs([]);
      setJobCheckpoints([]);
      return;
    }
    Promise.all([
      adminService.getGenerationJobLogs(selectedJobId),
      adminService.getGenerationJobCheckpoints(selectedJobId)
    ]).then(([l, c]) => {
      if (!l.error) setJobLogs(l.logs);
      if (!c.error) setJobCheckpoints(c.checkpoints);
    });
  }, [selectedJobId, jobs]);

  const executeCreateJob = async () => {
    setBusy(true);
    setErrorMsg(null);
    const res = await adminService.createGenerationJob({
      gradeId: newJobGrade,
      batchSize: newJobBatchSize,
      dryRun: newJobDryRun,
      paidAuthorized: !newJobDryRun,
      jobBudgetUsd: newJobDryRun ? 0 : newJobBudget
    });
    setBusy(false);
    if (res.error) setErrorMsg(res.error.message);
    else {
      onToast?.(`Created generation job ${res.job?.id} (${newJobDryRun ? 'Dry-Run $0.00' : `Paid cap $${newJobBudget}`}).`);
      setSelectedJobId(res.job?.id || null);
      await loadData();
    }
  };

  const handleCreateJobClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobDryRun) {
      setConfirmModal({
        title: 'Confirm Paid AI Generation Job',
        body: `You are authorizing a PAID generation job for ${newJobGrade} with a hard budget cap of $${newJobBudget.toFixed(2)} USD. Proceed?`,
        onConfirm: async () => {
          setConfirmModal(null);
          await executeCreateJob();
        }
      });
    } else {
      executeCreateJob();
    }
  };

  const handleJobAction = async (
    jobId: string,
    action: 'run-batch' | 'pause' | 'resume' | 'retry-failed' | 'cancel'
  ) => {
    const run = async () => {
      setBusy(true);
      setErrorMsg(null);
      const res = await adminService.runGenerationJobAction(jobId, action);
      setBusy(false);
      if (res.error) setErrorMsg(res.error.message);
      else {
        onToast?.(`Job ${jobId}: ${action} succeeded (${res.job?.status}).`);
        await loadData();
      }
    };
    if (action === 'cancel') {
      setConfirmModal({
        title: 'Confirm Cancel Generation Job',
        body: `Cancelling job ${jobId} stops all remaining pending units permanently. Completed checkpoints remain preserved.`,
        onConfirm: async () => {
          setConfirmModal(null);
          await run();
        }
      });
    } else {
      await run();
    }
  };

  const ov = dashboard?.overview;
  const explorerGrades: any[] = dashboard?.explorer || [];
  const activeGradeNode = explorerGrades.find(g => g.gradeId === expGrade) || explorerGrades[0];
  const activeAreaNode =
    activeGradeNode?.learningAreas?.find((a: any) => a.code === expArea) || activeGradeNode?.learningAreas?.[0];
  const activeStrandNode =
    activeAreaNode?.strands?.find((s: any) => s.code === expStrand) || activeAreaNode?.strands?.[0];
  const activeSubStrandNode =
    activeStrandNode?.subStrands?.find((ss: any) => ss.code === expSubStrand) || activeStrandNode?.subStrands?.[0];

  return (
    <div className="space-y-5 text-left" data-testid="curriculum-factory-dashboard">
      {/* Header Banner */}
      <div className="bg-app-card border border-app-line rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-black text-app-text">Grades 1–9 Curriculum Factory Dashboard</h2>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-app-primary/15 text-app-primary">
              Admin-Only Governance
            </span>
          </div>
          <p className="text-xs text-app-text-muted mt-0.5">
            Centralized Grades 1–9 curriculum inventory, completeness tracking, controlled batch generation, and KICD gap visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter dashboard by grade"
            value={gradeFilter}
            onChange={e => setGradeFilter(e.target.value)}
            className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-bold text-app-text"
          >
            <option value="ALL">All Grades (1–9)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => (
              <option key={g} value={`grade-${g}`}>Grade {g}</option>
            ))}
          </select>
          {onOpenContentReview && (
            <button
              type="button"
              onClick={onOpenContentReview}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-primary text-white cursor-pointer"
            >
              Open Content Review Queue →
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-800 dark:text-rose-200 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="underline ml-3 cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Sub-Navigation Tabs (keeps each view clean and uncluttered) */}
      <div className="flex flex-wrap gap-1.5 border-b border-app-line pb-2">
        {[
          { id: 'OVERVIEW' as const, label: 'Overview & Completeness' },
          { id: 'EXPLORER' as const, label: 'Curriculum Explorer' },
          { id: 'JOBS' as const, label: `Generation Jobs & Cost (${jobs.length})` },
          { id: 'ACQUISITION' as const, label: `Missing KICD Queue (${acqQueue?.total_items ?? 0})` }
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === t.id
                ? 'bg-app-primary text-white'
                : 'bg-app-surface text-app-text-muted hover:text-app-text border border-app-line'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !dashboard && (
        <div className="bg-app-card border border-app-line rounded-2xl p-8 text-center text-xs text-app-text-muted">
          Loading Grades 1–9 Curriculum Factory data...
        </div>
      )}

      {/* TAB 1: OVERVIEW & COMPLETENESS */}
      {subTab === 'OVERVIEW' && expansionCoverage && (
        <div
          data-testid="content-expansion-coverage-matrix"
          className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-app-text">
                Grades 1–9 Content Expansion Targets &amp; Gap Matrix
              </h3>
              <p className="text-[11px] text-app-text-muted">
                Targets: {expansionCoverage.targets?.lessonsPerGrade ?? 150} lessons &amp;{' '}
                {expansionCoverage.targets?.questionsPerGrade ?? 1500} verified questions per grade. Drafts never inflate published metrics.
              </p>
            </div>
            <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
              {expansionCoverage.totals?.emptyLessonSubStrands ?? 0} / {expansionCoverage.totals?.subStrands ?? 578} Sub-Strands Need Lessons
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-app-line text-[10px] uppercase text-app-text-muted">
                  <th className="py-1.5 pr-3">Grade</th>
                  <th className="py-1.5 pr-3">Sub-Strands</th>
                  <th className="py-1.5 pr-3">Empty Lessons</th>
                  <th className="py-1.5 pr-3">Pub / Draft Lessons</th>
                  <th className="py-1.5 pr-3">Verified / Review Qs</th>
                  <th className="py-1.5">Priority</th>
                </tr>
              </thead>
              <tbody>
                {(expansionCoverage.grades || [])
                  .filter((g: any) => gradeFilter === 'ALL' || g.gradeId === gradeFilter)
                  .map((g: any) => (
                    <tr key={g.gradeId} className="border-b border-app-line/60">
                      <td className="py-1.5 pr-3 font-black text-app-text">Grade {g.gradeNumber}</td>
                      <td className="py-1.5 pr-3 tabular-nums">{g.subStrands}</td>
                      <td className="py-1.5 pr-3 tabular-nums font-bold text-amber-700">{g.emptyLessonSubStrands}</td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        <span className="font-black text-emerald-700">{g.publishedVerifiedLessons}</span>
                        <span className="text-app-text-muted"> / {g.draftOrReviewLessons} draft</span>
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        <span className="font-black text-emerald-700">{g.publishedVerifiedQuestions}</span>
                        <span className="text-app-text-muted"> / {g.draftOrReviewQuestions} queue</span>
                      </td>
                      <td className="py-1.5">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            g.priority === 'P0_CRITICAL'
                              ? 'bg-rose-100 text-rose-900'
                              : g.priority === 'P1_HIGH'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {g.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {subTab === 'OVERVIEW' && ov && (
        <div className="space-y-4">
          {/* Verified Completion Progress Banner */}
          <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-app-text">
                  Verified Curriculum Completion (Calculated Strictly from KICD-Verified Outcomes)
                </div>
                <div className="text-[11px] text-app-text-muted">
                  Unverified and OER-scope areas ({dashboard.unverifiedAreasCount} learning areas) remain visible below and never inflate this percentage.
                </div>
              </div>
              <span className="text-lg font-black text-app-primary">{ov.overallVerifiedCompletionPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-app-surface rounded-full overflow-hidden border border-app-line">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, ov.overallVerifiedCompletionPct)}%` }}
              />
            </div>
          </div>

          {/* 12 Live KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Learning Areas', value: ov.totalLearningAreas, tone: 'text-app-text' },
              { label: 'Inventory Records', value: ov.totalInventoryRecords, tone: 'text-app-text' },
              { label: 'Verified Outcomes', value: ov.verifiedCurriculumOutcomes, tone: 'text-emerald-600' },
              { label: 'Unverified Outcomes', value: ov.unverifiedCurriculumOutcomes, tone: 'text-amber-600' },
              { label: 'Missing KICD Docs', value: ov.missingCurriculumDocuments, tone: 'text-rose-600' },
              { label: 'Failed Gen Jobs', value: ov.failedGenerationJobs, tone: 'text-orange-600' },
              { label: 'Lessons Generated', value: ov.totalLessonsGenerated, tone: 'text-sky-600' },
              { label: 'Questions Generated', value: ov.totalQuestionsGenerated, tone: 'text-sky-600' },
              { label: 'Passing QA', value: ov.contentPassingQa, tone: 'text-emerald-600' },
              { label: 'Failing QA', value: ov.contentFailingQa, tone: 'text-rose-600' },
              { label: 'Pending Admin Review', value: ov.pendingAdminReviews, tone: 'text-amber-600' },
              { label: 'Approved / Published', value: `${ov.approvedContent} / ${ov.publishedContent}`, tone: 'text-emerald-600' }
            ].map(card => (
              <div key={card.label} className="bg-app-card border border-app-line rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase text-app-text-muted">{card.label}</div>
                <div className={`text-lg font-black mt-1 ${card.tone}`}>{card.value}</div>
              </div>
            ))}
          </div>

          {/* Grades 1–9 Completeness Matrix (6 separate indicators per grade & learning area) */}
          <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3 overflow-x-auto">
            <h3 className="text-xs font-black text-app-text uppercase tracking-wide">
              Curriculum Completeness by Grade &amp; Learning Area (6 Separate Indicators)
            </h3>
            <table className="w-full text-xs text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-app-line text-[10px] uppercase text-app-text-muted">
                  <th className="py-2 pr-2">Grade / Learning Area</th>
                  <th className="py-2 pr-2">Verification</th>
                  <th className="py-2 pr-2 text-right">Strands / Records</th>
                  <th className="py-2 pr-2 text-right">Lessons / Qs</th>
                  <th className="py-2 pr-2 text-right">Curriculum %</th>
                  <th className="py-2 pr-2 text-right">Lesson %</th>
                  <th className="py-2 pr-2 text-right">Question %</th>
                  <th className="py-2 pr-2 text-right">QA %</th>
                  <th className="py-2 pr-2 text-right">Approved %</th>
                  <th className="py-2 text-right">Published %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-line">
                {(dashboard.completenessByGradeArea || []).map((row: any) => (
                  <tr key={`${row.gradeId}-${row.learningAreaCode}`} className="hover:bg-app-surface/60">
                    <td className="py-2 pr-2 font-bold text-app-text">
                      <span className="font-mono text-[10px] text-app-text-muted mr-1.5">{row.gradeId}</span>
                      {row.learningAreaName}
                    </td>
                    <td className="py-2 pr-2">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${VER_BADGE[row.verificationStatus] || VER_BADGE.UNVERIFIED}`}>
                        {row.verificationStatus}
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-right text-app-text-muted">{row.expectedStrands} / {row.totalInventoryRecords}</td>
                    <td className="py-2 pr-2 text-right text-app-text">{row.lessonsGenerated} / {row.questionsGenerated}</td>
                    <td className="py-2 pr-2 text-right font-bold">{row.indicators.curriculumCoveragePct}%</td>
                    <td className="py-2 pr-2 text-right">{row.indicators.lessonGenerationCoveragePct}%</td>
                    <td className="py-2 pr-2 text-right">{row.indicators.questionGenerationCoveragePct}%</td>
                    <td className="py-2 pr-2 text-right">{row.indicators.qaCompletionPct}%</td>
                    <td className="py-2 pr-2 text-right">{row.indicators.adminApprovalPct}%</td>
                    <td className="py-2 text-right font-bold text-sky-600">{row.indicators.publicationPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: NAVIGABLE CURRICULUM EXPLORER */}
      {subTab === 'EXPLORER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-app-card border border-app-line rounded-2xl p-3 space-y-3">
            <div className="text-xs font-black text-app-text">1. Grade → Learning Area → Strand → Sub-Strand</div>
            <select
              aria-label="Explorer grade"
              value={activeGradeNode?.gradeId || ''}
              onChange={e => { setExpGrade(e.target.value); setExpArea(''); setExpStrand(''); setExpSubStrand(''); }}
              className="w-full bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-xs font-bold"
            >
              {explorerGrades.map(g => (
                <option key={g.gradeId} value={g.gradeId}>{g.gradeId} ({g.stage})</option>
              ))}
            </select>

            <div className="space-y-1 max-h-48 overflow-y-auto">
              {(activeGradeNode?.learningAreas || []).map((la: any) => (
                <button
                  key={la.code}
                  type="button"
                  onClick={() => { setExpArea(la.code); setExpStrand(''); setExpSubStrand(''); }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer ${
                    activeAreaNode?.code === la.code ? 'bg-app-primary text-white' : 'bg-app-surface text-app-text'
                  }`}
                >
                  <span>{la.name}</span>
                  <span className="text-[10px] opacity-80">{la.verificationStatus}</span>
                </button>
              ))}
            </div>

            {activeAreaNode && (
              <div className="space-y-1 border-t border-app-line pt-2">
                <div className="text-[10px] font-black uppercase text-app-text-muted">Strands &amp; Sub-Strands</div>
                {activeAreaNode.strands.map((st: any) => (
                  <div key={st.code} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => { setExpStrand(st.code); setExpSubStrand(''); }}
                      className="text-xs font-bold text-app-text hover:underline cursor-pointer"
                    >
                      ▸ {st.title}
                    </button>
                    {activeStrandNode?.code === st.code && (
                      <div className="pl-3 space-y-1">
                        {st.subStrands.map((ss: any) => (
                          <button
                            key={ss.code}
                            type="button"
                            onClick={() => setExpSubStrand(ss.code)}
                            className={`w-full text-left px-2 py-1 rounded text-[11px] cursor-pointer ${
                              activeSubStrandNode?.code === ss.code
                                ? 'bg-app-primary/15 text-app-primary font-bold'
                                : 'text-app-text-muted hover:text-app-text'
                            }`}
                          >
                            {ss.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 bg-app-card border border-app-line rounded-2xl p-4 space-y-4 text-xs">
            {!activeSubStrandNode ? (
              <div className="text-app-text-muted p-6 text-center">Select a grade, learning area, and sub-strand to inspect outcomes, lessons, and questions.</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-line pb-3">
                  <div>
                    <h3 className="text-sm font-black text-app-text">{activeSubStrandNode.title}</h3>
                    <div className="text-[11px] text-app-text-muted mt-0.5">
                      Source: {activeSubStrandNode.sourceTitle} ({activeSubStrandNode.sourceUrlOrDocId})
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${VER_BADGE[activeSubStrandNode.verificationStatus] || VER_BADGE.UNVERIFIED}`}>
                      {activeSubStrandNode.verificationStatus}
                    </span>
                    {activeSubStrandNode.isSupplementary && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-600 text-white">
                        SUPPLEMENTARY
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="font-black text-app-text mb-1.5">Learning Outcomes ({activeSubStrandNode.outcomes.length})</div>
                  <ul className="space-y-1">
                    {activeSubStrandNode.outcomes.map((o: any) => (
                      <li key={o.id} className="bg-app-surface border border-app-line rounded-lg px-3 py-1.5">
                        {o.text || <span className="italic text-app-text-muted">No official KICD outcome extracted yet (awaiting PDF upload).</span>}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1.5">
                    <div className="font-black text-app-text">Generated Lessons ({activeSubStrandNode.lessons.length})</div>
                    {activeSubStrandNode.lessons.length === 0 ? (
                      <div className="text-app-text-muted">No generated lessons for this sub-strand yet.</div>
                    ) : (
                      activeSubStrandNode.lessons.map((l: any) => (
                        <div key={l.id} className="bg-app-card border border-app-line rounded-lg p-2">
                          <div className="font-bold text-app-text">{l.title}</div>
                          <div className="text-[10px] text-app-text-muted">{l.id} · {l.status} · QA {l.checksPassed ? 'PASS' : 'FAIL'}</div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-1.5">
                    <div className="font-black text-app-text">Generated Questions ({activeSubStrandNode.questions.length})</div>
                    {activeSubStrandNode.questions.length === 0 ? (
                      <div className="text-app-text-muted">No generated questions for this sub-strand yet.</div>
                    ) : (
                      activeSubStrandNode.questions.slice(0, 6).map((q: any) => (
                        <div key={q.id} className="bg-app-card border border-app-line rounded-lg p-2">
                          <div className="font-semibold text-app-text line-clamp-2">{q.prompt}</div>
                          <div className="text-[10px] text-app-text-muted">{q.difficulty} · {q.status} · QA {q.checksPassed ? 'PASS' : 'FAIL'}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GENERATION JOB CONTROL PANEL & COST LEDGER */}
      {subTab === 'JOBS' && (
        <div className="space-y-4">
          {!isReadOnly && (
            <form onSubmit={handleCreateJobClick} className="bg-app-card border border-app-line rounded-2xl p-4 flex flex-wrap items-end gap-3 text-xs">
              <label className="font-bold text-app-text">
                Target Grade
                <select value={newJobGrade} onChange={e => setNewJobGrade(e.target.value)} className="mt-1 block bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 font-normal">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => <option key={g} value={`grade-${g}`}>Grade {g}</option>)}
                </select>
              </label>
              <label className="font-bold text-app-text">
                Batch Size
                <input type="number" min={1} max={50} value={newJobBatchSize} onChange={e => setNewJobBatchSize(Number(e.target.value))} className="mt-1 block w-20 bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 font-normal" />
              </label>
              <label className="flex items-center gap-2 font-bold text-app-text py-1.5">
                <input
                  type="checkbox"
                  checked={newJobDryRun}
                  disabled={!isSuperAdmin}
                  onChange={e => setNewJobDryRun(e.target.checked)}
                />
                Zero-Spend Dry-Run ($0.00 default)
              </label>
              {!newJobDryRun && isSuperAdmin && (
                <label className="font-bold text-app-text">
                  Job Budget Cap (USD)
                  <input type="number" min={0} step={0.5} value={newJobBudget} onChange={e => setNewJobBudget(Number(e.target.value))} className="mt-1 block w-28 bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 font-normal" />
                </label>
              )}
              <button type="submit" disabled={busy} className="px-3.5 py-1.5 rounded-lg bg-app-primary text-white font-bold cursor-pointer disabled:opacity-50">
                Create Controlled Job
              </button>
            </form>
          )}

          {/* Cost Ledger Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-app-card border border-app-line rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase text-app-text-muted">Actual Spend (Total)</div>
              <div className="text-base font-black text-app-text mt-0.5">${(costLedger.summary?.totalActualCostUsd ?? 0).toFixed(4)}</div>
            </div>
            <div className="bg-app-card border border-app-line rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase text-app-text-muted">Estimated Cost (Total)</div>
              <div className="text-base font-black text-amber-600 mt-0.5">${(costLedger.summary?.totalEstimatedCostUsd ?? 0).toFixed(4)}</div>
            </div>
            <div className="bg-app-card border border-app-line rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase text-app-text-muted">This Month (Actual)</div>
              <div className="text-base font-black text-app-text mt-0.5">${(costLedger.summary?.monthActualCostUsd ?? 0).toFixed(4)}</div>
            </div>
            <div className="bg-app-card border border-app-line rounded-xl p-3">
              <div className="text-[10px] font-bold uppercase text-app-text-muted">Ledger Entries</div>
              <div className="text-base font-black text-app-text mt-0.5">{costLedger.entries.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            <div className="lg:col-span-6 bg-app-card border border-app-line rounded-2xl p-3 space-y-2">
              <div className="font-black text-app-text">Generation Jobs ({jobs.length})</div>
              {jobs.length === 0 ? (
                <div className="text-app-text-muted p-6 text-center">No generation jobs created yet. Create a zero-spend dry-run job above to begin.</div>
              ) : (
                jobs.map(job => (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJobId(job.id)}
                    className={`p-3 rounded-xl border cursor-pointer space-y-2 ${
                      selectedJobId === job.id ? 'border-app-primary bg-app-primary/10' : 'border-app-line bg-app-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-app-text">{job.id} ({job.gradeId || 'multi'})</span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${JOB_BADGE[job.status] || JOB_BADGE.QUEUED}`}>
                        {job.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-app-text-muted">
                      Completed: <strong>{job.completedUnits}</strong> / {job.totalExpectedUnits} · Failed: {job.failedUnits} · {job.dryRun ? 'Dry-Run ($0.00)' : `Paid ($${job.jobBudgetUsd} cap)`}
                    </div>
                    {job.errorDetails && <div className="text-[11px] text-rose-600 font-semibold">{job.errorDetails}</div>}
                    {!isReadOnly && (
                      <div className="flex flex-wrap gap-1.5 pt-1" onClick={e => e.stopPropagation()}>
                        {job.status === 'QUEUED' && (
                          <button type="button" disabled={busy} onClick={() => handleJobAction(job.id, 'run-batch')} className="px-2 py-1 rounded bg-sky-600 text-white font-bold cursor-pointer">
                            Run Batch
                          </button>
                        )}
                        {(job.status === 'QUEUED' || job.status === 'RUNNING') && (
                          <button type="button" disabled={busy} onClick={() => handleJobAction(job.id, 'pause')} className="px-2 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer">
                            Pause
                          </button>
                        )}
                        {(job.status === 'PAUSED' || job.status === 'NEEDS_ADMIN_ATTENTION' || job.status === 'FAILED') && (
                          <button type="button" disabled={busy} onClick={() => handleJobAction(job.id, 'resume')} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer">
                            Resume
                          </button>
                        )}
                        {job.failedUnits > 0 && job.status !== 'CANCELLED' && (
                          <button type="button" disabled={busy} onClick={() => handleJobAction(job.id, 'retry-failed')} className="px-2 py-1 rounded bg-orange-600 text-white font-bold cursor-pointer">
                            Retry Failed
                          </button>
                        )}
                        {job.status !== 'COMPLETED' && job.status !== 'CANCELLED' && (
                          <button type="button" disabled={busy} onClick={() => handleJobAction(job.id, 'cancel')} className="px-2 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer">
                            Cancel
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-6 bg-app-card border border-app-line rounded-2xl p-3 space-y-3">
              <div className="font-black text-app-text">Job Logs &amp; Checkpoints {selectedJobId ? `(${selectedJobId})` : ''}</div>
              {!selectedJobId ? (
                <div className="text-app-text-muted p-6 text-center">Select a job to inspect structured logs and per-unit checkpoints.</div>
              ) : (
                <>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    <div className="text-[10px] font-black uppercase text-app-text-muted">Events ({jobLogs.length})</div>
                    {jobLogs.map(log => (
                      <div key={log.id} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-[11px]">
                        <span className="font-black text-app-text">{log.eventType}</span>: {log.message}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto border-t border-app-line pt-2">
                    <div className="text-[10px] font-black uppercase text-app-text-muted">Checkpoints ({jobCheckpoints.length})</div>
                    {jobCheckpoints.map(cp => (
                      <div key={cp.id} className="bg-app-surface border border-app-line rounded-lg px-2.5 py-1.5 text-[11px] flex justify-between">
                        <span>{cp.inventoryRecordId} ({cp.status})</span>
                        <span>QA: {cp.qaPassed === null ? 'PENDING' : cp.qaPassed ? 'PASS' : 'FAIL'}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MISSING KICD ACQUISITION QUEUE */}
      {subTab === 'ACQUISITION' && (
        <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-app-text">Missing &amp; Blocked KICD Documents Queue ({acqQueue?.total_items ?? 0})</h3>
            <span className="text-[11px] font-bold text-rose-600">{acqQueue?.high_priority_count ?? 0} HIGH priority</span>
          </div>
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
            {(acqQueue?.items || []).slice(0, 60).map((item: any) => (
              <div key={item.id} className="bg-app-surface border border-app-line rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-app-text mr-2">{item.grade_id}</span>
                  <strong>{item.learning_area_name}</strong> ({item.track})
                  <div className="text-[11px] text-app-text-muted">{item.recommended_action}</div>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-900">
                  {item.blocker_status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Paid / Destructive Actions */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-app-card border border-app-line rounded-2xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <h3 className="text-sm font-black text-app-text">{confirmModal.title}</h3>
            <p className="text-xs text-app-text-muted">{confirmModal.body}</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmModal(null)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-app-surface border border-app-line text-app-text cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={confirmModal.onConfirm} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white cursor-pointer">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
