import React, { useState, useEffect } from 'react';
import {
  adminService,
  AdminRoleInfo,
  AdminRoleAssignment,
  AdminOverviewStats,
  DailyActiveItem,
  HardestQuestionItem,
  LessonCompletionItem,
  ProblemReportItem,
  AdminUserItem,
  MpesaPaymentItem,
  AdminSubscriptionItem,
  GameSettingsConfig,
  NotificationCampaignDraft,
  AdminEmailLogItem,
  AuditLogEntry,
  AdminServiceError,
  AdminAICandidateItem,
  AdminContentGapReport
} from '../../services/adminService.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel, User } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { AdminDashboardSkeleton } from '../common/Skeletons.js';
import { AnalyticsDashboard } from './AnalyticsDashboard.js';
import { CurriculumGovernancePanel } from './CurriculumGovernancePanel.js';
import { ContentReviewPanel } from './ContentReviewPanel.js';
import { CurriculumFactoryDashboard } from './CurriculumFactoryDashboard.js';
import { getActiveGrades } from '../../config/gradesConfig.js';
import { CoinIcon } from '../common/CoinIcon.js';

interface Props {
  currentUser?: User | null;
  onSignOut?: () => void;
}

export type AdminSection =
  | 'OVERVIEW'
  | 'CURRICULUM_FACTORY'
  | 'CONTENT_REVIEW'
  | 'CONTENT'
  | 'CURRICULUM_GOVERNANCE'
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

