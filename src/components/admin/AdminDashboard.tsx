import React, { useState, useEffect } from 'react';
import {
  adminService,
  AdminRoleInfo,
  AdminOverviewStats,
  DailyActiveItem,
  HardestQuestionItem,
  LessonCompletionItem,
  ProblemReportItem,
  AdminUserItem,
  MpesaPaymentItem,
  GameSettingsConfig,
  NotificationCampaignDraft,
  AuditLogEntry,
  AdminServiceError,
  AdminAICandidateItem,
  AdminContentGapReport
} from '../../services/adminService.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel, User } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { AnalyticsDashboard } from './AnalyticsDashboard.js';

interface Props {
  currentUser?: User | null;
  onSignOut?: () => void;
}

export type AdminSection =
  | 'OVERVIEW'
  | 'CONTENT'
  | 'AI_GENERATION'
  | 'QUESTIONS'
  | 'QUESTION_ANALYTICS'
  | 'ANALYTICS'
  | 'REPORTS'
  | 'FAILURES'
  | 'COMPLETIONS'
  | 'DAILY_ACTIVE'
  | 'USERS'
  | 'PAYMENTS'
  | 'GAME_SETTINGS'
  | 'NOTIFICATIONS'
  | 'ROLES_AUDIT';

export const AdminDashboard: React.FC<Props> = ({ currentUser, onSignOut }) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('OVERVIEW');
  const [roleInfo, setRoleInfo] = useState<AdminRoleInfo | null>(null);
  const [systemHealth, setSystemHealth] = useState<{ status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; latencyMs: number }>({ status: 'HEALTHY', latencyMs: 35 });
  const [errorNotice, setErrorNotice] = useState<AdminServiceError | null>(null);

  // 1. Overview
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [dau, setDau] = useState<DailyActiveItem[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // 2. Content (Questions Table)
  const [questions, setQuestions] = useState<Question[]>([]);
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuestion, setSearchQuestion] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ContentStatus>('PUBLISHED');
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Question Form Modal
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);

  // 3. Question Analytics
  const [hardestQuestions, setHardestQuestions] = useState<HardestQuestionItem[]>([]);
  const [lessonCompletions, setLessonCompletions] = useState<LessonCompletionItem[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // 4. Reports Queue
  const [reports, setReports] = useState<ProblemReportItem[]>([]);
  const [reportFilter, setReportFilter] = useState<'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('OPEN');
  const [loadingReports, setLoadingReports] = useState(false);

  // 5. Users Search
  const [userQuery, setUserQuery] = useState('');
  const [searchResults, setSearchResults] = useState<AdminUserItem[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  // 6. Payments
  const [payments, setPayments] = useState<MpesaPaymentItem[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // 7. Game Settings
  const [gameSettings, setGameSettings] = useState<GameSettingsConfig | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState(false);

  // 8. Notifications
  const [campaigns, setCampaigns] = useState<NotificationCampaignDraft[]>([]);
  const [newCampaignTitle, setNewCampaignTitle] = useState('');
  const [newCampaignBody, setNewCampaignBody] = useState('');
  const [newCampaignChannel, setNewCampaignChannel] = useState<'PUSH' | 'SMS' | 'BOTH'>('PUSH');
  const [newCampaignAudience, setNewCampaignAudience] = useState<'ALL_PARENTS' | 'ACTIVE_LEARNERS' | 'INACTIVE_7_DAYS' | 'GRADE_4_PARENTS'>('ALL_PARENTS');
  const [isNewCampaignOpen, setIsNewCampaignOpen] = useState(false);

  // 9. Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // 10. AI Question Review Queue & Content Gap Lab
  const [aiCandidates, setAiCandidates] = useState<AdminAICandidateItem[]>([]);
  const [loadingAiCandidates, setLoadingAiCandidates] = useState(false);
  const [aiStatusFilter, setAiStatusFilter] = useState<'ALL' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED'>('ALL');
  const [aiGradeFilter, setAiGradeFilter] = useState<string>('ALL');
  const [contentGapReport, setContentGapReport] = useState<AdminContentGapReport | null>(null);
  const [loadingGaps, setLoadingGaps] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const loadAiCandidates = async () => {
    setLoadingAiCandidates(true);
    const res = await adminService.getAICandidates({
      status: aiStatusFilter,
      grade: aiGradeFilter !== 'ALL' ? Number(aiGradeFilter) : undefined
    });
    setLoadingAiCandidates(false);
    if (res.error) setErrorNotice(res.error);
    else setAiCandidates(res.candidates);
  };

  const loadContentGaps = async () => {
    setLoadingGaps(true);
    const res = await adminService.getContentGaps();
    setLoadingGaps(false);
    if (res.error) setErrorNotice(res.error);
    else setContentGapReport(res.report);
  };

  const handleReviewCandidate = async (candidateId: string, action: 'APPROVE' | 'REJECT', reason?: string) => {
    sound.playClick();
    const res = await adminService.reviewAICandidate(candidateId, action, reason);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setAiCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', rejection_reason: reason } : c));
    }
  };

  const handlePublishCandidate = async (candidateId: string) => {
    sound.playClick();
    const res = await adminService.publishAICandidate(candidateId);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setAiCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: 'PUBLISHED' } : c));
      setAiMessage('Question successfully published to live CBE curriculum bank!');
      setTimeout(() => setAiMessage(null), 4000);
    }
  };

  const handleTriggerAIGeneration = async (mockMode: boolean = false) => {
    setGeneratingAi(true);
    setAiMessage(null);
    sound.playClick();
    const res = await adminService.triggerAIGeneration(mockMode);
    setGeneratingAi(false);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setAiMessage(res.message || 'AI Batch Run completed successfully!');
      await loadAiCandidates();
      await loadContentGaps();
    }
  };

  useEffect(() => {
    initAdmin();
  }, []);

  const initAdmin = async () => {
    try {
      const [roleRes, healthRes] = await Promise.all([
        adminService.getAdminRoles(currentUser?.id),
        adminService.getSystemHealth()
      ]);
      setRoleInfo(roleRes.roleInfo);
      setSystemHealth(healthRes);

      if (roleRes.error) {
        setErrorNotice(roleRes.error);
      }

      if (roleRes.roleInfo && roleRes.roleInfo.role !== null) {
        loadOverview();
        loadQuestions();
      }
    } catch (err: any) {
      console.error('Failed to init admin dashboard:', err);
    }
  };

  const loadOverview = async () => {
    setLoadingOverview(true);
    const [ovRes, dauRes] = await Promise.all([
      adminService.getOverview(),
      adminService.getDailyActiveLearners()
    ]);
    if (ovRes.error) setErrorNotice(ovRes.error);
    setOverview(ovRes.stats);
    setDau(dauRes.dau);
    setLoadingOverview(false);
  };

  const loadQuestions = async () => {
    setLoadingQuestions(true);
    try {
      const res = await cbeApi.getAdminQuestions();
      setQuestions(res.questions || []);
    } catch (err: any) {
      console.warn('Questions load notice:', err);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    const [hRes, cRes] = await Promise.all([
      adminService.getHardestQuestions(),
      adminService.getLessonCompletionRates()
    ]);
    if (hRes.error) setErrorNotice(hRes.error);
    setHardestQuestions(hRes.failures);
    setLessonCompletions(cRes.completions);
    setLoadingAnalytics(false);
  };

  const loadReports = async (status: 'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL' = reportFilter) => {
    setLoadingReports(true);
    const res = await adminService.getProblemReports(status);
    if (res.error) setErrorNotice(res.error);
    setReports(res.reports);
    setLoadingReports(false);
  };

  const loadPayments = async () => {
    setLoadingPayments(true);
    const res = await adminService.getMpesaPayments();
    if (res.error) setErrorNotice(res.error);
    setPayments(res.payments);
    setLoadingPayments(false);
  };

  const loadGameSettings = async () => {
    const res = await adminService.getGameSettings();
    if (res.error) setErrorNotice(res.error);
    setGameSettings(res.settings);
  };

  const loadNotifications = async () => {
    const res = await adminService.getNotificationCampaigns();
    if (res.error) setErrorNotice(res.error);
    setCampaigns(res.campaigns);
  };

  const loadAuditLogs = async () => {
    setLoadingAudit(true);
    const res = await adminService.getAuditLogs();
    if (res.error) setErrorNotice(res.error);
    setAuditLogs(res.logs);
    setLoadingAudit(false);
  };

  // Section switcher with lazy data loading
  const handleSelectSection = (sec: AdminSection) => {
    sound.playClick();
    setActiveSection(sec);
    if (sec === 'QUESTION_ANALYTICS') loadAnalytics();
    if (sec === 'REPORTS') loadReports();
    if (sec === 'PAYMENTS') loadPayments();
    if (sec === 'GAME_SETTINGS') loadGameSettings();
    if (sec === 'NOTIFICATIONS') loadNotifications();
    if (sec === 'ROLES_AUDIT') loadAuditLogs();
    if (sec === 'AI_GENERATION') {
      loadAiCandidates();
      loadContentGaps();
    }
  };

  // Content actions
  const handleSetQuestionStatus = async (qId: string, st: ContentStatus) => {
    sound.playClick();
    const res = await adminService.setQuestionStatus(qId, st);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setQuestions(prev => prev.map(q => q.id === qId ? { ...q, contentStatus: st } : q));
    }
  };

  const handleBulkStatusChange = async () => {
    if (selectedQuestions.length === 0) return;
    sound.playClick();
    const res = await adminService.bulkSetQuestionStatus(selectedQuestions, bulkStatus);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setQuestions(prev => prev.map(q => selectedQuestions.includes(q.id) ? { ...q, contentStatus: bulkStatus } : q));
      setSelectedQuestions([]);
    }
  };

  const handleSearchUsers = async (q: string) => {
    setUserQuery(q);
    if (q.trim().length >= 3) {
      setSearchingUsers(true);
      const res = await adminService.searchUsers(q);
      setSearchingUsers(false);
      if (res.error) setErrorNotice(res.error);
      setSearchResults(res.users);
    } else {
      setSearchResults([]);
    }
  };

  const handleSaveGameSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameSettings) return;
    setSavingSettings(true);
    sound.playClick();
    const res = await adminService.updateGameSettings(gameSettings);
    setSavingSettings(false);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setSettingsSavedMsg(true);
      setTimeout(() => setSettingsSavedMsg(false), 3000);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignTitle.trim() || !newCampaignBody.trim()) return;
    sound.playClick();
    const res = await adminService.saveNotificationCampaign({
      title: newCampaignTitle.trim(),
      body: newCampaignBody.trim(),
      channel: newCampaignChannel,
      audience: newCampaignAudience,
      status: 'DRAFT'
    });
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setNewCampaignTitle('');
      setNewCampaignBody('');
      setIsNewCampaignOpen(false);
      loadNotifications();
    }
  };

  const handleResolveReport = async (reportId: string, action: 'RESOLVED' | 'DISMISSED') => {
    sound.playClick();
    const res = await adminService.updateReportStatus(reportId, action);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      loadReports();
    }
  };

  // Role permissions filtering
  const isSuperAdmin = roleInfo?.role === 'super_admin';
  const canAccessSection = (sec: AdminSection): boolean => {
    if (!roleInfo || roleInfo.role === null) return false;
    if (isSuperAdmin) return true;
    if (sec === 'ROLES_AUDIT') return false; // super_admin only
    if (roleInfo.role === 'content_editor') return ['OVERVIEW', 'CONTENT', 'AI_GENERATION', 'QUESTIONS', 'QUESTION_ANALYTICS', 'REPORTS'].includes(sec);
    if (roleInfo.role === 'finance') return ['OVERVIEW', 'PAYMENTS'].includes(sec);
    if (roleInfo.role === 'support') return ['OVERVIEW', 'USERS', 'REPORTS'].includes(sec);
    if (roleInfo.role === 'analyst') return ['OVERVIEW', 'QUESTION_ANALYTICS', 'ANALYTICS', 'FAILURES', 'COMPLETIONS', 'DAILY_ACTIVE'].includes(sec);
    return true;
  };

  const isUnauthorized = currentUser && currentUser.role !== 'ADMIN' || !roleInfo || roleInfo.role === null || errorNotice?.isAccessDenied;
  if (isUnauthorized) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-800/40 rounded-2xl p-6 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-rose-950/60 border border-rose-800/60 text-rose-400 flex items-center justify-center mx-auto mb-4 text-3xl">
            🔒
          </div>
          <h2 className="text-xl font-bold text-white mb-2">You don't have access</h2>
          <p className="text-xs text-rose-400/80 font-semibold mb-2">Access Restricted: Admin Role Required</p>
          <p className="text-sm text-slate-400 mb-6">
            You do not have permissions to access the Jifuno Admin Control Panel. Only accounts with verified administrative privileges can view this area.
          </p>
        </div>
      </div>
    );
  }

  const activeTab = activeSection;

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Dense Admin Header */}
      <header className="sticky top-0 z-30 bg-slate-900 border-b border-slate-800 px-4 md:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-lg">
            🦅
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white tracking-tight">Jifuno Admin Control</span>
              <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700">
                v1.2.0-cbe
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Kenyan CBC Curriculum & Operations Panel
            </span>
          </div>
        </div>

        {/* System Health Badge (get_system_health) */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1 rounded-xl text-xs">
            <span className={`w-2.5 h-2.5 rounded-full ${
              systemHealth.status === 'HEALTHY' ? 'bg-emerald-400 animate-pulse' : systemHealth.status === 'DEGRADED' ? 'bg-amber-400' : 'bg-rose-500'
            }`} />
            <span className="font-bold text-[11px] text-slate-300">
              System: {systemHealth.status} ({systemHealth.latencyMs}ms)
            </span>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-500/40 text-purple-300">
            {roleInfo?.role || 'Admin'}
          </span>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-slate-300 hover:text-rose-200 border border-slate-700 hover:border-rose-700/50 transition-all cursor-pointer flex items-center gap-1.5"
              title="Sign out of Admin Control"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* 42501 Error Banner */}
      {errorNotice && (
        <div className={`mx-4 md:mx-6 mt-3 p-3 rounded-xl text-xs font-semibold flex items-center justify-between ${
          errorNotice.isAccessDenied ? 'bg-amber-950/80 border border-amber-600 text-amber-200' : 'bg-rose-950/80 border border-rose-600 text-rose-200'
        }`}>
          <div className="flex items-center gap-2">
            <span>🛡️</span>
            <span>{errorNotice.message}</span>
          </div>
          <button type="button" onClick={() => setErrorNotice(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Main Admin Workspace (Sidebar + Dense Content) */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Dense Left Nav */}
        <nav className="w-full md:w-56 bg-slate-900/60 border-r border-slate-800/80 p-2 space-y-1">
          {[
            { id: 'OVERVIEW' as const, label: 'Overview & DAU', icon: '📊' },
            { id: 'CONTENT' as const, label: 'Content Bank', icon: '📝' },
            { id: 'AI_GENERATION' as const, label: 'AI Review Queue', icon: '🤖' },
            { id: 'QUESTION_ANALYTICS' as const, label: 'Question Analytics', icon: '📈' },
            { id: 'ANALYTICS' as const, label: 'Executive Analytics', icon: '🎯' },
            { id: 'REPORTS' as const, label: 'Reports Queue', icon: '⚠️' },
            { id: 'USERS' as const, label: 'Users Directory', icon: '👥' },
            { id: 'PAYMENTS' as const, label: 'M-Pesa Payments', icon: '💳' },
            { id: 'GAME_SETTINGS' as const, label: 'Game XP & Hearts', icon: '⚙️' },
            { id: 'NOTIFICATIONS' as const, label: 'Campaigns', icon: '📣' },
            { id: 'ROLES_AUDIT' as const, label: 'Roles & Audit', icon: '🔒' }
          ].filter(item => canAccessSection(item.id)).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectSection(tab.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Content Panel */}
        <main className="flex-1 p-4 md:p-6 overflow-x-auto space-y-6">
          {/* 1. OVERVIEW SECTION (admin_get_overview + get_admin_daily_active_learners) */}
          {activeSection === 'OVERVIEW' && (
            <div className="space-y-6">
              {/* Cards from admin_get_overview */}
              {loadingOverview ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-slate-900 rounded-2xl animate-pulse" />)}
                </div>
              ) : overview && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Learners</span>
                    <div className="text-2xl font-black text-emerald-400 my-1">{overview.totalLearners}</div>
                    <span className="text-[11px] text-slate-500">Active Today: {overview.activeToday}</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Question Bank</span>
                    <div className="text-2xl font-black text-amber-400 my-1">{overview.totalQuestions}</div>
                    <span className="text-[11px] text-slate-500">Pending Review: {overview.pendingReviews}</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Open Issue Reports</span>
                    <div className="text-2xl font-black text-rose-400 my-1">{overview.openReports}</div>
                    <span className="text-[11px] text-slate-500">Learner reported bugs</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Revenue</span>
                    <div className="text-2xl font-black text-emerald-300 my-1">KES {overview.totalRevenueKes.toLocaleString()}</div>
                    <span className="text-[11px] text-slate-500">M-Pesa Verified</span>
                  </div>
                </div>
              )}

              {/* DAU Chart (get_admin_daily_active_learners) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">7-Day Daily Active Learners (DAU)</h3>
                  <span className="text-xs text-emerald-400 font-bold">from get_admin_daily_active_learners</span>
                </div>

                <div className="h-44 flex items-end justify-between gap-2 pt-6 px-2 border-b border-slate-800">
                  {dau.map(d => {
                    const heightPct = Math.min(100, Math.max(15, (d.active_learners_count / 350) * 100));
                    return (
                      <div key={d.activity_date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                        <span className="text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          {d.active_learners_count}
                        </span>
                        <div
                          className="w-full bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-lg transition-all"
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[10px] font-mono text-slate-500">{d.activity_date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. CONTENT SECTION (Questions Table with filters, search, bulk status) */}
          {(activeSection === 'CONTENT' || activeSection === 'QUESTIONS') && (
            <div className="space-y-4">
              {/* Filter controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Search prompt or question ID..."
                    value={searchQuestion}
                    onChange={e => setSearchQuestion(e.target.value)}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs w-56 text-white"
                  />

                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>

                  <select
                    value={gradeFilter}
                    onChange={e => setGradeFilter(e.target.value)}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="ALL">All Grades</option>
                    <option value="grade-3">Grade 3</option>
                    <option value="grade-4">Grade 4</option>
                    <option value="grade-5">Grade 5</option>
                    <option value="grade-6">Grade 6</option>
                  </select>
                </div>

                {/* Bulk Status Change */}
                {selectedQuestions.length > 0 && (
                  <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-300 font-bold px-2">{selectedQuestions.length} selected</span>
                    <select
                      value={bulkStatus}
                      onChange={e => setBulkStatus(e.target.value as ContentStatus)}
                      className="p-1 bg-slate-900 text-xs text-white rounded border border-slate-600"
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="REVIEW">REVIEW</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleBulkStatusChange}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded cursor-pointer"
                    >
                      Apply Status
                    </button>
                  </div>
                )}
              </div>

              {/* Dense Questions Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={selectedQuestions.length > 0 && selectedQuestions.length === questions.length}
                          onChange={e => {
                            setSelectedQuestions(e.target.checked ? questions.map(q => q.id) : []);
                          }}
                        />
                      </th>
                      <th className="p-3">Prompt</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Sub-strand</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {questions
                      .filter(q => statusFilter === 'ALL' || q.contentStatus === statusFilter)
                      .filter(q => gradeFilter === 'ALL' || (q as any).gradeId === gradeFilter || q.id.toLowerCase().includes(gradeFilter.toLowerCase()))
                      .filter(q => !searchQuestion || q.prompt.toLowerCase().includes(searchQuestion.toLowerCase()) || q.id.includes(searchQuestion))
                      .slice(0, 30)
                      .map(q => (
                        <tr key={q.id} className="hover:bg-slate-850">
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={selectedQuestions.includes(q.id)}
                              onChange={e => {
                                setSelectedQuestions(prev =>
                                  e.target.checked ? [...prev, q.id] : prev.filter(id => id !== q.id)
                                );
                              }}
                            />
                          </td>
                          <td className="p-3 font-medium text-white max-w-sm truncate" title={q.prompt}>
                            {q.prompt}
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-400">{q.type}</td>
                          <td className="p-3 font-mono text-[11px] text-slate-400">{q.subStrandId}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              q.contentStatus === 'PUBLISHED'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : q.contentStatus === 'REVIEW'
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : 'bg-slate-800 text-slate-400'
                            }`}>
                              {q.contentStatus}
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-1">
                            <button
                              type="button"
                              onClick={() => handleSetQuestionStatus(q.id, 'PUBLISHED')}
                              className="px-2 py-1 bg-emerald-900/60 hover:bg-emerald-700 text-emerald-200 text-[10px] font-bold rounded cursor-pointer"
                            >
                              Publish
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetQuestionStatus(q.id, 'ARCHIVED')}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded cursor-pointer"
                            >
                              Archive
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AI QUESTION LAB & REVIEW QUEUE SECTION */}
          {activeSection === 'AI_GENERATION' && (
            <div className="space-y-6">
              {/* Header Banner & Controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🤖</span>
                      <h3 className="text-base font-black text-white">AI Question Generation & Review Queue</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                        Zero Cost (KSh 0) • Free Tier
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Curriculum-grounded generation for CBC Grades 3–6. Strictly audited by a 10-check automated quality gate with deterministic arithmetic verification. Requires admin review before publication.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={() => handleTriggerAIGeneration(false)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold text-white shadow-sm flex items-center gap-2 ${
                        generatingAi ? 'bg-slate-700 cursor-not-allowed opacity-70' : 'bg-emerald-600 hover:bg-emerald-500 cursor-pointer'
                      }`}
                    >
                      <span>⚡</span>
                      <span>{generatingAi ? 'Generating Batch...' : 'Trigger AI Run (Max 20)'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={() => handleTriggerAIGeneration(true)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>🧪</span>
                      <span>Dry-run / Mock</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => { loadAiCandidates(); loadContentGaps(); }}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                    >
                      🔄 Refresh
                    </button>
                  </div>
                </div>

                {/* Status/Feedback Alert */}
                {aiMessage && (
                  <div className="p-3 bg-emerald-950/70 border border-emerald-600/60 rounded-xl text-xs font-bold text-emerald-200 flex items-center gap-2">
                    <span>✨</span>
                    <span>{aiMessage}</span>
                  </div>
                )}

                {/* Content Gap Detector Summary */}
                {contentGapReport && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-amber-400 uppercase tracking-wide">Content Gap Detector</span>
                        <span className="text-[11px] text-slate-400">({contentGapReport.totalSubStrandsEvaluated} sub-strands audited)</span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400">
                        {contentGapReport.targetTopicsCount} priority strands targeted (capped at 20 questions)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {contentGapReport.targets.map(t => (
                        <div key={`${t.grade}-${t.subStrandId}`} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              Grade {t.grade} {t.subject}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                              {t.existingApprovedCount} approved
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white truncate" title={t.subStrandTitle}>
                            {t.subStrandTitle}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between">
                            <span>Allocated: +{t.allocatedQuestions}</span>
                            <span className="text-emerald-400 font-mono">KSh 0.00</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Review Queue Filters & List */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black text-white">Filter Candidates:</span>
                    <select
                      value={aiStatusFilter}
                      onChange={e => {
                        const val = e.target.value as any;
                        setAiStatusFilter(val);
                      }}
                      className="p-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING_REVIEW">Pending Review</option>
                      <option value="APPROVED">Approved</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="REJECTED">Rejected</option>
                    </select>

                    <select
                      value={aiGradeFilter}
                      onChange={e => setAiGradeFilter(e.target.value)}
                      className="p-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    >
                      <option value="ALL">All Grades</option>
                      <option value="3">Grade 3</option>
                      <option value="4">Grade 4</option>
                      <option value="5">Grade 5</option>
                      <option value="6">Grade 6</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => loadAiCandidates()}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Filter
                    </button>
                  </div>

                  <span className="text-xs text-slate-400">
                    Showing {aiCandidates.length} candidate{aiCandidates.length === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Candidate Cards */}
                {loadingAiCandidates ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-28 bg-slate-950 rounded-xl animate-pulse" />)}
                  </div>
                ) : aiCandidates.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-950 rounded-xl border border-dashed border-slate-800">
                    No generated question candidates match your current filter. Trigger a batch run above to generate new questions for under-represented topics.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {aiCandidates.map(cand => (
                      <div
                        key={cand.id}
                        className={`bg-slate-950 border rounded-xl p-4 transition-all space-y-3 ${
                          cand.status === 'PUBLISHED'
                            ? 'border-emerald-800/60'
                            : cand.status === 'REJECTED'
                            ? 'border-rose-900/40 opacity-75'
                            : cand.status === 'APPROVED'
                            ? 'border-sky-800/60'
                            : 'border-amber-700/60'
                        }`}
                      >
                        {/* Badges Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-200">
                              Grade {cand.grade} {cand.subject}
                            </span>
                            <span className="text-xs font-bold text-slate-300">
                              {cand.topic}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-950 text-purple-300 border border-purple-800">
                              {cand.difficulty}
                            </span>
                            {cand.arithmetic_verified && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
                                <span>✓</span> Deterministic Arithmetic Verified
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              cand.quality_score >= 90
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                                : 'bg-amber-950 text-amber-300 border-amber-800'
                            }`}>
                              Quality Score: {cand.quality_score}/100
                            </span>

                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              cand.status === 'PUBLISHED'
                                ? 'bg-emerald-600 text-white'
                                : cand.status === 'APPROVED'
                                ? 'bg-sky-600 text-white'
                                : cand.status === 'REJECTED'
                                ? 'bg-rose-900 text-rose-200'
                                : 'bg-amber-600 text-white'
                            }`}>
                              {cand.status}
                            </span>
                          </div>
                        </div>

                        {/* Question Prompt */}
                        <div className="text-sm font-semibold text-white">
                          {cand.question_text}
                        </div>

                        {/* Options */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {cand.options.map((opt, idx) => {
                            const isCorrect = opt.trim() === cand.correct_answer.trim();
                            return (
                              <div
                                key={idx}
                                className={`p-2 rounded-lg border font-medium flex items-center justify-between ${
                                  isCorrect
                                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200 font-bold'
                                    : 'bg-slate-900 border-slate-800 text-slate-300'
                                }`}
                              >
                                <span>{String.fromCharCode(65 + idx)}. {opt}</span>
                                {isCorrect && <span className="text-emerald-400">✓ Correct Key</span>}
                              </div>
                            );
                          })}
                        </div>

                        {/* Explanation & Validation Notes */}
                        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs space-y-1">
                          <div className="text-slate-400">
                            <span className="font-bold text-slate-300">Pedagogical Explanation: </span>
                            {cand.explanation}
                          </div>
                          {cand.validation_notes && (
                            <div className="text-[11px] text-slate-500 font-mono">
                              Quality Gate Audit: {cand.validation_notes}
                            </div>
                          )}
                          {cand.rejection_reason && (
                            <div className="text-[11px] text-rose-400 font-semibold">
                              Rejection Reason: {cand.rejection_reason}
                            </div>
                          )}
                        </div>

                        {/* Metadata & Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-900">
                          <div className="text-[10px] text-slate-500 flex items-center gap-3 font-mono">
                            <span>Model: {cand.model}</span>
                            <span>Tokens: ~{cand.tokens_used || 240}</span>
                            <span className="text-emerald-400">Cost: $0.00 (Free Tier)</span>
                            <span>{new Date(cand.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            {cand.status === 'PENDING_REVIEW' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleReviewCandidate(cand.id, 'APPROVE')}
                                  className="px-3 py-1 bg-sky-900/60 hover:bg-sky-700 text-sky-200 text-xs font-bold rounded-lg border border-sky-700 cursor-pointer"
                                >
                                  Approve Candidate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewCandidate(cand.id, 'REJECT', 'Rejected by administrator')}
                                  className="px-3 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 text-xs font-bold rounded-lg border border-rose-800 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {cand.status === 'APPROVED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handlePublishCandidate(cand.id)}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                                >
                                  Publish to Live Bank
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewCandidate(cand.id, 'REJECT', 'Rejected after initial approval')}
                                  className="px-3 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 text-xs font-bold rounded-lg border border-rose-800 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {cand.status === 'PUBLISHED' && (
                              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                                <span>✓</span> Published to Learners
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. QUESTION ANALYTICS SECTION (Hardest questions & completion rates) */}
          {(activeSection === 'QUESTION_ANALYTICS' || activeSection === 'FAILURES' || activeSection === 'COMPLETIONS' || activeSection === 'DAILY_ACTIVE') && (
            <div className="space-y-6">
              {/* Hardest Questions */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">Hardest Questions by Failure Rate</h3>
                  <span className="text-xs text-rose-400 font-bold">from get_admin_question_failure_rates</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="p-2.5">Prompt</th>
                        <th className="p-2.5">Sub-Strand</th>
                        <th className="p-2.5">Attempts</th>
                        <th className="p-2.5">Failures</th>
                        <th className="p-2.5">Failure %</th>
                        <th className="p-2.5">Avg Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {hardestQuestions.map(h => (
                        <tr key={h.question_id} className="hover:bg-slate-850">
                          <td className="p-2.5 font-medium text-white max-w-sm truncate">{h.prompt}</td>
                          <td className="p-2.5 font-mono text-slate-400">{h.sub_strand_id}</td>
                          <td className="p-2.5 font-mono text-slate-300">{h.total_attempts}</td>
                          <td className="p-2.5 font-mono text-rose-400">{h.failed_attempts}</td>
                          <td className="p-2.5 font-bold text-rose-400">
                            {h.failure_rate_pct}%
                            {h.failure_rate_pct >= 50 && (
                              <span className="ml-2 inline-block px-1.5 py-0.5 rounded text-[10px] bg-rose-950 text-rose-300 border border-rose-800">
                                High Friction
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 font-mono text-slate-400">{Math.round(h.avg_time_ms / 1000)}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lesson Completion Rates */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">Lesson Completion Rates</h3>
                  <span className="text-xs text-emerald-400 font-bold">from get_admin_lesson_completion_rates</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lessonCompletions.map(c => (
                    <div key={c.lesson_id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{c.lesson_id}</span>
                        <span className="text-emerald-400 font-bold text-xs">{c.completion_rate_pct}% complete</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${c.completion_rate_pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{c.completed_count} of {c.total_learners} learners</span>
                        <span>Avg Score: {c.avg_score_pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. REPORTS QUEUE SECTION */}
          {activeSection === 'REPORTS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">Learner Problem Reports</h3>
                <div className="flex gap-1.5">
                  {(['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setReportFilter(st);
                        loadReports(st);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        reportFilter === st ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {reports.map(rep => (
                  <div key={rep.report_id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{rep.prompt}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        rep.status === 'OPEN' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {rep.status}
                      </span>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-xl text-xs text-amber-200/90 border border-amber-900/40">
                      <strong>Learner Note: </strong>{rep.note}
                    </div>

                    {rep.status === 'OPEN' && (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.report_id, 'DISMISSED')}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg cursor-pointer"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.report_id, 'RESOLVED')}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg cursor-pointer"
                        >
                          Resolve & Mark Fixed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXECUTIVE ANALYTICS SECTION (AnalyticsDashboard) */}
          {(activeSection === 'ANALYTICS' || activeTab === 'ANALYTICS') && (
            <div className="space-y-4">
              <AnalyticsDashboard />
            </div>
          )}

          {/* 5. USERS SEARCH SECTION (admin_search_users, min 3 chars) */}
          {activeSection === 'USERS' && (
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                <label className="text-xs font-bold text-slate-300">Live User Directory Search (min 3 chars)</label>
                <input
                  type="text"
                  placeholder="Type student name, parent email, or role..."
                  value={userQuery}
                  onChange={e => handleSearchUsers(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              {searchingUsers ? (
                <div className="text-center py-6 text-slate-500 text-xs">Searching user registry...</div>
              ) : searchResults.length > 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="p-3">Name</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {searchResults.map(u => (
                        <tr key={u.id} className="hover:bg-slate-850">
                          <td className="p-3 font-bold text-white">{u.name}</td>
                          <td className="p-3 font-mono text-slate-300">{u.email}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                              {u.role}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{u.created_at.slice(0, 10)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : userQuery.length >= 3 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">
                  No users found matching "{userQuery}".
                </div>
              ) : null}
            </div>
          )}

          {/* 6. PAYMENTS SECTION (mpesa_payments table, failed payments highlighted) */}
          {activeSection === 'PAYMENTS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">M-Pesa Payment Transactions</h3>
                <span className="text-xs text-slate-500">from mpesa_payments</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-3">Receipt / ID</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Plan</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {payments.map(p => (
                      <tr key={p.id} className={p.status === 'FAILED' ? 'bg-rose-950/20' : 'hover:bg-slate-850'}>
                        <td className="p-3 font-mono font-bold text-white">
                          {p.mpesa_receipt_number || p.checkout_request_id}
                        </td>
                        <td className="p-3 font-mono text-slate-400">{p.phone_number}</td>
                        <td className="p-3 font-bold text-emerald-400">KES {p.amount_kes}</td>
                        <td className="p-3 font-mono text-slate-300">{p.plan_id || 'SUBSCRIPTION'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === 'SUCCESS'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-rose-950 text-rose-300 border border-rose-800'
                          }`}>
                            {p.status}
                          </span>
                          {p.failure_reason && (
                            <p className="text-[10px] text-rose-400 mt-1 max-w-xs">{p.failure_reason}</p>
                          )}
                        </td>
                        <td className="p-3 text-slate-500">{p.created_at.slice(0, 16).replace('T', ' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. GAME SETTINGS (XP & Hearts values) */}
          {activeSection === 'GAME_SETTINGS' && gameSettings && (
            <form onSubmit={handleSaveGameSettings} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white">Game Reward & Hearts Calibration</h3>
                  <p className="text-xs text-slate-500">Configure gamification rates across child sessions</p>
                </div>
                {settingsSavedMsg && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2 py-1 rounded">
                    ✓ Saved!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Base XP per Correct</label>
                  <input
                    type="number"
                    min="1"
                    value={gameSettings.baseXpPerCorrect}
                    onChange={e => setGameSettings({ ...gameSettings, baseXpPerCorrect: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Speed Bonus XP</label>
                  <input
                    type="number"
                    min="0"
                    value={gameSettings.speedBonusXp}
                    onChange={e => setGameSettings({ ...gameSettings, speedBonusXp: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Max Hearts</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={gameSettings.maxHearts}
                    onChange={e => setGameSettings({ ...gameSettings, maxHearts: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Heart Recharge (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    value={gameSettings.heartRegenMinutes}
                    onChange={e => setGameSettings({ ...gameSettings, heartRegenMinutes: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Update Game Settings'}
              </button>
            </form>
          )}

          {/* 8. NOTIFICATIONS SECTION */}
          {activeSection === 'NOTIFICATIONS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white">Parent & Learner Notification Campaigns</h3>
                  <p className="text-xs text-slate-500">Draft push and SMS notification broadcasts</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewCampaignOpen(!isNewCampaignOpen)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  + New Campaign
                </button>
              </div>

              {isNewCampaignOpen && (
                <form onSubmit={handleCreateCampaign} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 max-w-xl">
                  <h4 className="text-xs font-bold text-white">Create Notification Draft</h4>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. End of Term Revision is Open!"
                      value={newCampaignTitle}
                      onChange={e => setNewCampaignTitle(e.target.value)}
                      className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Message Body</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Enter SMS or Push notification text..."
                      value={newCampaignBody}
                      onChange={e => setNewCampaignBody(e.target.value)}
                      className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Channel</label>
                      <select
                        value={newCampaignChannel}
                        onChange={e => setNewCampaignChannel(e.target.value as any)}
                        className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="PUSH">App Push Notification</option>
                        <option value="SMS">SMS Message</option>
                        <option value="BOTH">Both Push & SMS</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Audience</label>
                      <select
                        value={newCampaignAudience}
                        onChange={e => setNewCampaignAudience(e.target.value as any)}
                        className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="ALL_PARENTS">All Registered Parents</option>
                        <option value="ACTIVE_LEARNERS">Active Learners (Past 7d)</option>
                        <option value="INACTIVE_7_DAYS">Inactive Learners (&gt;7d)</option>
                        <option value="GRADE_4_PARENTS">Grade 4 Parents Only</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setIsNewCampaignOpen(false)} className="px-3 py-1 text-xs text-slate-400">Cancel</button>
                    <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-lg">Save Draft</button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {campaigns.map(camp => (
                  <div key={camp.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{camp.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {camp.channel} • {camp.audience}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{camp.body}</p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-emerald-400">
                      {camp.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. ROLES AND AUDIT LOG (super_admin only) */}
          {activeSection === 'ROLES_AUDIT' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white">Immutable Admin Audit Trail</h3>
                  <span className="text-xs text-purple-400 font-bold">super_admin privilege</span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-3">Admin</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Target</th>
                      <th className="p-3">Details</th>
                      <th className="p-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-850">
                        <td className="p-3 font-bold text-white">{log.admin_name}</td>
                        <td className="p-3 font-mono text-emerald-400">{log.action}</td>
                        <td className="p-3 font-mono text-slate-300">{log.target_entity}</td>
                        <td className="p-3 text-slate-400">{log.details}</td>
                        <td className="p-3 text-slate-500">{log.created_at.slice(0, 16).replace('T', ' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
