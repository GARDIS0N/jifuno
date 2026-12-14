import React, { useState, useEffect } from 'react';
import {
  parentService,
  ParentChildData,
  WeeklySummaryRecord,
  ParentControlsRecord,
  ParentRewardRecord,
  ParentServiceError,
  ChildSubjectProgress
} from '../../services/parentService.js';
import { cbeApi, type ChildSkillProximity } from '../../services/cbeApi.js';
import type { ProximityLabel } from '../../utils/adaptiveDifficulty.js';
import { sound } from '../../utils/soundEffects.js';
import { getAvatar } from '../../utils/avatars.js';
import { ParentBillingSection } from './ParentBillingSection.js';
import { ParentGate } from '../common/ParentGate.js';
import {
  getManagedChildProfiles,
  getActiveChildProfile,
  switchActiveChildProfile,
  removeChildProfile,
  ManagedChildProfile
} from '../../services/parentAccountsService.js';
import { getSavedLanguage, saveLanguage } from '../../utils/i18n.js';
import { computeLearnerAchievements } from '../../utils/learningWorlds.js';
import { getActiveStages, getGradeById } from '../../config/gradesConfig.js';
import { getSubjectsForGrade } from '../../data/curriculum/index.js';
import {
  getNextConfiguredGradeId,
  generateJuniorSchoolCompletionReport,
  exportCompletionReportAsMarkdown
} from '../../services/progressionService.js';

export type ParentNavTab = 'HOME' | 'SUBJECTS' | 'REPORTS' | 'CONTROLS' | 'REWARDS' | 'BILLING' | 'LINK';

const SUBJECT_CATALOG = [
  { id: 'math-act-g4', name: 'Mathematics Activities', icon: '🔢', color: 'from-amber-400 to-amber-600' },
  { id: 'sci-tech-g4', name: 'Science & Technology', icon: '🔬', color: 'from-emerald-400 to-emerald-600' },
  { id: 'eng-lang-g4', name: 'English Language', icon: '📚', color: 'from-blue-400 to-blue-600' },
  { id: 'kisw-lang-g4', name: 'Kiswahili Lugha', icon: '🇰🇪', color: 'from-teal-400 to-teal-600' },
  { id: 'agri-nutri-g4', name: 'Agriculture & Nutrition', icon: '🌱', color: 'from-lime-400 to-lime-600' },
  { id: 'creative-arts-g4', name: 'Creative Arts & Sports', icon: '🎨', color: 'from-orange-400 to-orange-600' }
];

const PROXIMITY_LABELS: Record<ProximityLabel, string> = {
  SECURE: 'Secure',
  CLOSE: 'Close to mastering',
  BUILDING: 'Building confidence',
  JUST_STARTING: 'Just getting started'
};

function resolveInitialParentTab(): ParentNavTab {
  if (typeof window === 'undefined') return 'HOME';
  try {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const tabParam = (params.get('tab') || '').toUpperCase();
    if (path.startsWith('/billing') || path.startsWith('/payments') || tabParam === 'BILLING' || params.has('receipt')) {
      return 'BILLING';
    }
    if (path.startsWith('/parent/reports') || tabParam === 'REPORTS' || params.has('week') || params.has('learner')) {
      return 'REPORTS';
    }
    if (tabParam === 'SUBJECTS' || tabParam === 'CONTROLS' || tabParam === 'REWARDS' || tabParam === 'LINK') {
      return tabParam as ParentNavTab;
    }
  } catch {
    // ignore
  }
  return 'HOME';
}