function downloadCsvFile(filename: string, headers: string[], rows: (string | number | undefined | null)[][]) {
  const escapeCsv = (val: string | number | undefined | null) => {
    const str = val === undefined || val === null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map(r => r.map(escapeCsv).join(','))
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadJsonFile(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AdminDashboard: React.FC<Props> = ({ currentUser, onSignOut }) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('OVERVIEW');
  const [roleInfo, setRoleInfo] = useState<AdminRoleInfo | null>(null);
  const [initializingRole, setInitializingRole] = useState<boolean>(true);
  const [systemHealth, setSystemHealth] = useState<{ status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; latencyMs: number }>({ status: 'HEALTHY', latencyMs: 35 });
  const [errorNotice, setErrorNotice] = useState<AdminServiceError | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // 1. Overview
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [dau, setDau] = useState<DailyActiveItem[]>([]);
  const [dauDays, setDauDays] = useState<number>(14);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // 2. Content (Questions Table)
  const [questions, setQuestions] = useState<Question[]>([]);
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuestion, setSearchQuestion] = useState('');
  const [debouncedSearchQuestion, setDebouncedSearchQuestion] = useState('');
  const [questionPage, setQuestionPage] = useState(1);
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ContentStatus>('PUBLISHED');
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Debounce search question input for smooth typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuestion(searchQuestion);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuestion]);

  // Question Form Modal
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [isEditingExistingQuestion, setIsEditingExistingQuestion] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<{
    id: string;
    prompt: string;
    subStrandId: string;
    type: QuestionType;
    difficulty: DifficultyLevel;
    contentStatus: ContentStatus;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOptionId: string;
    explanation: string;
    socraticHint: string;
  }>({
    id: '',
    prompt: '',
    subStrandId: 'substrand-numbers',
    type: 'MULTIPLE_CHOICE',
    difficulty: 'EASY',
    contentStatus: 'PUBLISHED',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctOptionId: 'opt-a',
    explanation: '',
    socraticHint: ''
  });

  // 3. Question Analytics
  const [hardestQuestions, setHardestQuestions] = useState<HardestQuestionItem[]>([]);
  const [lessonCompletions, setLessonCompletions] = useState<LessonCompletionItem[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // 4. Reports Queue
  const [reports, setReports] = useState<ProblemReportItem[]>([]);
  const [reportFilter, setReportFilter] = useState<'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('OPEN');
  const [loadingReports, setLoadingReports] = useState(false);

  // 5. Users Directory & Search
  const [allUsers, setAllUsers] = useState<AdminUserItem[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [userGradeFilter, setUserGradeFilter] = useState<string>('ALL');
  const [searchResults, setSearchResults] = useState<AdminUserItem[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState<AdminUserItem | null>(null);

  // 6. Payments & Subscriptions
  const [payments, setPayments] = useState<MpesaPaymentItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscriptionItem[]>([]);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('ALL');
  const [paymentSearch, setPaymentSearch] = useState<string>('');
  const [loadingPayments, setLoadingPayments] = useState(false);

  // 7. Game Settings
  const [gameSettings, setGameSettings] = useState<GameSettingsConfig | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState(false);

  // 8. Notifications & Email Logs
  const [campaigns, setCampaigns] = useState<NotificationCampaignDraft[]>([]);
  const [emailLogs, setEmailLogs] = useState<AdminEmailLogItem[]>([]);
  const [newCampaignTitle, setNewCampaignTitle] = useState('');
  const [newCampaignBody, setNewCampaignBody] = useState('');
  const [newCampaignChannel, setNewCampaignChannel] = useState<'PUSH' | 'SMS' | 'BOTH'>('PUSH');
  const [newCampaignAudience, setNewCampaignAudience] = useState<'ALL_PARENTS' | 'ACTIVE_LEARNERS' | 'INACTIVE_7_DAYS' | 'GRADE_4_PARENTS'>('ALL_PARENTS');
  const [isNewCampaignOpen, setIsNewCampaignOpen] = useState(false);

  // 9. Audit Logs & Admin Roles
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [adminRoleList, setAdminRoleList] = useState<AdminRoleAssignment[]>([]);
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

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => {
      setActionToast(prev => (prev === msg ? null : prev));
    }, 3500);
  };

  const loadAiCandidates = async (overrideStatus?: string, overrideGrade?: string) => {
    setLoadingAiCandidates(true);
    const st = overrideStatus ?? aiStatusFilter;
    const gr = overrideGrade ?? aiGradeFilter;
    const res = await adminService.getAICandidates({
      status: st,
      grade: gr !== 'ALL' ? Number(gr) : undefined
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
      showToast(action === 'APPROVE' ? 'Candidate approved for publication.' : 'Candidate rejected.');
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
      loadQuestions();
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
    setInitializingRole(true);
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
    } finally {
      setInitializingRole(false);
    }
  };

  const loadOverview = async (days: number = dauDays) => {
    setLoadingOverview(true);
    const [ovRes, dauRes, healthRes] = await Promise.all([
      adminService.getOverview(),
      adminService.getDailyActiveLearners(days),
      adminService.getSystemHealth()
    ]);
    if (ovRes.error) setErrorNotice(ovRes.error);
    setOverview(ovRes.stats);
    setDau(dauRes.dau);
    setSystemHealth(healthRes);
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

  const loadUsers = async () => {
    setSearchingUsers(true);
    const res = await adminService.listUsers();
    setSearchingUsers(false);
    if (res.error) setErrorNotice(res.error);
    setAllUsers(res.users);
    setSearchResults(res.users);
  };

  const loadPayments = async () => {
    setLoadingPayments(true);
    const [payRes, subRes] = await Promise.all([
      adminService.getMpesaPayments(),
      adminService.getSubscriptions()
    ]);
    if (payRes.error) setErrorNotice(payRes.error);
    setPayments(payRes.payments);
    setSubscriptions(subRes.subscriptions);
    setLoadingPayments(false);
  };

  const loadGameSettings = async () => {
    const res = await adminService.getGameSettings();
    if (res.error) setErrorNotice(res.error);
    setGameSettings(res.settings);
  };

  const loadNotifications = async () => {
    const [campRes, emailRes] = await Promise.all([
      adminService.getNotificationCampaigns(),
      adminService.getEmailLogs()
    ]);
    if (campRes.error) setErrorNotice(campRes.error);
    setCampaigns(campRes.campaigns);
    setEmailLogs(emailRes.logs);
  };

  const loadAuditLogs = async () => {
    setLoadingAudit(true);
    const [auditRes, rolesRes] = await Promise.all([
      adminService.getAuditLogs(),
      adminService.listAdminRoles()
    ]);
    if (auditRes.error) setErrorNotice(auditRes.error);
    setAuditLogs(auditRes.logs);
    setAdminRoleList(rolesRes.roles);
    setLoadingAudit(false);
  };

  // Section switcher with lazy data loading
  const handleSelectSection = (sec: AdminSection) => {
    sound.playClick();
    setActiveSection(sec);
    if (sec === 'OVERVIEW') loadOverview();
    if (sec === 'CONTENT' || sec === 'QUESTIONS') loadQuestions();
    if (sec === 'QUESTION_ANALYTICS' || sec === 'FAILURES' || sec === 'COMPLETIONS' || sec === 'DAILY_ACTIVE') loadAnalytics();
    if (sec === 'REPORTS') loadReports();
    if (sec === 'USERS') loadUsers();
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
      showToast(`Question ${qId} status updated to ${st}.`);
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
      const count = selectedQuestions.length;
      setQuestions(prev => prev.map(q => selectedQuestions.includes(q.id) ? { ...q, contentStatus: bulkStatus } : q));
      setSelectedQuestions([]);
      showToast(`Updated ${count} question(s) to ${bulkStatus}.`);
    }
  };

  const openCreateQuestionModal = () => {
    sound.playClick();
    setIsEditingExistingQuestion(false);
    setEditingQuestion({
      id: `q-custom-${Date.now()}`,
      prompt: '',
      subStrandId: 'substrand-numbers',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'EASY',
      contentStatus: 'PUBLISHED',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctOptionId: 'opt-a',
      explanation: '',
      socraticHint: ''
    });
    setIsQuestionModalOpen(true);
  };

  const openEditQuestionModal = (q: Question) => {
    sound.playClick();
    setIsEditingExistingQuestion(true);
    const opts = q.options || [];
    setEditingQuestion({
      id: q.id,
      prompt: q.prompt || '',
      subStrandId: q.subStrandId || 'substrand-numbers',
      type: q.type || 'MULTIPLE_CHOICE',
      difficulty: q.difficulty || 'EASY',
      contentStatus: q.contentStatus || 'PUBLISHED',
      optionA: opts[0]?.text || '',
      optionB: opts[1]?.text || '',
      optionC: opts[2]?.text || '',
      optionD: opts[3]?.text || '',
      correctOptionId: q.correctOptionId || opts[0]?.id || 'opt-a',
      explanation: q.explanation || '',
      socraticHint: q.socraticHint || ''
    });
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion.prompt.trim()) return;
    setSavingQuestion(true);
    sound.playClick();

    const options = [
      { id: 'opt-a', text: editingQuestion.optionA.trim() || 'Option A' },
      { id: 'opt-b', text: editingQuestion.optionB.trim() || 'Option B' },
      { id: 'opt-c', text: editingQuestion.optionC.trim() || 'Option C' },
      { id: 'opt-d', text: editingQuestion.optionD.trim() || 'Option D' }
    ];

    const payload: Partial<Question> = {
      id: editingQuestion.id,
      prompt: editingQuestion.prompt.trim(),
      subStrandId: editingQuestion.subStrandId.trim() || 'substrand-numbers',
      type: editingQuestion.type,
      difficulty: editingQuestion.difficulty,
      contentStatus: editingQuestion.contentStatus,
      options,
      correctOptionId: editingQuestion.correctOptionId,
      explanation: editingQuestion.explanation.trim() || 'Correct! Well done.',
      socraticHint: editingQuestion.socraticHint.trim() || 'Read the question carefully and check each choice.'
    };

    const res = await adminService.saveQuestion(payload, isEditingExistingQuestion);
    setSavingQuestion(false);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      const saved = res.question || (payload as Question);
      if (isEditingExistingQuestion) {
        setQuestions(prev => prev.map(q => q.id === saved.id ? { ...q, ...saved } : q));
        showToast(`Question "${saved.id}" updated.`);
      } else {
        setQuestions(prev => [saved, ...prev]);
        showToast(`New question "${saved.id}" created.`);
      }
      setIsQuestionModalOpen(false);
    }
  };

  const handleSearchUsers = async (q: string) => {
    setUserQuery(q);
    const trimmed = q.trim();
    if (trimmed.length >= 3) {
      setSearchingUsers(true);
      const res = await adminService.searchUsers(trimmed);
      setSearchingUsers(false);
      if (res.error) setErrorNotice(res.error);
      // Merge with full profile details from allUsers when available
      const allMap = new Map<string, AdminUserItem>(allUsers.map(u => [u.id, u]));
      const merged = res.users.map(u => {
        const existing = allMap.get(u.id);
        return existing ? { ...existing, ...u, email: u.email !== '—' ? u.email : existing.email } : u;
      });
      // Also include local matches from allUsers not returned by RPC
      const mergedIds = new Set(merged.map(u => u.id));
      const localMatches = allUsers.filter(u =>
        !mergedIds.has(u.id) && (
          u.name.toLowerCase().includes(trimmed.toLowerCase()) ||
          u.email.toLowerCase().includes(trimmed.toLowerCase()) ||
          u.role.toLowerCase().includes(trimmed.toLowerCase())
        )
      );
      setSearchResults([...merged, ...localMatches]);
    } else if (trimmed.length > 0) {
      const lower = trimmed.toLowerCase();
      setSearchResults(
        allUsers.filter(u =>
          u.name.toLowerCase().includes(lower) ||
          u.email.toLowerCase().includes(lower) ||
          u.role.toLowerCase().includes(lower)
        )
      );
    } else {
      setSearchResults(allUsers);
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
      showToast('Game XP & Hearts configuration saved to database.');
      setTimeout(() => setSettingsSavedMsg(false), 3000);
    }
  };

  const handleResetGameSettingsDefaults = () => {
    sound.playClick();
    setGameSettings(adminService.defaultGameSettings());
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
      showToast('Notification campaign draft saved.');
      loadNotifications();
    }
  };

  const handleCampaignStatusChange = async (campaignId: string, status: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED') => {
    sound.playClick();
    const res = await adminService.updateNotificationCampaignStatus(campaignId, status);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status } : c));
      showToast(`Campaign status updated to ${status}.`);
    }
  };

  const handleResolveReport = async (reportId: string, action: 'RESOLVED' | 'DISMISSED') => {
    sound.playClick();
    const res = await adminService.updateReportStatus(reportId, action);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      showToast(`Report marked as ${action}.`);
      loadReports();
    }
  };

  // Role permissions filtering
  const isSuperAdmin = roleInfo?.role === 'super_admin';
  const canAccessSection = (sec: AdminSection): boolean => {
    if (!roleInfo || roleInfo.role === null) return false;
    if (isSuperAdmin) return true;
    if (sec === 'ROLES_AUDIT') return false; // super_admin only
    if (roleInfo.role === 'content_admin' || roleInfo.role === 'content_editor') return ['OVERVIEW', 'CURRICULUM_FACTORY', 'CONTENT_REVIEW', 'CONTENT', 'CURRICULUM_GOVERNANCE', 'AI_GENERATION', 'QUESTIONS', 'QUESTION_ANALYTICS', 'REPORTS'].includes(sec);
    if (roleInfo.role === 'read_only_admin') return ['OVERVIEW', 'CURRICULUM_FACTORY', 'CONTENT_REVIEW', 'QUESTION_ANALYTICS', 'ANALYTICS', 'FAILURES', 'COMPLETIONS', 'DAILY_ACTIVE'].includes(sec);
    if (roleInfo.role === 'finance') return ['OVERVIEW', 'PAYMENTS'].includes(sec);
    if (roleInfo.role === 'support') return ['OVERVIEW', 'USERS', 'REPORTS'].includes(sec);
    if (roleInfo.role === 'analyst') return ['OVERVIEW', 'QUESTION_ANALYTICS', 'ANALYTICS', 'FAILURES', 'COMPLETIONS', 'DAILY_ACTIVE'].includes(sec);
    return true;
  };

  if (initializingRole) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 space-y-3" data-testid="admin-dashboard-loading">
        <AdminDashboardSkeleton />
      </div>
    );
  }

  const isUnauthorized = currentUser && currentUser.role !== 'ADMIN' || !roleInfo || roleInfo.role === null;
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

  // Filtered questions & pagination
  const filteredQuestions = questions
    .filter(q => statusFilter === 'ALL' || q.contentStatus === statusFilter)
    .filter(q => typeFilter === 'ALL' || q.type === typeFilter)
    .filter(q => gradeFilter === 'ALL' || (q as any).gradeId === gradeFilter || q.id.toLowerCase().includes(gradeFilter.toLowerCase()) || q.subStrandId.toLowerCase().includes(gradeFilter.replace('grade-', 'g')))
    .filter(q => !debouncedSearchQuestion || q.prompt.toLowerCase().includes(debouncedSearchQuestion.toLowerCase()) || q.id.toLowerCase().includes(debouncedSearchQuestion.toLowerCase()));

  const QUESTIONS_PER_PAGE = 30;
  const totalQuestionPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const safeQuestionPage = Math.min(questionPage, totalQuestionPages);
  const paginatedQuestions = filteredQuestions.slice((safeQuestionPage - 1) * QUESTIONS_PER_PAGE, safeQuestionPage * QUESTIONS_PER_PAGE);

  // Filtered users
  const displayedUsers = searchResults
    .filter(u => {
      if (userRoleFilter === 'ALL') return true;
      if (userRoleFilter === 'learner') return u.role === 'learner' || u.role === 'student';
      return u.role.toLowerCase() === userRoleFilter.toLowerCase();
    })
    .filter(u => {
      if (userGradeFilter === 'ALL') return true;
      return u.grade_id === userGradeFilter;
    });

  // Filtered payments
  const displayedPayments = payments
    .filter(p => paymentStatusFilter === 'ALL' || p.status === paymentStatusFilter)
    .filter(p => {
      if (!paymentSearch.trim()) return true;
      const q = paymentSearch.toLowerCase();
      return (
        (p.mpesa_receipt_number || '').toLowerCase().includes(q) ||
        (p.checkout_request_id || '').toLowerCase().includes(q) ||
        (p.phone_number || '').toLowerCase().includes(q) ||
        (p.plan_id || '').toLowerCase().includes(q)
      );
    });

  return (
    <div className="w-full min-h-screen bg-app-bg text-app-text flex flex-col font-sans">
      {/* Top Dense Admin Header */}
      <header className="sticky top-0 z-30 bg-app-card border-b border-app-line px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-app-primary border border-app-line flex items-center justify-center text-lg shadow text-white">
            🦅
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-app-text tracking-tight">Jifuno Admin Control</span>
              <span className="text-[10px] bg-app-surface text-app-text font-mono px-2 py-0.5 rounded border border-app-line">
                v1.2.0-cbe
              </span>
            </div>
            <span className="text-[11px] text-app-text-muted">
              Kenyan CBC Curriculum &amp; Operations Panel
            </span>
          </div>
        </div>

        {/* System Health Badge (get_system_health) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-app-surface border border-app-line px-3 py-1 rounded-xl text-xs">
            <span className={`w-2.5 h-2.5 rounded-full ${
              systemHealth.status === 'HEALTHY' ? 'bg-emerald-400 animate-pulse' : systemHealth.status === 'DEGRADED' ? 'bg-amber-400' : 'bg-rose-500'
            }`} />
            <span className="font-bold text-[11px] text-app-text">
              System: {systemHealth.status} ({systemHealth.latencyMs}ms)
            </span>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-app-primary/10 border border-app-line text-app-primary">
            {roleInfo?.role || 'Admin'}
          </span>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-app-surface hover:bg-error-soft text-app-text hover:text-error-soft-text border border-app-line hover:border-error-soft transition-all cursor-pointer flex items-center gap-1.5"
              title="Sign out of Admin Control"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* Action Toast Notification */}
      {actionToast && (
        <div className="mx-4 md:mx-6 mt-3 p-3 rounded-xl text-xs font-bold bg-success-soft border border-app-line text-success-soft-text flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <span>✓</span>
            <span>{actionToast}</span>
          </div>
          <button type="button" onClick={() => setActionToast(null)} className="text-success-soft-text hover:opacity-80 cursor-pointer">✕</button>
        </div>
      )}

      {/* 42501 / Service Error Banner */}
      {errorNotice && (
        <div className={`mx-4 md:mx-6 mt-3 p-3 rounded-xl text-xs font-semibold flex items-center justify-between bg-error-soft border border-app-line text-error-soft-text`}>
          <div className="flex items-center gap-2">
            <span>🛡️</span>
            <span>{errorNotice.message}</span>
          </div>
          <button type="button" onClick={() => setErrorNotice(null)} className="text-error-soft-text hover:opacity-80 cursor-pointer">✕</button>
        </div>
      )}

      {/* Main Admin Workspace (Sidebar + Dense Content) */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Responsive Left / Top Nav */}
        <nav className="w-full md:w-56 bg-app-surface/60 border-b md:border-b-0 md:border-r border-app-line p-2 flex md:flex-col gap-1 overflow-x-auto">
          {[
            { id: 'OVERVIEW' as const, label: 'Overview & DAU', icon: '📊' },
            { id: 'CURRICULUM_FACTORY' as const, label: 'Curriculum Factory 1–9', icon: '🏭' },
            { id: 'CONTENT_REVIEW' as const, label: 'Content Review & Approval', icon: '✅' },
            { id: 'CONTENT' as const, label: 'Content Bank', icon: '📝' },
            { id: 'CURRICULUM_GOVERNANCE' as const, label: 'Curriculum 1–9', icon: '📚' },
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
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-app-primary text-white shadow-sm'
                  : 'text-app-text-muted hover:bg-app-surface hover:text-app-text'
              }`}
            >
              <span>{tab.icon}</span>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Content Panel */}
        <main className="flex-1 p-4 md:p-6 overflow-x-auto space-y-6">
          {/* 1. OVERVIEW SECTION (admin_get_overview + get_admin_daily_active_learners) */}
          {activeSection === 'OVERVIEW' && (
            <div className="space-y-6">
              {/* Overview Header & Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-white">Live Platform Operations Overview</h2>
                  <p className="text-xs text-slate-400">Real-time metrics queried directly from Supabase Postgres (`admin_get_overview`)</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadOverview(dauDays)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('CONTENT')}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    📝 Manage Questions
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('USERS')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    👥 Users Directory
                  </button>
                </div>
              </div>

              {/* Cards from admin_get_overview */}
              {loadingOverview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-slate-900 rounded-2xl animate-pulse" />)}
                </div>
              ) : overview && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Learners &amp; Parents</span>
                    <div className="text-2xl font-black text-emerald-400 my-1">
                      {overview.totalLearners} <span className="text-xs font-semibold text-slate-400">learners</span>
                    </div>
                    <span className="text-[11px] text-slate-400 block">
                      Parents: {overview.totalParents ?? 0} • Active Today (DAU): {overview.activeToday}
                    </span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Question Bank</span>
                    <div className="text-2xl font-black text-amber-400 my-1">{overview.totalQuestions.toLocaleString()}</div>
                    <span className="text-[11px] text-slate-400 block">
                      In Review: {overview.pendingReviews} • Curriculum Aligned
                    </span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Open Issue Reports</span>
                    <div className="text-2xl font-black text-rose-400 my-1">{overview.openReports}</div>
                    <span className="text-[11px] text-slate-400 block">
                      WAU: {overview.wau ?? 0} • MAU: {overview.mau ?? 0}
                    </span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">30d Revenue &amp; Subscriptions</span>
                    <div className="text-2xl font-black text-emerald-300 my-1">KES {overview.totalRevenueKes.toLocaleString()}</div>
                    <span className="text-[11px] text-slate-400 block">
                      Active Subs: {overview.activeSubscriptions ?? 0} • Trialing: {overview.trialingSubscriptions ?? 0}
                    </span>
                  </div>
                </div>
              )}

              {/* DAU Chart (get_admin_daily_active_learners) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-white">Daily Active Learners (DAU)</h3>
                    <span className="text-xs text-emerald-400 font-bold">from get_admin_daily_active_learners</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={dauDays}
                      onChange={e => {
                        const d = Number(e.target.value);
                        setDauDays(d);
                        loadOverview(d);
                      }}
                      className="p-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                      aria-label="Select DAU time window"
                    >
                      <option value={7}>Last 7 Days</option>
                      <option value={14}>Last 14 Days</option>
                      <option value={30}>Last 30 Days</option>
                    </select>
                  </div>
                </div>

                {dau.length === 0 ? (
                  <div className="h-36 flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-xl text-xs text-slate-400 p-4">
                    <span>No learner question attempts recorded in the past {dauDays} days yet.</span>
                    <span className="text-[11px] text-slate-500 mt-1">Activity bars will populate automatically as learners complete missions.</span>
                  </div>
                ) : (
                  <div className="h-44 flex items-end justify-between gap-2 pt-6 px-2 border-b border-slate-800">
                    {dau.map(d => {
                      const maxVal = Math.max(10, ...dau.map(x => x.active_learners_count));
                      const heightPct = Math.min(100, Math.max(15, (d.active_learners_count / maxVal) * 100));
                      return (
                        <div key={d.activity_date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                          <span className="text-[10px] font-bold text-slate-300">
                            {d.active_learners_count}
                          </span>
                          <div
                            className="w-full bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-lg transition-all"
                            style={{ height: `${heightPct}%` }}
                            title={`${d.activity_date}: ${d.active_learners_count} learners, ${d.total_attempts} attempts (${d.success_rate_pct}% accuracy)`}
                          />
                          <span className="text-[10px] font-mono text-slate-500">{String(d.activity_date).slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. CONTENT SECTION (Questions Table with filters, search, bulk status, create/edit modal) */}
          {(activeSection === 'CONTENT' || activeSection === 'QUESTIONS') && (
            <div className="space-y-4">
              {/* Filter controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Search prompt or question ID..."
                    value={searchQuestion}
                    onChange={e => {
                      setSearchQuestion(e.target.value);
                      setQuestionPage(1);
                    }}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs w-56 text-white"
                  />

                  <select
                    value={statusFilter}
                    onChange={e => {
                      setStatusFilter(e.target.value);
                      setQuestionPage(1);
                    }}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter questions by status"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>

                  <select
                    value={gradeFilter}
                    onChange={e => {
                      setGradeFilter(e.target.value);
                      setQuestionPage(1);
                    }}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter questions by grade"
                  >
                    <option value="ALL">All Grades</option>
                    {getActiveGrades().map(g => (
                      <option key={g.id} value={g.id}>{g.label}</option>
                    ))}
                  </select>

                  <select
                    value={typeFilter}
                    onChange={e => {
                      setTypeFilter(e.target.value);
                      setQuestionPage(1);
                    }}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter questions by type"
                  >
                    <option value="ALL">All Question Types</option>
                    <option value="MULTIPLE_CHOICE">MULTIPLE_CHOICE</option>
                    <option value="TRUE_FALSE">TRUE_FALSE</option>
                    <option value="FILL_BLANK">FILL_BLANK</option>
                    <option value="MATCHING">MATCHING</option>
                    <option value="ORDERING">ORDERING</option>
                    <option value="NUMERIC">NUMERIC</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateQuestionModal}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    + New Question
                  </button>
                  <button
                    type="button"
                    onClick={loadQuestions}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>
                </div>

                {/* Bulk Status Change */}
                {selectedQuestions.length > 0 && (
                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-emerald-700/60">
                    <span className="text-xs text-emerald-300 font-bold px-2">{selectedQuestions.length} selected</span>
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

              {/* Pagination & Count Bar */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 px-1">
                <span>
                  Showing <strong className="text-white">{paginatedQuestions.length}</strong> of <strong className="text-white">{filteredQuestions.length.toLocaleString()}</strong> matching questions (Page {safeQuestionPage} of {totalQuestionPages})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeQuestionPage <= 1}
                    onClick={() => setQuestionPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    disabled={safeQuestionPage >= totalQuestionPages}
                    onClick={() => setQuestionPage(p => Math.min(totalQuestionPages, p + 1))}
                    className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
                  >
                    Next →
                  </button>
                </div>
              </div>

              {/* Dense Questions Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={paginatedQuestions.length > 0 && paginatedQuestions.every(q => selectedQuestions.includes(q.id))}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedQuestions(prev => Array.from(new Set([...prev, ...paginatedQuestions.map(q => q.id)])));
                            } else {
                              const pageIds = new Set(paginatedQuestions.map(q => q.id));
                              setSelectedQuestions(prev => prev.filter(id => !pageIds.has(id)));
                            }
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
                    {loadingQuestions ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">Loading curriculum question bank...</td>
                      </tr>
                    ) : paginatedQuestions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">No questions match your current filter criteria.</td>
                      </tr>
                    ) : (
                      paginatedQuestions.map(q => (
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
                          <td className="p-3 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(q)}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold rounded border border-slate-700 cursor-pointer"
                            >
                              Edit
                            </button>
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
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Create / Edit Question Modal */}
              {isQuestionModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
                  <form
                    onSubmit={handleSaveQuestionModal}
                    className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-xl w-full space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h3 className="text-sm font-black text-white">
                        {isEditingExistingQuestion ? `Edit Question (${editingQuestion.id})` : 'Create New CBC Question'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setIsQuestionModalOpen(false)}
                        className="text-slate-400 hover:text-white text-sm cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-300 block mb-1">Question Prompt</label>
                        <textarea
                          required
                          rows={2}
                          value={editingQuestion.prompt}
                          onChange={e => setEditingQuestion({ ...editingQuestion, prompt: e.target.value })}
                          placeholder="Enter the curriculum question prompt..."
                          className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="font-bold text-slate-300 block mb-1">Sub-Strand ID</label>
                          <input
                            type="text"
                            value={editingQuestion.subStrandId}
                            onChange={e => setEditingQuestion({ ...editingQuestion, subStrandId: e.target.value })}
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-300 block mb-1">Difficulty</label>
                          <select
                            value={editingQuestion.difficulty}
                            onChange={e => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as DifficultyLevel })}
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          >
                            <option value="BEGINNER">BEGINNER</option>
                            <option value="EASY">EASY</option>
                            <option value="MEDIUM">MEDIUM</option>
                            <option value="HARD">HARD</option>
                          </select>
                        </div>
                        <div>
                          <label className="font-bold text-slate-300 block mb-1">Status</label>
                          <select
                            value={editingQuestion.contentStatus}
                            onChange={e => setEditingQuestion({ ...editingQuestion, contentStatus: e.target.value as ContentStatus })}
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          >
                            <option value="PUBLISHED">PUBLISHED</option>
                            <option value="REVIEW">REVIEW</option>
                            <option value="DRAFT">DRAFT</option>
                            <option value="ARCHIVED">ARCHIVED</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="font-bold text-slate-400 block mb-1">Option A (opt-a)</label>
                          <input
                            type="text"
                            value={editingQuestion.optionA}
                            onChange={e => setEditingQuestion({ ...editingQuestion, optionA: e.target.value })}
                            placeholder="First option..."
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-400 block mb-1">Option B (opt-b)</label>
                          <input
                            type="text"
                            value={editingQuestion.optionB}
                            onChange={e => setEditingQuestion({ ...editingQuestion, optionB: e.target.value })}
                            placeholder="Second option..."
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-400 block mb-1">Option C (opt-c)</label>
                          <input
                            type="text"
                            value={editingQuestion.optionC}
                            onChange={e => setEditingQuestion({ ...editingQuestion, optionC: e.target.value })}
                            placeholder="Third option..."
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-400 block mb-1">Option D (opt-d)</label>
                          <input
                            type="text"
                            value={editingQuestion.optionD}
                            onChange={e => setEditingQuestion({ ...editingQuestion, optionD: e.target.value })}
                            placeholder="Fourth option..."
                            className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-300 block mb-1">Correct Option</label>
                        <select
                          value={editingQuestion.correctOptionId}
                          onChange={e => setEditingQuestion({ ...editingQuestion, correctOptionId: e.target.value })}
                          className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                        >
                          <option value="opt-a">Option A (opt-a)</option>
                          <option value="opt-b">Option B (opt-b)</option>
                          <option value="opt-c">Option C (opt-c)</option>
                          <option value="opt-d">Option D (opt-d)</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-bold text-slate-300 block mb-1">Pedagogical Explanation</label>
                        <input
                          type="text"
                          value={editingQuestion.explanation}
                          onChange={e => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                          placeholder="Explain why the answer is correct..."
                          className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-300 block mb-1">Socratic Hint</label>
                        <input
                          type="text"
                          value={editingQuestion.socraticHint}
                          onChange={e => setEditingQuestion({ ...editingQuestion, socraticHint: e.target.value })}
                          placeholder="Guiding clue for learners..."
                          className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setIsQuestionModalOpen(false)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingQuestion}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        {savingQuestion ? 'Saving...' : isEditingExistingQuestion ? 'Save Question Changes' : 'Create Question'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* GRADES 1-9 CURRICULUM FACTORY DASHBOARD */}
          {activeSection === 'CURRICULUM_FACTORY' && (
            <CurriculumFactoryDashboard
              adminRole={roleInfo?.role}
              onToast={showToast}
              onOpenContentReview={() => handleSelectSection('CONTENT_REVIEW')}
            />
          )}

          {/* ADMIN-LED CONTENT REVIEW & APPROVAL MODULE */}
          {activeSection === 'CONTENT_REVIEW' && (
            <ContentReviewPanel onToast={showToast} />
          )}

          {/* CURRICULUM 1-9 GOVERNANCE & KICD REVIEW QUEUE */}
          {activeSection === 'CURRICULUM_GOVERNANCE' && (
            <CurriculumGovernancePanel
              reviewerId={currentUser?.id || 'admin-user'}
              reviewerRole={roleInfo?.role || 'content_editor'}
            />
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
                      <h3 className="text-base font-black text-white">AI Question Generation &amp; Review Queue</h3>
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-amber-400 uppercase tracking-wide">Content Gap Detector</span>
                        <span className="text-[11px] text-slate-400">({contentGapReport.totalSubStrandsEvaluated} sub-strands audited)</span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400">
                        {contentGapReport.targetTopicsCount} priority strands targeted (capped at 20 questions)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {(contentGapReport.targets || []).map(t => (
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
                        loadAiCandidates(val, aiGradeFilter);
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
                      onChange={e => {
                        const val = e.target.value;
                        setAiGradeFilter(val);
                        loadAiCandidates(aiStatusFilter, val);
                      }}
                      className="p-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    >
                      <option value="ALL">All Grades</option>
                      {getActiveGrades().map(g => (
                        <option key={g.id} value={String(g.gradeNumber)}>{g.label}</option>
                      ))}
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
                          {(Array.isArray(cand.options) ? cand.options : []).map((opt, idx) => {
                            const isCorrect = typeof opt === 'string' && opt.trim() === String(cand.correct_answer || '').trim();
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
              {/* Toolbar with Refresh & Export */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white">Question Difficulty &amp; Lesson Completion Analytics</h3>
                  <p className="text-xs text-slate-400">Identify high-friction curriculum items and track quest completion rates</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadAnalytics}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `jifuno-question-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Question ID', 'Prompt', 'Sub-Strand', 'Difficulty', 'Attempts', 'Failures', 'Failure Rate %', 'Avg Time (ms)'],
                        hardestQuestions.map(h => [
                          h.question_id,
                          h.prompt,
                          h.sub_strand_id,
                          h.difficulty,
                          h.total_attempts,
                          h.failed_attempts,
                          h.failure_rate_pct,
                          h.avg_time_ms
                        ])
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ⬇ Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadJsonFile(`jifuno-question-analytics-${new Date().toISOString().slice(0, 10)}.json`, {
                        hardestQuestions,
                        lessonCompletions
                      })
                    }
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    ⬇ Export JSON
                  </button>
                </div>
              </div>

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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-black text-white">Learner Problem Reports</h3>
                <div className="flex flex-wrap items-center gap-1.5">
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
                  <button
                    type="button"
                    onClick={() => loadReports(reportFilter)}
                    className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `jifuno-problem-reports-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Report ID', 'Question ID', 'Prompt', 'Learner ID', 'Note', 'Status', 'Created At'],
                        reports.map(r => [r.report_id, r.question_id, r.prompt, r.learner_id, r.note, r.status, r.created_at])
                      )
                    }
                    className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                  >
                    ⬇ Export CSV
                  </button>
                </div>
              </div>

              {loadingReports ? (
                <div className="p-8 text-center text-slate-400 text-xs bg-slate-900 rounded-2xl border border-slate-800">
                  Loading problem reports...
                </div>
              ) : reports.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs bg-slate-900 rounded-2xl border border-dashed border-slate-800">
                  No learner problem reports with status "{reportFilter}".
                </div>
              ) : (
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
                            Resolve &amp; Mark Fixed
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EXECUTIVE ANALYTICS SECTION (AnalyticsDashboard) */}
          {(activeSection === 'ANALYTICS' || activeTab === 'ANALYTICS') && (
            <div className="space-y-4">
              <AnalyticsDashboard />
            </div>
          )}

          {/* 5. USERS DIRECTORY & MANAGEMENT SECTION (Learners & Parents/Guardians) */}
          {activeSection === 'USERS' && (
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-white">Learners &amp; Parents/Guardians Directory</h3>
                    <p className="text-xs text-slate-400">
                      Search, filter by role or grade, and inspect learner progress or parent-linked children
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={loadUsers}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                    >
                      🔄 Refresh Directory
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvFile(
                          `jifuno-users-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['User ID', 'Name', 'Email', 'Role', 'Grade', 'XP', 'Coins', 'Streak Days', 'Joined'],
                          displayedUsers.map(u => [
                            u.id,
                            u.name,
                            u.email,
                            u.role,
                            u.grade_id || '',
                            u.xp ?? 0,
                            u.coins ?? 0,
                            u.streak_days ?? 0,
                            u.created_at
                          ])
                        )
                      }
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      ⬇ Export CSV
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Type student name, parent email, or role..."
                    value={userQuery}
                    onChange={e => handleSearchUsers(e.target.value)}
                    className="flex-1 min-w-[220px] p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />

                  <select
                    value={userRoleFilter}
                    onChange={e => setUserRoleFilter(e.target.value)}
                    className="p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter users by role"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="learner">Learners</option>
                    <option value="parent">Parents / Guardians</option>
                    <option value="teacher">Teachers</option>
                    <option value="admin">Admins</option>
                  </select>

                  <select
                    value={userGradeFilter}
                    onChange={e => setUserGradeFilter(e.target.value)}
                    className="p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter users by grade"
                  >
                    <option value="ALL">All Grades</option>
                    {getActiveGrades().map(g => (
                      <option key={g.id} value={g.id}>{g.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {searchingUsers ? (
                <div className="text-center py-6 text-slate-500 text-xs">Loading user directory...</div>
              ) : displayedUsers.length > 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="p-3">Name</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Grade / Progress</th>
                        <th className="p-3">Joined</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {displayedUsers.map(u => (
                        <tr key={u.id} className="hover:bg-slate-850">
                          <td className="p-3 font-bold text-white">{u.name}</td>
                          <td className="p-3 font-mono text-slate-300">{u.email}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.role === 'parent'
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : u.role === 'admin'
                                ? 'bg-purple-950 text-purple-300 border border-purple-800'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-3 text-slate-300">
                            {u.grade_id ? (
                              <span className="font-mono text-[11px] inline-flex items-center gap-1">
                                <span>{u.grade_id} • {u.xp ?? 0} XP • {u.coins ?? 0}</span>
                                <CoinIcon size={13} />
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="p-3 text-slate-500">{String(u.created_at).slice(0, 10)}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setSelectedUserDetail(u);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-bold rounded-lg border border-slate-700 cursor-pointer"
                            >
                              View Profile
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-xs">
                  {userQuery.trim().length > 0 || userRoleFilter !== 'ALL' || userGradeFilter !== 'ALL'
                    ? 'No users found matching your current search/filter criteria.'
                    : 'No users yet'}
                </div>
              )}

              {/* User Profile & Linked Learners Modal */}
              {selectedUserDetail && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="text-sm font-black text-white">{selectedUserDetail.name}</h4>
                        <span className="font-mono text-[11px] text-slate-400">{selectedUserDetail.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedUserDetail(null)}
                        className="text-slate-400 hover:text-white text-sm cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                      <div>
                        <span className="text-slate-500 block">User ID</span>
                        <span className="font-mono text-slate-200 break-all">{selectedUserDetail.id}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Account Role</span>
                        <span className="font-bold text-emerald-400 uppercase">{selectedUserDetail.role}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Grade / Curriculum</span>
                        <span className="font-bold text-white">{selectedUserDetail.grade_id || 'Not assigned'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Joined Date</span>
                        <span className="text-slate-200">{String(selectedUserDetail.created_at).slice(0, 10)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">XP &amp; Savanna Coins</span>
                        <span className="font-bold text-amber-300">{selectedUserDetail.xp ?? 0} XP • {selectedUserDetail.coins ?? 0} Coins</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Streak &amp; Hearts</span>
                        <span className="font-bold text-rose-300">🔥 {selectedUserDetail.streak_days ?? 0}d • ❤️ {selectedUserDetail.hearts ?? 5}</span>
                      </div>
                    </div>

                    {/* Linked Children / Parent Relationship */}
                    <div className="space-y-2">
                      <span className="font-bold text-slate-300 block">Family / Linked Learners</span>
                      {(() => {
                        const linkedChildren = allUsers.filter(u => u.parent_user_id === selectedUserDetail.id);
                        const parentAccount = selectedUserDetail.parent_user_id
                          ? allUsers.find(u => u.id === selectedUserDetail.parent_user_id)
                          : null;

                        if (linkedChildren.length > 0) {
                          return (
                            <div className="space-y-1.5">
                              {linkedChildren.map(child => (
                                <div key={child.id} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                                  <div>
                                    <span className="font-bold text-white">{child.name}</span>
                                    <span className="text-slate-400 ml-2">({child.grade_id || 'Learner'})</span>
                                  </div>
                                  <span className="text-emerald-400 font-mono">{child.xp ?? 0} XP</span>
                                </div>
                              ))}
                            </div>
                          );
                        }
                        if (parentAccount) {
                          return (
                            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                              <span>Parent / Guardian: <strong className="text-white">{parentAccount.name}</strong></span>
                              <span className="font-mono text-slate-400">{parentAccount.email}</span>
                            </div>
                          );
                        }
                        return (
                          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-500">
                            No linked parent/child accounts recorded for this profile.
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedUserDetail(null)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. PAYMENTS & SUBSCRIPTIONS SECTION (mpesa_payments & subscriptions tables) */}
          {activeSection === 'PAYMENTS' && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white">M-Pesa Payment Transactions &amp; Subscriptions</h3>
                  <span className="text-xs text-slate-400">Live payment records from `mpesa_payments` and `subscriptions`</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Search receipt, phone, or plan..."
                    value={paymentSearch}
                    onChange={e => setPaymentSearch(e.target.value)}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white w-52"
                  />

                  <select
                    value={paymentStatusFilter}
                    onChange={e => setPaymentStatusFilter(e.target.value)}
                    className="p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                    aria-label="Filter M-Pesa payments by status"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="SUCCESS">SUCCESS</option>
                    <option value="PENDING">PENDING</option>
                    <option value="FAILED">FAILED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>

                  <button
                    type="button"
                    onClick={loadPayments}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `jifuno-mpesa-payments-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['ID', 'Receipt / Checkout ID', 'Phone', 'Amount (KES)', 'Plan', 'Status', 'Failure Reason', 'Created At'],
                        displayedPayments.map(p => [
                          p.id,
                          p.mpesa_receipt_number || p.checkout_request_id,
                          p.phone_number,
                          p.amount_kes,
                          p.plan_id || 'SUBSCRIPTION',
                          p.status,
                          p.failure_reason || '',
                          p.created_at
                        ])
                      )
                    }
                    className="px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ⬇ Export CSV
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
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
                    {loadingPayments ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">Loading M-Pesa payment records...</td>
                      </tr>
                    ) : displayedPayments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No M-Pesa payment records match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      displayedPayments.map(p => (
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
                                : p.status === 'PENDING'
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : 'bg-rose-950 text-rose-300 border border-rose-800'
                            }`}>
                              {p.status}
                            </span>
                            {p.failure_reason && (
                              <p className="text-[10px] text-rose-400 mt-1 max-w-xs">{p.failure_reason}</p>
                            )}
                          </td>
                          <td className="p-3 text-slate-500">{String(p.created_at).slice(0, 16).replace('T', ' ')}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Active Family Subscriptions Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-white">Family Subscriptions (`public.subscriptions`)</h4>
                  <span className="text-xs text-slate-400">{subscriptions.length} subscription record(s)</span>
                </div>
                {subscriptions.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-xs bg-slate-950 rounded-xl border border-dashed border-slate-800">
                    No active or trialing subscription records in `public.subscriptions` yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                          <th className="p-2.5">Parent ID</th>
                          <th className="p-2.5">Plan</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Period End / Trial End</th>
                          <th className="p-2.5">Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {subscriptions.map(sub => (
                          <tr key={sub.parent_id} className="hover:bg-slate-850">
                            <td className="p-2.5 font-mono text-white">{sub.parent_id}</td>
                            <td className="p-2.5 font-bold uppercase text-amber-300">{sub.plan}</td>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 uppercase">
                                {sub.status}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-400">
                              {sub.current_period_end || sub.trial_ends_at || '—'}
                            </td>
                            <td className="p-2.5 text-slate-500">{String(sub.updated_at).slice(0, 10)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. GAME SETTINGS (XP & Hearts values) */}
          {activeSection === 'GAME_SETTINGS' && gameSettings && (
            <form onSubmit={handleSaveGameSettings} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-black text-white">Game Reward &amp; Hearts Calibration</h3>
                  <p className="text-xs text-slate-500">Configure gamification rates across child sessions (`public.game_settings`)</p>
                </div>
                {settingsSavedMsg && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2 py-1 rounded">
                    ✓ Saved!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Base XP per Correct (`xp_correct`)</label>
                  <input
                    type="number"
                    min="1"
                    value={gameSettings.baseXpPerCorrect}
                    onChange={e => setGameSettings({ ...gameSettings, baseXpPerCorrect: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Speed / Participation Bonus XP</label>
                  <input
                    type="number"
                    min="0"
                    value={gameSettings.speedBonusXp}
                    onChange={e => setGameSettings({ ...gameSettings, speedBonusXp: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Streak Bonus XP</label>
                  <input
                    type="number"
                    min="0"
                    value={gameSettings.streakBonusXp}
                    onChange={e => setGameSettings({ ...gameSettings, streakBonusXp: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Max Hearts (`max_hearts`)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={gameSettings.maxHearts}
                    onChange={e => setGameSettings({ ...gameSettings, maxHearts: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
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

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Update Game Settings'}
                </button>
                <button
                  type="button"
                  onClick={handleResetGameSettingsDefaults}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 cursor-pointer"
                >
                  Reset Defaults
                </button>
              </div>
            </form>
          )}

          {/* 8. NOTIFICATIONS & COMMUNICATIONS SECTION */}
          {activeSection === 'NOTIFICATIONS' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white">Parent &amp; Learner Notification Campaigns</h3>
                  <p className="text-xs text-slate-500">Draft push and SMS notification broadcasts (`public.notification_campaigns`)</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadNotifications}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewCampaignOpen(!isNewCampaignOpen)}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    + New Campaign
                  </button>
                </div>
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
                        <option value="BOTH">Both Push &amp; SMS</option>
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
                    <button type="button" onClick={() => setIsNewCampaignOpen(false)} className="px-3 py-1 text-xs text-slate-400 cursor-pointer">Cancel</button>
                    <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-lg cursor-pointer">Save Draft</button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {campaigns.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-900 rounded-2xl border border-dashed border-slate-800">
                    No notification campaigns created yet. Click "+ New Campaign" above to create a broadcast draft.
                  </div>
                ) : (
                  campaigns.map(camp => (
                    <div key={camp.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{camp.title}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {camp.channel} • {camp.audience}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{camp.body}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-emerald-400">
                          {camp.status}
                        </span>
                        {camp.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => handleCampaignStatusChange(camp.id, 'SCHEDULED')}
                            className="px-2.5 py-1 bg-sky-900/60 hover:bg-sky-700 text-sky-200 text-[10px] font-bold rounded-lg border border-sky-700 cursor-pointer"
                          >
                            Schedule
                          </button>
                        )}
                        {camp.status !== 'CANCELLED' && camp.status !== 'SENT' && (
                          <button
                            type="button"
                            onClick={() => handleCampaignStatusChange(camp.id, 'CANCELLED')}
                            className="px-2.5 py-1 bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-200 text-[10px] font-bold rounded-lg border border-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Transactional Email Logs */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-white">Transactional Email Delivery Logs (`/api/admin/email-logs`)</h4>
                  <span className="text-xs text-slate-400">{emailLogs.length} recent event(s)</span>
                </div>
                {emailLogs.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-xs bg-slate-950 rounded-xl border border-dashed border-slate-800">
                    No transactional email dispatch logs recorded in the current server buffer.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                          <th className="p-2.5">Recipient</th>
                          <th className="p-2.5">Subject</th>
                          <th className="p-2.5">Type</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Sent At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {emailLogs.map(log => (
                          <tr key={log.id} className="hover:bg-slate-850">
                            <td className="p-2.5 font-mono text-white">{log.to}</td>
                            <td className="p-2.5 text-slate-300">{log.subject}</td>
                            <td className="p-2.5 font-mono text-slate-400">{log.type}</td>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                                {log.status}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-500">{String(log.sentAt).slice(0, 16).replace('T', ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. ROLES AND AUDIT LOG (super_admin only) */}
          {activeSection === 'ROLES_AUDIT' && (
            <div className="space-y-6">
              {/* Administrator Account Management Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">Signed-In Administrator Account</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-700">
                      {roleInfo?.role || 'super_admin'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-mono">
                    {currentUser?.email || 'Authenticated Admin'} • ID: {roleInfo?.userId || currentUser?.id || '—'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(roleInfo?.permissions || []).map(perm => (
                      <span key={perm} className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 text-emerald-400 border border-slate-800">
                        ✓ {perm}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      window.location.href = '/admin/login?mode=reset-password';
                    }}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold rounded-xl border border-slate-700 cursor-pointer"
                  >
                    🔑 Change Password
                  </button>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-3 py-2 bg-rose-950/80 hover:bg-rose-900 text-rose-200 text-xs font-bold rounded-xl border border-rose-800/60 cursor-pointer"
                    >
                      🚪 Sign Out
                    </button>
                  )}
                </div>
              </div>

              {/* Active Admin Roles Table */}
              {adminRoleList.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h4 className="text-sm font-black text-white">Verified Administrator Roles (`public.admin_roles`)</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                          <th className="p-2.5">User ID</th>
                          <th className="p-2.5">Role</th>
                          <th className="p-2.5">Granted At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {adminRoleList.map(r => (
                          <tr key={r.user_id} className="hover:bg-slate-850">
                            <td className="p-2.5 font-mono text-white">{r.user_id}</td>
                            <td className="p-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800">
                                {r.role}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-400">{String(r.created_at).slice(0, 16).replace('T', ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Audit Trail Header & Export */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-white">Immutable Admin Audit Trail (`public.admin_audit_log`)</h3>
                  <span className="text-xs text-purple-400 font-bold">super_admin privilege</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadAuditLogs}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        `jifuno-admin-audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Log ID', 'Admin', 'Action', 'Target Entity', 'Details', 'Timestamp'],
                        auditLogs.map(l => [l.id, l.admin_name, l.action, l.target_entity, l.details, l.created_at])
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ⬇ Export CSV
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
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
                    {loadingAudit ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400">Loading audit logs...</td>
                      </tr>
                    ) : auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No administrative actions recorded in `public.admin_audit_log` yet.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-850">
                          <td className="p-3 font-bold text-white">{log.admin_name}</td>
                          <td className="p-3 font-mono text-emerald-400">{log.action}</td>
                          <td className="p-3 font-mono text-slate-300">{log.target_entity}</td>
                          <td className="p-3 text-slate-400 max-w-md truncate" title={log.details}>{log.details}</td>
                          <td className="p-3 text-slate-500">{String(log.created_at).slice(0, 16).replace('T', ' ')}</td>
                        </tr>
                      ))
                    )}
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
