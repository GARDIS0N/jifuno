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
  AdminServiceError
} from '../../services/adminService.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel, User } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { AnalyticsDashboard } from './AnalyticsDashboard.js';
import { Users, FileText, AlertTriangle, Wallet } from 'lucide-react';

interface Props {
  currentUser?: User | null;
}

export type AdminSection =
  | 'OVERVIEW'
  | 'CONTENT'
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

export const AdminDashboard: React.FC<Props> = ({ currentUser }) => {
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

      loadOverview();
      loadQuestions();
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
    setErrorNotice(null);
    setActiveSection(sec);
    if (sec === 'QUESTION_ANALYTICS') loadAnalytics();
    if (sec === 'REPORTS') loadReports();
    if (sec === 'PAYMENTS') loadPayments();
    if (sec === 'GAME_SETTINGS') loadGameSettings();
    if (sec === 'NOTIFICATIONS') loadNotifications();
    if (sec === 'ROLES_AUDIT') loadAuditLogs();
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
    if (isSuperAdmin) return true;
    if (sec === 'ROLES_AUDIT') return false; // super_admin only
    if (roleInfo?.role === 'content_editor') return ['OVERVIEW', 'CONTENT', 'QUESTIONS', 'QUESTION_ANALYTICS', 'REPORTS'].includes(sec);
    if (roleInfo?.role === 'finance') return ['OVERVIEW', 'PAYMENTS'].includes(sec);
    if (roleInfo?.role === 'support') return ['OVERVIEW', 'USERS', 'REPORTS'].includes(sec);
    if (roleInfo?.role === 'analyst') return ['OVERVIEW', 'QUESTION_ANALYTICS', 'ANALYTICS', 'FAILURES', 'COMPLETIONS', 'DAILY_ACTIVE'].includes(sec);
    return true;
  };

  const isUnauthorized = currentUser && currentUser.role !== 'ADMIN';
  if (isUnauthorized) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-800/40 rounded-2xl p-6 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-rose-950/60 border border-rose-800/60 text-rose-400 flex items-center justify-center mx-auto mb-4 text-3xl">
            🔒
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Access Restricted: Admin Role Required</h2>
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
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-slate-900 rounded-2xl animate-pulse" />)}
                </div>
              ) : overview && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Learners</span>
                      <span className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                        <Users size={16} />
                      </span>
                    </div>
                    <div className="text-3xl font-black text-white tabular-nums">{overview.totalLearners.toLocaleString()}</div>
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(100, (overview.activeToday / Math.max(1, overview.totalLearners)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">
                        {overview.activeToday.toLocaleString()} active today ({Math.round((overview.activeToday / Math.max(1, overview.totalLearners)) * 100)}%)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => { setStatusFilter('REVIEW'); handleSelectSection('CONTENT'); }}
                    className="text-left bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-2xl p-4 flex flex-col gap-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Question bank</span>
                      <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                        <FileText size={16} />
                      </span>
                    </div>
                    <div className="text-3xl font-black text-white tabular-nums">{overview.totalQuestions.toLocaleString()}</div>
                    <span className="text-xs text-amber-300">{overview.pendingReviews} awaiting review →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSection('REPORTS')}
                    className="text-left bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-2xl p-4 flex flex-col gap-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Open reports</span>
                      <span className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
                        <AlertTriangle size={16} />
                      </span>
                    </div>
                    <div className="text-3xl font-black text-white tabular-nums">{overview.openReports}</div>
                    <span className="text-xs text-rose-300">Learner-reported issues →</span>
                  </button>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Revenue</span>
                      <span className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-300 flex items-center justify-center">
                        <Wallet size={16} />
                      </span>
                    </div>
                    <div className="text-3xl font-black text-white tabular-nums">
                      <span className="text-base font-bold text-slate-400 mr-1">KES</span>
                      {overview.totalRevenueKes.toLocaleString()}
                    </div>
                    <span className="text-xs text-slate-400">Verified M-Pesa payments</span>
                  </div>
                </div>
              )}

              {/* DAU Chart */}
              {(() => {
                const series = [...dau]
                  .sort((a, b) => String(a.activity_date).localeCompare(String(b.activity_date)))
                  .slice(-7);
                const peak = Math.max(1, ...series.map(d => d.active_learners_count));
                const magnitude = Math.pow(10, Math.floor(Math.log10(peak)));
                const ratio = peak / magnitude;
                const niceMax = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 2.5 ? 2.5 : ratio <= 5 ? 5 : 10) * magnitude;
                const ticks = [1, 0.75, 0.5, 0.25, 0].map(f => Math.round(niceMax * f));
                const today = series[series.length - 1];
                const yesterday = series[series.length - 2];
                const delta = today && yesterday && yesterday.active_learners_count > 0
                  ? Math.round(((today.active_learners_count - yesterday.active_learners_count) / yesterday.active_learners_count) * 100)
                  : null;
                const avg = series.length
                  ? Math.round(series.reduce((s, d) => s + d.active_learners_count, 0) / series.length)
                  : 0;
                const dayLabel = (iso: string) => {
                  const dt = new Date(`${iso}T00:00:00`);
                  return Number.isNaN(dt.getTime())
                    ? iso.slice(5)
                    : dt.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric' });
                };

                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-bold text-white">Daily active learners</h3>
                        <p className="text-xs text-slate-400">Last 7 days</p>
                      </div>
                      {today && (
                        <div className="flex items-center gap-6">
                          <div>
                            <div className="text-[11px] text-slate-400 uppercase tracking-wide">Latest</div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-2xl font-black text-white tabular-nums">{today.active_learners_count}</span>
                              {delta !== null && (
                                <span className={`text-xs font-bold ${delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%
                                </span>
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-400 uppercase tracking-wide">7-day avg</div>
                            <div className="text-2xl font-black text-slate-200 tabular-nums">{avg}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {series.length === 0 ? (
                      <div className="h-48 flex items-center justify-center text-sm text-slate-500">
                        No activity recorded for this period yet.
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        {/* Y axis */}
                        <div className="flex flex-col justify-between h-48 text-[10px] text-slate-500 font-mono text-right w-8 shrink-0">
                          {ticks.map(t => <span key={t}>{t}</span>)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="relative h-48">
                            {/* gridlines */}
                            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                              {ticks.map(t => <div key={t} className="border-t border-slate-800/80" />)}
                            </div>
                            {/* bars */}
                            <div className="relative h-full flex items-end gap-2 sm:gap-4 px-1">
                              {series.map((d, i) => {
                                const isLatest = i === series.length - 1;
                                return (
                                  <div key={d.activity_date} className="flex-1 h-full flex items-end justify-center group">
                                    <div
                                      className={`relative w-full max-w-[56px] rounded-t-md transition-all ${
                                        isLatest
                                          ? 'bg-gradient-to-t from-emerald-600 to-teal-300'
                                          : 'bg-gradient-to-t from-slate-700 to-slate-500 group-hover:from-emerald-700 group-hover:to-emerald-400'
                                      }`}
                                      style={{ height: `${Math.max(2, (d.active_learners_count / niceMax) * 100)}%` }}
                                      title={`${d.active_learners_count} active learners · ${d.success_rate_pct}% success`}
                                    >
                                      <span className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-bold tabular-nums ${isLatest ? 'text-emerald-300' : 'text-slate-400'}`}>
                                        {d.active_learners_count}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          {/* x labels */}
                          <div className="flex gap-2 sm:gap-4 px-1 pt-2">
                            {series.map(d => (
                              <span key={d.activity_date} className="flex-1 text-center text-[11px] text-slate-500">
                                {dayLabel(d.activity_date)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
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
                              disabled={q.contentStatus === 'PUBLISHED'}
                              className="px-2 py-1 bg-emerald-900/60 hover:bg-emerald-700 text-emerald-200 text-[10px] font-bold rounded cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-emerald-900/60"
                            >
                              Publish
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetQuestionStatus(q.id, 'ARCHIVED')}
                              disabled={q.contentStatus === 'ARCHIVED'}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-slate-800"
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