export const ParentDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ParentNavTab>(() => resolveInitialParentTab());
  const [children, setChildren] = useState<ParentChildData[]>([]);
  const [selectedChildIdx, setSelectedChildIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorNotice, setErrorNotice] = useState<ParentServiceError | null>(null);

  // Subject Progress (from parent_get_child_subject_progress RPC)
  const [subjectProgress, setSubjectProgress] = useState<ChildSubjectProgress[]>([]);
  const [loadingSubjectProgress, setLoadingSubjectProgress] = useState(false);

  // How close the learner is to mastering each practised skill
  const [skillProximity, setSkillProximity] = useState<ChildSkillProximity[]>([]);

  // Summaries
  const [weeklySummaries, setWeeklySummaries] = useState<WeeklySummaryRecord[]>([]);
  const [showCompletionReport, setShowCompletionReport] = useState(false);
  const [copiedReportNotice, setCopiedReportNotice] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState<any | null>(null);
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  // Controls & Family Preferences
  const [controls, setControls] = useState<ParentControlsRecord | null>(null);
  const [savingControls, setSavingControls] = useState(false);
  const [controlsSaveMsg, setControlsSaveMsg] = useState<string | null>(null);
  const [managedProfiles, setManagedProfiles] = useState<ManagedChildProfile[]>(() =>
    getManagedChildProfiles()
  );
  const [activeManagedId, setActiveManagedId] = useState<string | null>(
    () => getActiveChildProfile()?.id || null
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);
  const [classLeagueEnabled, setClassLeagueEnabled] = useState<boolean>(false);
  const [parentLang, setParentLang] = useState<'en' | 'sw'>(() => getSavedLanguage());
  const [confirmDownloadOpen, setConfirmDownloadOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);

  // Rewards
  const [rewards, setRewards] = useState<ParentRewardRecord[]>([]);
  const [loadingRewards, setLoadingRewards] = useState(false);
  const [isNewRewardOpen, setIsNewRewardOpen] = useState(false);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardType, setNewRewardType] = useState<'STREAK_DAYS' | 'XP_TARGET' | 'BADGE_COUNT'>('STREAK_DAYS');
  const [newRewardValue, setNewRewardValue] = useState(7);

  // Link Child (Parent Generate & Child Redeem flows)
  const [linkCode, setLinkCode] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkResult, setLinkResult] = useState<{ success: boolean; message: string } | null>(null);
  const [generatedLinkCode, setGeneratedLinkCode] = useState<string | null>(null);
  const [linkCodeExpiry, setLinkCodeExpiry] = useState<string | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    loadChildren();
  }, []);

  const activeChild = children[selectedChildIdx];

  const activeGradeSubjects = React.useMemo(() => {
    const gradeId = activeChild?.student?.gradeId;
    if (gradeId) {
      const gradeSubjects = getSubjectsForGrade(gradeId, {
        religiousStream: (activeChild?.student as any)?.religiousStream || 'CRE'
      });
      if (gradeSubjects.length > 0) {
        return gradeSubjects.map(s => ({
          id: s.id,
          name: typeof s.title === 'string' ? s.title : s.title?.en || s.id,
          icon: '📘',
          color: 'from-emerald-400 to-emerald-600'
        }));
      }
    }
    return SUBJECT_CATALOG;
  }, [activeChild?.student?.gradeId, (activeChild?.student as any)?.religiousStream]);

  useEffect(() => {
    if (activeChild?.student?.id) {
      loadChildDetails(activeChild.student.id);
    }
  }, [activeChild?.student?.id]);

  const loadChildren = async () => {
    try {
      setLoading(true);
      setErrorNotice(null);
      const res = await parentService.getLinkedChildren();
      if (res.error) {
        setErrorNotice(res.error);
      }
      const loadedChildren = res.children || [];
      setChildren(loadedChildren);
      if (typeof window !== 'undefined' && loadedChildren.length > 0) {
        const targetLearner = new URLSearchParams(window.location.search).get('learner');
        if (targetLearner) {
          const matchIdx = loadedChildren.findIndex(
            c => c.student?.id === targetLearner || (c.student as any)?.userId === targetLearner
          );
          if (matchIdx >= 0) setSelectedChildIdx(matchIdx);
        }
      }
    } catch (err: any) {
      setErrorNotice({ isAccessDenied: false, message: err?.message || 'Failed to load children.' });
    } finally {
      setLoading(false);
    }
  };

  const loadChildDetails = async (childId: string) => {
    // 1. Subject Progress via parent_get_child_subject_progress RPC
    setLoadingSubjectProgress(true);
    const progRes = await parentService.getChildSubjectProgress(childId);
    if (progRes.error) setErrorNotice(progRes.error);
    setSubjectProgress(progRes.progress || []);
    setLoadingSubjectProgress(false);

    // 1b. Mastery proximity per skill (optional: the dashboard works without it)
    try {
      const proxRes = await cbeApi.getChildSkillProximity(childId);
      setSkillProximity(proxRes?.proximity || []);
    } catch {
      setSkillProximity([]);
    }

    // 2. Summaries
    setLoadingSummaries(true);
    const sumRes = await parentService.getWeeklySummaries(childId);
    if (sumRes.error) setErrorNotice(sumRes.error);
    setWeeklySummaries(sumRes.summaries);
    try {
      const singleRes = await cbeApi.getParentWeeklySummary(childId);
      if (singleRes?.summary) {
        setWeeklySummary(singleRes.summary);
      } else if (sumRes.summaries.length > 0) {
        setWeeklySummary(sumRes.summaries[0]);
      }
    } catch {
      if (sumRes.summaries.length > 0) {
        setWeeklySummary(sumRes.summaries[0]);
      }
    }
    setLoadingSummaries(false);

    // 3. Controls
    const ctrlRes = await parentService.getParentControls(childId);
    if (ctrlRes.error) setErrorNotice(ctrlRes.error);
    setControls(ctrlRes.controls);

    // 4. Rewards
    setLoadingRewards(true);
    const rewRes = await parentService.getRewards(childId);
    if (rewRes.error) setErrorNotice(rewRes.error);
    setRewards(rewRes.rewards);
    setLoadingRewards(false);
  };

  const handleSaveControls = async (updated: ParentControlsRecord) => {
    setSavingControls(true);
    sound.playClick();
    const res = await parentService.saveParentControls(updated);
    setSavingControls(false);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      setControls(updated);
      sound.playCorrect();
      setControlsSaveMsg('Settings saved successfully!');
      setTimeout(() => setControlsSaveMsg(null), 3000);
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !newRewardTitle.trim()) return;
    sound.playClick();
    const res = await parentService.createReward({
      learner_id: activeChild.student.id,
      title: newRewardTitle.trim(),
      trigger_type: newRewardType,
      trigger_value: Number(newRewardValue)
    });
    if (res.error) {
      setErrorNotice(res.error);
    } else if (res.reward) {
      sound.playCorrect();
      setRewards(prev => [res.reward!, ...prev]);
      setNewRewardTitle('');
      setIsNewRewardOpen(false);
    }
  };

  const handleClaimReward = async (rewardId: string) => {
    if (!activeChild) return;
    sound.playClick();
    const res = await parentService.claimReward(rewardId, activeChild.student.id);
    if (res.error) {
      setErrorNotice(res.error);
    } else {
      sound.playCorrect();
      setRewards(prev => prev.map(r => r.id === rewardId ? { ...r, status: 'CLAIMED' as const } : r));
    }
  };

  const handleGenerateLinkCode = async () => {
    setGeneratingCode(true);
    sound.playClick();
    const res = await parentService.createParentLinkCode();
    setGeneratingCode(false);
    if (res.error) {
      setErrorNotice(res.error);
      sound.playIncorrect();
    } else if (res.code) {
      sound.playCorrect();
      setGeneratedLinkCode(res.code);
      setLinkCodeExpiry(res.expiresAt || null);
    }
  };

  const handleCopyCode = () => {
    if (!generatedLinkCode) return;
    sound.playClick();
    navigator.clipboard.writeText(generatedLinkCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleRedeemLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkCode.trim()) return;
    setLinking(true);
    sound.playClick();
    const res = await parentService.redeemLinkCode(linkCode);
    setLinking(false);
    if (res.error) {
      setLinkResult({ success: false, message: res.error.message });
      sound.playIncorrect();
    } else {
      sound.playCorrect();
      setLinkResult({ success: true, message: `Successfully linked ${res.childName}!` });
      setLinkCode('');
      loadChildren();
    }
  };

  // Skeletons (calm neutral theme)
  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto p-4 space-y-6">
        <div className="h-16 bg-app-surface rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-28 bg-app-surface rounded-2xl animate-pulse border border-app-line" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 pb-16 font-sans text-app-text">
      {/* 42501 Access Denied Banner or Friendly Notice */}
      {errorNotice && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
          errorNotice.isAccessDenied ? 'bg-reward-soft text-reward-soft-text border border-reward-soft-border' : 'bg-error-soft text-error-soft-text border border-error-soft-border'
        }`}>
          <div className="flex items-center gap-2">
            <span>{errorNotice.isAccessDenied ? '🛡️' : '⚠️'}</span>
            <span>{errorNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorNotice(null)}
            className="text-app-text-muted hover:text-app-text text-lg leading-none cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Header & Child Switcher */}
      <div className="bg-app-card border border-app-line rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-app-surface border border-app-line flex items-center justify-center text-2xl shadow-sm">
              👨‍👩‍👧
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-app-text">Jifuno Parent Portal</h1>
                <span className="text-[10px] bg-app-surface text-app-primary font-extrabold px-2 py-0.5 rounded-full border border-app-line">
                  CBC GRADES 1-9
                </span>
              </div>
              <p className="text-xs text-app-text-muted font-medium">
                Simple, transparent CBE insights for Kenyan parents
              </p>
            </div>
          </div>

          {/* Child Switcher Pills */}
          {children.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto p-1 bg-app-surface rounded-2xl border border-app-line">
              {children.map((c, idx) => (
                <button
                  key={c.student.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedChildIdx(idx);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    idx === selectedChildIdx
                      ? 'bg-app-primary text-white shadow-sm'
                      : 'text-app-text-muted hover:text-app-text'
                  }`}
                >
                  <span>{getAvatar(c.student.avatar).emoji}</span>
                  <span>{c.student.fullName.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Tabs (Responsive pill bar — wraps cleanly on tablet/desktop without clipping) */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1 pt-2 border-t border-app-line">
          {[
            { id: 'HOME' as const, label: 'Home', icon: '🏠' },
            { id: 'SUBJECTS' as const, label: 'Subjects', icon: '📊' },
            { id: 'REPORTS' as const, label: 'Weekly Reports', icon: '📜' },
            { id: 'CONTROLS' as const, label: 'Controls', icon: '⏱️' },
            { id: 'REWARDS' as const, label: 'Rewards', icon: '🎁' },
            { id: 'BILLING' as const, label: 'Subscription', icon: '💳' },
            { id: 'LINK' as const, label: 'Link Child', icon: '🔗' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveTab(tab.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-app-primary text-white font-black shadow-sm'
                  : 'text-app-text-muted hover:bg-app-surface hover:text-app-text'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Empty State when no child linked */}
      {children.length === 0 && activeTab !== 'LINK' && (
        <div className="bg-app-card border-2 border-dashed border-app-line rounded-3xl p-10 text-center space-y-4">
          <div className="text-5xl">🧒</div>
          <h2 className="text-lg font-black text-app-text">No Child Linked Yet</h2>
          <p className="text-xs text-app-text-muted max-w-sm mx-auto">
            Connect your child's Jifuno account to view their real CBC progress, set daily screen time limits, and create family rewards!
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('LINK')}
            className="px-5 py-2.5 rounded-2xl bg-app-primary hover:bg-app-primary-hover text-white font-bold text-xs cursor-pointer shadow-md"
          >
            Link a Child Now 🔗
          </button>
        </div>
      )}

      {/* 1. HOME TAB: Big Number Cards (Under 10 Seconds) */}
      {activeTab === 'HOME' && activeChild && (
        <div className="space-y-4">
          <div className="bg-app-surface p-4 rounded-2xl border border-app-line flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase text-app-primary tracking-wider">Learner Overview</span>
              <h2 className="text-base font-black text-app-text">{activeChild.student.fullName} ({activeChild.student.gradeId.replace('grade-', 'Grade ')})</h2>
            </div>
            <span className="text-2xl">{getAvatar(activeChild.student.avatar).emoji}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {/* 1. Minutes */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-app-text-muted uppercase">This Week</span>
              <div className="text-3xl font-black text-app-primary my-1">{activeChild.totalStudyMinutes}m</div>
              <span className="text-[11px] font-medium text-app-text-muted">Learning Time</span>
            </div>

            {/* 2. Lessons */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-app-text-muted uppercase">Quests</span>
              <div className="text-3xl font-black text-app-primary my-1">
                {activeChild.student.completedMissionIds?.length || activeChild.recentSessions?.length || (subjectProgress.length > 0 ? subjectProgress.length : 0)}
              </div>
              <span className="text-[11px] font-medium text-app-text-muted">Lessons Done</span>
            </div>

            {/* 3. Accuracy */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-app-text-muted uppercase">Accuracy</span>
              <div className="text-3xl font-black text-app-primary my-1">
                {subjectProgress.length > 0
                  ? `${Math.round(subjectProgress.reduce((sum, s) => sum + s.progressPct, 0) / subjectProgress.length)}%`
                  : weeklySummary?.accuracy_percentage
                    ? `${weeklySummary.accuracy_percentage}%`
                    : weeklySummary?.average_accuracy_pct
                      ? `${weeklySummary.average_accuracy_pct}%`
                      : '0%'}
              </div>
              <span className="text-[11px] font-medium text-app-text-muted">Concept Mastery</span>
            </div>

            {/* 4. Streak */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-app-text-muted uppercase">Streak</span>
              <div className="text-3xl font-black text-app-primary my-1">🔥 {activeChild.student.streakDays}</div>
              <span className="text-[11px] font-medium text-app-text-muted">Days Active</span>
            </div>

            {/* 5. XP */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm text-center col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-app-text-muted uppercase">Points</span>
              <div className="text-3xl font-black text-app-primary my-1">⭐ {activeChild.student.xp}</div>
              <span className="text-[11px] font-medium text-app-text-muted">Total XP</span>
            </div>
          </div>

          {/* Mastery proximity: skills the learner is closest to mastering */}
          {skillProximity.some(s => s.enoughData) && (
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
              <div>
                <h3 className="text-xs font-bold text-app-text">Skills in progress</h3>
                <p className="text-[11px] text-app-text-muted">
                  How close {activeChild.student.fullName} is to mastering each skill practised so far.
                </p>
              </div>
              <ul className="space-y-3">
                {skillProximity
                  .filter(s => s.enoughData)
                  .slice(0, 4)
                  .map(skill => (
                    <li key={skill.skillId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-app-text">{skill.skillName}</span>
                        <span className="font-semibold text-app-text-muted whitespace-nowrap">
                          {PROXIMITY_LABELS[skill.label]} · {skill.percent}%
                        </span>
                      </div>
                      <div
                        className="h-2 w-full rounded-full bg-app-surface overflow-hidden"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={skill.percent}
                        aria-label={`${skill.skillName}: ${PROXIMITY_LABELS[skill.label]}`}
                      >
                        <div className="h-full rounded-full bg-app-primary" style={{ width: `${skill.percent}%` }} />
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Multi-child Family Switcher (Nicknames & Grades only) */}
          {managedProfiles.length > 0 && (
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-2">
              <span className="text-[11px] font-bold text-app-text-muted uppercase tracking-wider block">
                Child Profiles on Device
              </span>
              <div className="flex flex-wrap gap-2">
                {managedProfiles.map(mp => {
                  const selected = mp.id === activeManagedId;
                  return (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        switchActiveChildProfile(mp.id);
                        setActiveManagedId(mp.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        selected
                          ? 'bg-app-primary text-white border-app-primary'
                          : 'bg-app-surface text-app-text border-app-line'
                      }`}
                    >
                      {mp.nickname} ({mp.gradeId.replace('grade-', 'G')})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Strength & Topic to Practise Highlights + CBC Strands Covered */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-black uppercase text-app-primary tracking-wider">
                Top Strength
              </span>
              <p className="text-sm font-black text-app-text">
                {[...subjectProgress].sort((a, b) => b.progressPct - a.progressPct)[0]?.subjectName ||
                  'Mathematics Activities'}
              </p>
              <p className="text-xs text-app-text-muted">
                Steady progress and strong confidence on recent CBC lessons.
              </p>
            </div>
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-1">
              <span className="text-[10px] font-black uppercase text-app-text-muted tracking-wider">
                Topic to Practise
              </span>
              <p className="text-sm font-black text-app-text">
                {subjectProgress.find(s => s.needsPractice)?.subjectName ||
                  'Kiswahili Vocabulary & Reading'}
              </p>
              <p className="text-xs text-app-text-muted">
                A short 5-minute revision session this week will build mastery.
              </p>
            </div>
          </div>

          {/* Calm Parent Summary: Learning Consistency, Subjects Studied & Achievements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* 7-Day Learning Consistency & Time */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-app-text">
                  Learning Consistency & Time
                </h3>
                <span className="text-[11px] font-bold text-app-primary tabular-nums">
                  {activeChild.student.streakDays || 0}-day streak
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1.5" aria-label="7-day learning consistency">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                  const activeDays = Math.min(7, activeChild.student.streakDays || 0);
                  const isActiveDay = idx < activeDays;
                  return (
                    <div
                      key={day}
                      className={`rounded-xl py-2 px-1 text-center border text-[10px] font-bold ${
                        isActiveDay
                          ? 'bg-app-primary text-white border-app-primary'
                          : 'bg-app-surface text-app-text-muted border-app-line'
                      }`}
                    >
                      <div>{day}</div>
                      <div className="mt-0.5 text-[11px]">{isActiveDay ? '✓' : '·'}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs text-app-text-muted pt-1 border-t border-app-line">
                <span>
                  Completed lessons:{' '}
                  <strong className="text-app-text tabular-nums">
                    {(activeChild.student.completedMissionIds || []).length}
                  </strong>
                </span>
                <span>
                  Est. learning time:{' '}
                  <strong className="text-app-text tabular-nums">
                    {weeklySummary?.minutes_spent ??
                      Math.max(5, (activeChild.student.completedMissionIds || []).length * 6)}{' '}
                    min
                  </strong>
                </span>
              </div>
            </div>

            {/* Subjects Studied & Recent Achievements */}
            <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-app-text">
                  Subjects Studied & Achievements
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('SUBJECTS')}
                  className="text-[11px] font-bold text-app-primary hover:underline cursor-pointer"
                >
                  All subjects →
                </button>
              </div>

              <div className="space-y-2">
                {(subjectProgress.length > 0 ? subjectProgress.slice(0, 3) : SUBJECT_CATALOG.slice(0, 3).map(s => ({
                  subjectId: s.id,
                  subjectName: s.name,
                  progressPct: 0,
                  needsPractice: false
                }))).map(subj => (
                  <div key={subj.subjectId} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-app-text truncate">{subj.subjectName}</span>
                      <span className="text-app-text-muted tabular-nums">{subj.progressPct}%</span>
                    </div>
                    <div className="w-full bg-app-surface rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-app-primary"
                        style={{ width: `${Math.min(100, Math.max(4, subj.progressPct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-app-line">
                {computeLearnerAchievements(activeChild.student, 'en').slice(0, 4).map(ach => (
                  <span
                    key={ach.id}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border ${
                      ach.unlocked
                        ? 'bg-app-surface text-app-text border-app-primary'
                        : 'bg-app-surface text-app-text-muted border-app-line opacity-70'
                    }`}
                  >
                    <span>{ach.unlocked ? '★' : '○'}</span>
                    <span>{ach.title}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* CBC Stage & Grade Progression + Junior School Completion Summary */}
          {(() => {
            const childGradeId = activeChild.student.gradeId || 'grade-4';
            const gradeCfg = getGradeById(childGradeId);
            const stageCfg = getActiveStages().find(s => s.key === gradeCfg?.stageKey);
            const nextGradeId = getNextConfiguredGradeId(childGradeId);
            const nextGradeCfg = nextGradeId ? getGradeById(nextGradeId) : undefined;
            const completionReport = showCompletionReport
              ? generateJuniorSchoolCompletionReport({
                  student: activeChild.student,
                  learningAreas: subjectProgress.map(s => ({
                    learningAreaName: s.subjectName,
                    masteryPercent: s.progressPct,
                    completedLessons: Math.max(0, Math.round(s.progressPct / 10))
                  })),
                  projects: []
                })
              : null;

            return (
              <div className="bg-app-card border border-app-line rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-app-text">
                      CBC Stage &amp; Grade Progression (Grades 1–9)
                    </h3>
                    <p className="text-xs text-app-text-muted mt-0.5">
                      Current stage:{' '}
                      <strong className="text-app-text">
                        {stageCfg?.name || 'Upper Primary'} · {gradeCfg?.label || childGradeId}
                      </strong>
                      {nextGradeCfg
                        ? ` → Next: ${nextGradeCfg.label}`
                        : ' · Terminal Junior School grade'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setShowCompletionReport(prev => !prev);
                      setCopiedReportNotice(false);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-app-primary text-xs font-bold text-app-primary bg-app-surface cursor-pointer"
                  >
                    {showCompletionReport
                      ? 'Hide Completion Summary'
                      : 'Junior School Summary'}
                  </button>
                </div>

                {completionReport && (
                  <div className="bg-app-surface border border-app-line rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-app-text">
                        Junior School Completion Summary · {completionReport.learnerName}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const md = exportCompletionReportAsMarkdown(completionReport);
                          if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                            navigator.clipboard.writeText(md).catch(() => {});
                          }
                          setCopiedReportNotice(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-app-primary text-white font-bold text-[11px] cursor-pointer"
                      >
                        {copiedReportNotice ? 'Copied Markdown ✓' : 'Copy Markdown Report'}
                      </button>
                    </div>
                    <p className="text-[11px] text-app-text-muted leading-relaxed">
                      <strong>Disclaimer:</strong> {completionReport.disclaimer.replace(/^Disclaimer:\s*/i, '')}
                    </p>
                    <p className="text-[11px] text-app-text-muted leading-relaxed">
                      <strong>Senior School Pathway Guidance:</strong>{' '}
                      {completionReport.pathwayGuidanceNote}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Plain Language Weekly Insight Card */}
          <div className="bg-app-surface border border-app-line rounded-2xl p-4 flex items-start gap-3">
            <span className="text-2xl mt-0.5">💡</span>
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-app-text">Parenting CBC Tip for this Week</h3>
              <p className="text-xs text-app-text-muted leading-relaxed">
                {subjectProgress.find(s => s.needsPractice && s.needsPracticeTip)?.needsPracticeTip ||
                  weeklySummaries[0]?.parent_action_tip ||
                  (weeklySummary?.growth_areas?.length
                    ? `Encourage your learner by exploring ${weeklySummary.growth_areas[0]} together through everyday activities.`
                    : "Amina is making great strides! Encourage her learning streak with daily reading and praise.")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. SUBJECTS TAB: Progress Bar & Needs Practice Tips */}
      {activeTab === 'SUBJECTS' && activeChild && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-app-text">Subject Competency Progress</h2>
            <span className="text-xs text-app-text-muted font-semibold">CBC Curriculum Aligned</span>
          </div>

          {loadingSubjectProgress ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-28 bg-app-surface rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : subjectProgress.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {subjectProgress.map((subj) => (
                <div key={subj.subjectId} className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{subj.icon || '📚'}</span>
                      <span className="text-xs font-bold text-app-text">{subj.subjectName}</span>
                    </div>
                    <span className={`text-xs font-black ${subj.needsPractice ? 'text-reward-soft-text' : 'text-success-soft-text'}`}>
                      {subj.progressPct}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-app-surface rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${subj.needsPractice ? 'bg-reward' : 'bg-success'}`}
                      style={{ width: `${Math.min(100, Math.max(0, subj.progressPct))}%` }}
                    />
                  </div>

                  {/* Needs Practice Tip */}
                  {subj.needsPractice && (
                    <div className="bg-reward-soft border border-reward-soft-border rounded-xl p-2.5 flex items-start gap-2 text-reward-soft-text">
                      <span className="text-sm">⚠️</span>
                      <div className="text-[11px] leading-tight">
                        <strong className="font-bold">Needs practice: </strong>
                        {subj.needsPracticeTip || 'Focus on foundational concepts in this topic together.'}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-app-card border border-app-line rounded-2xl p-8 text-center space-y-2">
              <span className="text-3xl">📚</span>
              <p className="text-xs font-bold text-app-text">No subject progress recorded yet.</p>
              <p className="text-[11px] text-app-text-muted">
                Once {activeChild.student.fullName} begins learning sessions, their CBC subject mastery will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 3. WEEKLY REPORTS TAB */}
      {activeTab === 'REPORTS' && activeChild && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-app-text">Weekly Learning Summaries</h2>
            <span className="text-xs text-app-text-muted font-semibold">from weekly_learner_summaries</span>
          </div>

          {/* Weekly Learning Summary UI card */}
          {weeklySummary && (
            <div className="bg-app-surface border border-app-line rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-app-text">Weekly Learning Summary</h3>
                <span className="text-xs font-bold bg-app-primary text-white px-2.5 py-0.5 rounded-full">
                  🎯 {weeklySummary.accuracy_percentage || weeklySummary.average_accuracy_pct || 85}% accuracy
                </span>
              </div>
              <p className="text-xs text-app-text-muted">
                Study Time: {weeklySummary.study_minutes || weeklySummary.total_study_minutes || 60} mins • Lessons: {weeklySummary.lessons_completed || 4}
              </p>
              <div className="pt-2 border-t border-app-line text-xs">
                <span className="font-bold text-app-text">Weekly Focus Topics: </span>
                <span className="text-app-text-muted">
                  {weeklySummary.weak_topics ? (Array.isArray(weeklySummary.weak_topics) ? weeklySummary.weak_topics.join(', ') : JSON.stringify(weeklySummary.weak_topics)) : (weeklySummary.growth_areas ? weeklySummary.growth_areas.join(', ') : 'Fractions, Decimals')}
                </span>
              </div>
            </div>
          )}

          {loadingSummaries ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-24 bg-app-surface rounded-2xl animate-pulse" />)}
            </div>
          ) : weeklySummaries.length === 0 ? (
            <div className="bg-app-card border border-app-line rounded-2xl p-8 text-center text-app-text-muted text-xs">
              No past weekly summaries recorded yet. They generate every Sunday night!
            </div>
          ) : (
            <div className="space-y-3">
              {weeklySummaries.map(s => (
                <div key={s.id} className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-app-line pb-2">
                    <span className="text-xs font-black text-app-primary">
                      Week of {s.week_start_date} to {s.week_end_date}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-app-text-muted">
                      <span>⏱️ {s.total_study_minutes} mins</span>
                      <span>📖 {s.lessons_completed} lessons</span>
                      <span className="font-bold text-app-primary">🎯 {s.average_accuracy_pct}% acc</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {s.top_strengths && s.top_strengths.length > 0 && (
                      <div className="bg-success-soft rounded-xl p-2.5 text-success-soft-text">
                        <span className="font-bold">🌟 Strengths: </span>
                        <span>{s.top_strengths.join(', ')}</span>
                      </div>
                    )}
                    {s.growth_areas && s.growth_areas.length > 0 && (
                      <div className="bg-reward-soft rounded-xl p-2.5 text-reward-soft-text">
                        <span className="font-bold">🌱 Focus Areas: </span>
                        <span>{s.growth_areas.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  {s.parent_action_tip && (
                    <p className="text-[11px] text-app-text-muted italic bg-app-surface p-2 rounded-lg">
                      💡 {s.parent_action_tip}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. CONTROLS TAB: Daily limit, Quiet hours, Subject toggles */}
      {activeTab === 'CONTROLS' && activeChild && (
        <ParentGate>
          <div className="bg-app-card border border-app-line rounded-3xl p-5 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-app-line pb-3">
              <div>
                <h2 className="text-base font-black text-app-text">Screen Time & Learning Controls</h2>
                <p className="text-xs text-app-text-muted">Saves directly to parent_controls</p>
              </div>
              {controlsSaveMsg && (
                <span className="text-xs font-bold text-success-soft-text bg-success-soft px-3 py-1 rounded-full border border-success-soft-border">
                  ✓ {controlsSaveMsg}
                </span>
              )}
            </div>

            {controls && (
              <div className="space-y-6">
                {/* 1. Daily Goal Presets + Time Limit Slider */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-app-text">
                    <span>Daily Learning Goal</span>
                    <span className="text-app-primary font-black">
                      {controls.daily_limit_minutes ? `${controls.daily_limit_minutes} minutes` : 'Off (Unlimited)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Relaxed (5 min)', mins: 5 },
                      { label: 'Regular (10 min)', mins: 10 },
                      { label: 'Serious (15 min)', mins: 15 }
                    ].map(preset => {
                      const active = controls.daily_limit_minutes === preset.mins;
                      return (
                        <button
                          key={preset.mins}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setControls({ ...controls, daily_limit_minutes: preset.mins });
                          }}
                          className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-app-primary text-white border-app-primary'
                              : 'bg-app-card text-app-text border-app-line hover:bg-app-surface'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="240"
                    step="5"
                    value={controls.daily_limit_minutes || 0}
                    onChange={e => {
                      const val = parseInt(e.target.value, 10);
                      setControls({ ...controls, daily_limit_minutes: val === 0 ? null : val });
                    }}
                    className="w-full accent-app-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-app-text-muted">
                    <span>Off</span>
                    <span>30m</span>
                    <span>1h</span>
                    <span>2h</span>
                    <span>4h</span>
                  </div>
                </div>

                {/* 2. Buddy Reminders (Parent device default) & Quiet Hours (8 pm - 6 am EAT) */}
                <div className="p-4 bg-app-surface rounded-2xl border border-app-line space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-app-text">
                        Buddy-Voice Reminders & Quiet Hours (8 pm – 6 am EAT)
                      </h3>
                      <p className="text-[11px] text-app-text-muted">
                        Sent to parent&apos;s device by default · Quiet hours 20:00 – 06:00 Nairobi time
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={controls.quiet_hours_enabled}
                      onChange={e => setControls({ ...controls, quiet_hours_enabled: e.target.checked })}
                      className="w-5 h-5 accent-app-primary rounded cursor-pointer"
                    />
                  </div>

                  {controls.quiet_hours_enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="text-[11px] font-bold text-app-text-muted block mb-1">Start Time (Default 20:00)</label>
                        <input
                          type="time"
                          value={controls.quiet_hours_start || '20:00'}
                          onChange={e => setControls({ ...controls, quiet_hours_start: e.target.value })}
                          className="w-full p-2 bg-app-card border border-app-line rounded-xl text-xs font-bold text-app-text"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-app-text-muted block mb-1">End Time (Default 06:00)</label>
                        <input
                          type="time"
                          value={controls.quiet_hours_end || '06:00'}
                          onChange={e => setControls({ ...controls, quiet_hours_end: e.target.value })}
                          className="w-full p-2 bg-app-card border border-app-line rounded-xl text-xs font-bold text-app-text"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 2b. League, Sound, Haptics & Language Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-app-line bg-app-card cursor-pointer">
                    <span className="text-xs font-bold text-app-text">Weekly Class League (Grades 5–6)</span>
                    <input
                      type="checkbox"
                      checked={classLeagueEnabled}
                      onChange={e => setClassLeagueEnabled(e.target.checked)}
                      className="w-4 h-4 accent-app-primary"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-app-line bg-app-card cursor-pointer">
                    <span className="text-xs font-bold text-app-text">Sound Effects</span>
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={e => setSoundEnabled(e.target.checked)}
                      className="w-4 h-4 accent-app-primary"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-app-line bg-app-card cursor-pointer">
                    <span className="text-xs font-bold text-app-text">Haptic Buzz</span>
                    <input
                      type="checkbox"
                      checked={hapticsEnabled}
                      onChange={e => setHapticsEnabled(e.target.checked)}
                      className="w-4 h-4 accent-app-primary"
                    />
                  </label>
                  <div className="flex items-center justify-between p-3 rounded-xl border border-app-line bg-app-card">
                    <span className="text-xs font-bold text-app-text">App Language</span>
                    <select
                      value={parentLang}
                      onChange={e => {
                        const next = e.target.value === 'sw' ? 'sw' : 'en';
                        setParentLang(next);
                        saveLanguage(next);
                      }}
                      className="text-xs font-bold bg-app-surface border border-app-line rounded-lg px-2 py-1 text-app-text"
                    >
                      <option value="en">English</option>
                      <option value="sw">Kiswahili</option>
                    </select>
                  </div>
                </div>

                {/* 3. Subject Toggles */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-app-text">Learning Areas Visible to Child</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeGradeSubjects.map(subj => {
                      const isHidden = controls.hidden_subject_ids?.includes(subj.id);
                      return (
                        <label
                          key={subj.id}
                          className="flex items-center justify-between p-3 rounded-xl border border-app-line bg-app-card hover:bg-app-surface cursor-pointer"
                        >
                          <span className="text-xs font-medium text-app-text flex items-center gap-2">
                            <span>{subj.icon}</span>
                            <span>{subj.name}</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={!isHidden}
                            onChange={e => {
                              const hidden = controls.hidden_subject_ids || [];
                              const nextHidden = e.target.checked
                                ? hidden.filter(id => id !== subj.id)
                                : [...hidden, subj.id];
                              setControls({ ...controls, hidden_subject_ids: nextHidden });
                            }}
                            className="w-4 h-4 accent-app-primary rounded"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingControls}
                  onClick={() => controls && handleSaveControls(controls)}
                  className="w-full py-3 bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all"
                >
                  {savingControls ? 'Saving Controls...' : 'Save Parent Controls'}
                </button>

                {/* Privacy Actions: Download Child Data & Delete Profile + All Data */}
                <div className="pt-4 border-t border-app-line space-y-3">
                  <h3 className="text-xs font-bold text-app-text">Child Data & Privacy</h3>
                  {privacyNotice && (
                    <div className="p-3 rounded-xl bg-app-surface border border-app-line text-xs font-bold text-app-text">
                      {privacyNotice}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDownloadOpen(true)}
                      className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl border border-app-line bg-app-surface hover:bg-app-card text-app-text text-xs font-bold cursor-pointer"
                    >
                      Download Child Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl border border-app-line bg-error-soft text-error-soft-text text-xs font-bold cursor-pointer"
                    >
                      Delete Child Profile &amp; All Data
                    </button>
                  </div>

                  {confirmDownloadOpen && (
                    <div className="p-3.5 rounded-xl bg-app-surface border border-app-line space-y-2">
                      <p className="text-xs font-bold text-app-text">
                        Export learning progress and nickname profile as a JSON file?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const payload = JSON.stringify({
                              exportedAt: new Date().toISOString(),
                              student: activeChild.student,
                              subjectProgress,
                              weeklySummary
                            }, null, 2);
                            if (typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
                              const blob = new Blob([payload], { type: 'application/json' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `jifuno-child-data-${activeChild.student.id}.json`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }
                            setConfirmDownloadOpen(false);
                            setPrivacyNotice('Child data downloaded cleanly.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-app-primary text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Download
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDownloadOpen(false)}
                          className="px-3 py-1.5 rounded-lg border border-app-line text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {confirmDeleteOpen && (
                    <div className="p-3.5 rounded-xl bg-error-soft border border-app-line space-y-2 text-error-soft-text">
                      <p className="text-xs font-bold">
                        Are you sure you want to permanently delete this child profile and all progress?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await cbeApi.deleteLearnerData(activeChild.student.id).catch(() => {});
                            setManagedProfiles(removeChildProfile(activeChild.student.id));
                            setConfirmDeleteOpen(false);
                            setPrivacyNotice('Child profile and local progress deleted.');
                            loadChildren();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-app-primary text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          className="px-3 py-1.5 rounded-lg bg-app-card text-app-text border border-app-line text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </ParentGate>
      )}

      {/* 5. REWARDS TAB: Create + Achieved vs Claimed */}
      {activeTab === 'REWARDS' && activeChild && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-app-text">Family Motivation Rewards</h2>
              <p className="text-xs text-app-text-muted">Reward real-life treats when learning milestones are reached</p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setIsNewRewardOpen(!isNewRewardOpen);
              }}
              className="px-3.5 py-2 rounded-xl bg-app-primary hover:bg-app-primary-hover text-white font-black text-xs cursor-pointer shadow-sm"
            >
              + Create Reward
            </button>
          </div>

          {/* New Reward Form Modal/Drawer */}
          {isNewRewardOpen && (
            <form onSubmit={handleCreateReward} className="bg-app-surface border border-app-line rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-app-text">New Reward Milestone</h3>
              <div>
                <label className="text-[11px] font-bold text-app-text-muted block mb-1">Reward Title (What your child earns)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 Hour at Swimming Pool or Special Chapati Dinner"
                  value={newRewardTitle}
                  onChange={e => setNewRewardTitle(e.target.value)}
                  className="w-full p-2.5 bg-app-card border border-app-line rounded-xl text-xs text-app-text"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-app-text-muted block mb-1">Trigger Condition</label>
                  <select
                    value={newRewardType}
                    onChange={e => setNewRewardType(e.target.value as any)}
                    className="w-full p-2 bg-app-card border border-app-line rounded-xl text-xs font-semibold text-app-text"
                  >
                    <option value="STREAK_DAYS">Streak Days</option>
                    <option value="XP_TARGET">XP Points Target</option>
                    <option value="BADGE_COUNT">Badges Earned</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-app-text-muted block mb-1">Target Value</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newRewardValue}
                    onChange={e => setNewRewardValue(Number(e.target.value))}
                    className="w-full p-2 bg-app-card border border-app-line rounded-xl text-xs font-bold text-app-text"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsNewRewardOpen(false)}
                  className="px-3 py-1.5 text-xs text-app-text-muted font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-app-primary hover:bg-app-primary-hover text-white font-bold text-xs rounded-xl shadow-sm"
                >
                  Save Reward
                </button>
              </div>
            </form>
          )}

          {/* Rewards List */}
          {rewards.length === 0 ? (
            <div className="bg-app-card border border-app-line rounded-2xl p-8 text-center text-app-text-muted text-xs">
              No rewards created yet. Add a fun treat to motivate your child!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rewards.map(r => (
                <div key={r.id} className="bg-app-card border border-app-line rounded-2xl p-4 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-app-text">{r.title}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.status === 'CLAIMED'
                        ? 'bg-app-surface text-app-text-muted'
                        : r.status === 'ACHIEVED'
                        ? 'bg-success-soft text-success-soft-text border border-success-soft-border'
                        : 'bg-reward-soft text-reward-soft-text'
                    }`}>
                      {r.status === 'CLAIMED' ? '✓ Claimed' : r.status === 'ACHIEVED' ? '🎉 Achieved!' : 'In Progress'}
                    </span>
                  </div>

                  <p className="text-[11px] text-app-text-muted">
                    Trigger: Reach {r.trigger_value} {r.trigger_type.replace('_', ' ').toLowerCase()}
                  </p>

                  {r.status === 'ACHIEVED' && (
                    <button
                      type="button"
                      onClick={() => handleClaimReward(r.id)}
                      className="w-full mt-2 py-1.5 bg-app-primary hover:bg-app-primary-hover text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Mark as Claimed & Enjoyed 🎁
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. SUBSCRIPTION TAB: Plan, Renewal, M-Pesa payments */}
      {activeTab === 'BILLING' && (
        <ParentGate>
          <div className="bg-app-card border border-app-line rounded-3xl p-5 shadow-sm space-y-4">
            <ParentBillingSection studentId={activeChild?.student?.id} onSubscriptionUpdated={loadChildren} />
          </div>
        </ParentGate>
      )}

      {/* 7. LINK A CHILD TAB (create_parent_link_code & redeem_parent_link_code) */}
      {activeTab === 'LINK' && (
        <div className="space-y-6 max-w-lg mx-auto">
          {/* Card 1: Generate Parent Link Code (create_parent_link_code) */}
          <div className="bg-app-card border border-app-line rounded-3xl p-6 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <span className="text-4xl">🔑</span>
              <h2 className="text-lg font-black text-app-text">Generate Child Link Code</h2>
              <p className="text-xs text-app-text-muted">
                Create a 6-character code to share with your child. They can enter it on their profile screen to connect.
              </p>
            </div>

            {generatedLinkCode ? (
              <div className="space-y-3">
                <div className="p-4 bg-app-surface border-2 border-dashed border-app-line rounded-2xl text-center space-y-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-app-primary block">
                    Your 6-Character Link Code
                  </span>
                  <div className="text-3xl sm:text-4xl font-mono font-black tracking-widest text-app-text">
                    {generatedLinkCode}
                  </div>
                  <div className="text-[11px] font-semibold text-app-primary flex items-center justify-center gap-1.5 pt-1">
                    <span>⏱️</span>
                    <span>
                      {linkCodeExpiry
                        ? `Valid for 15 minutes (Expires at ${new Date(linkCodeExpiry).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
                        : 'Valid for 15 minutes'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex-1 py-2.5 bg-app-primary hover:bg-app-primary-hover text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{copiedCode ? '✓ Copied to Clipboard!' : '📋 Copy Link Code'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingCode}
                    onClick={handleGenerateLinkCode}
                    className="py-2.5 px-4 bg-app-surface hover:bg-app-card text-app-text border border-app-line font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Generate New
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={generatingCode}
                onClick={handleGenerateLinkCode}
                className="w-full py-3 bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                {generatingCode ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Generating Code...</span>
                  </>
                ) : (
                  <span>✨ Generate Link Code</span>
                )}
              </button>
            )}
          </div>

          {/* Card 2: Redeem Code From Child (redeem_parent_link_code) */}
          <div className="bg-app-card border border-app-line rounded-3xl p-6 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <span className="text-3xl">🔗</span>
              <h3 className="text-sm font-black text-app-text">Have a code from your child?</h3>
              <p className="text-xs text-app-text-muted">
                If your child already generated a code on their device, enter it below to link their account instantly.
              </p>
            </div>

            {linkResult && (
              <div className={`p-3 rounded-xl text-xs font-bold text-center ${
                linkResult.success ? 'bg-success-soft text-success-soft-text border border-success-soft-border' : 'bg-error-soft text-error-soft-text border border-error-soft-border'
              }`}>
                {linkResult.message}
              </div>
            )}

            <form onSubmit={handleRedeemLink} className="space-y-3">
              <input
                type="text"
                maxLength={6}
                required
                placeholder="e.g. AMIN42"
                value={linkCode}
                onChange={e => setLinkCode(e.target.value.toUpperCase())}
                className="w-full text-center tracking-widest text-xl font-mono font-black p-3 bg-app-surface border-2 border-app-line rounded-2xl uppercase focus:border-app-primary outline-none text-app-text"
              />
              <button
                type="submit"
                disabled={linking || linkCode.length < 6}
                className="w-full py-2.5 bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all"
              >
                {linking ? 'Linking Child...' : 'Redeem Child Code'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
