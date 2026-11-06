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
import { StudentProfile } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { getAvatar } from '../../utils/avatars.js';
import { ParentBillingSection } from './ParentBillingSection.js';
import { ParentGate } from '../common/ParentGate.js';

export type ParentNavTab = 'HOME' | 'SUBJECTS' | 'REPORTS' | 'CONTROLS' | 'REWARDS' | 'BILLING' | 'LINK';

const SUBJECT_CATALOG = [
  { id: 'math-act-g4', name: 'Mathematics Activities', icon: '🔢', color: 'from-amber-400 to-amber-600' },
  { id: 'sci-tech-g4', name: 'Science & Technology', icon: '🔬', color: 'from-emerald-400 to-emerald-600' },
  { id: 'eng-lang-g4', name: 'English Language', icon: '📚', color: 'from-blue-400 to-blue-600' },
  { id: 'kisw-lang-g4', name: 'Kiswahili Lugha', icon: '🇰🇪', color: 'from-teal-400 to-teal-600' },
  { id: 'agri-nutri-g4', name: 'Agriculture & Nutrition', icon: '🌱', color: 'from-lime-400 to-lime-600' },
  { id: 'creative-arts-g4', name: 'Creative Arts & Sports', icon: '🎨', color: 'from-orange-400 to-orange-600' }
];

export interface ParentDashboardProps {
  onOpenLearnerMode?: (student: StudentProfile) => void;
}

export const ParentDashboard: React.FC<ParentDashboardProps> = ({ onOpenLearnerMode }) => {
  const [activeTab, setActiveTab] = useState<ParentNavTab>('HOME');
  const [children, setChildren] = useState<ParentChildData[]>([]);
  const [selectedChildIdx, setSelectedChildIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorNotice, setErrorNotice] = useState<ParentServiceError | null>(null);

  // Subject Progress (from parent_get_child_subject_progress RPC)
  const [subjectProgress, setSubjectProgress] = useState<ChildSubjectProgress[]>([]);
  const [loadingSubjectProgress, setLoadingSubjectProgress] = useState(false);

  // Summaries
  const [weeklySummaries, setWeeklySummaries] = useState<WeeklySummaryRecord[]>([]);
  const [weeklySummary, setWeeklySummary] = useState<any | null>(null);
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  // Controls
  const [controls, setControls] = useState<ParentControlsRecord | null>(null);
  const [savingControls, setSavingControls] = useState(false);
  const [controlsSaveMsg, setControlsSaveMsg] = useState<string | null>(null);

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
  const [updatingGrade, setUpdatingGrade] = useState(false);
  const [gradeUpdateMsg, setGradeUpdateMsg] = useState<string | null>(null);

  // Add Learner Profile directly (no child email required)
  const [newLearnerName, setNewLearnerName] = useState('');
  const [newLearnerGrade, setNewLearnerGrade] = useState('grade-4');
  const [newLearnerAvatar, setNewLearnerAvatar] = useState('🦁');
  const [newLearnerPin, setNewLearnerPin] = useState('');
  const [addingLearner, setAddingLearner] = useState(false);
  const [addLearnerMsg, setAddLearnerMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Change Learner 4-digit PIN
  const [isEditingPin, setIsEditingPin] = useState(false);
  const [updatedLearnerPin, setUpdatedLearnerPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinUpdateMsg, setPinUpdateMsg] = useState<string | null>(null);

  useEffect(() => {
    loadChildren();
  }, []);

  const activeChild = children[selectedChildIdx];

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
      setChildren(res.children || []);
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

  const handleUpdateChildGrade = async (newGradeId: string) => {
    if (!activeChild || activeChild.student.gradeId === newGradeId || updatingGrade) return;
    setUpdatingGrade(true);
    setGradeUpdateMsg(null);
    sound.playClick();
    try {
      const res = await cbeApi.updateChildGrade(activeChild.student.id, newGradeId);
      if (res.success || res.student) {
        sound.playCorrect();
        setChildren(prev => prev.map((c, i) => i === selectedChildIdx ? {
          ...c,
          student: { ...c.student, gradeId: newGradeId }
        } : c));
        setGradeUpdateMsg('Grade updated!');
        setTimeout(() => setGradeUpdateMsg(null), 3000);
      }
    } catch {
      sound.playIncorrect();
      setGradeUpdateMsg('Update failed');
      setTimeout(() => setGradeUpdateMsg(null), 3000);
    } finally {
      setUpdatingGrade(false);
    }
  };

  const handleCreateLearnerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLearnerMsg(null);
    const cleanName = newLearnerName.trim();
    if (!cleanName) {
      setAddLearnerMsg({ ok: false, text: "Please enter the learner's first name or nickname." });
      return;
    }
    const cleanPin = newLearnerPin.replace(/\D/g, '').trim();
    if (cleanPin.length !== 4) {
      setAddLearnerMsg({ ok: false, text: 'Please set a 4-digit Learner PIN (e.g. 1234).' });
      return;
    }

    setAddingLearner(true);
    sound.playClick();
    try {
      const created = await parentService.createLearnerProfile({
        fullName: cleanName,
        gradeId: newLearnerGrade,
        avatar: newLearnerAvatar,
        learnerPin: cleanPin
      });
      sound.playCorrect();
      const newEntry: ParentChildData = {
        student: created,
        masteries: [],
        recentSessions: [],
        totalStudyMinutes: 0
      };
      setChildren(prev => {
        const next = [...prev, newEntry];
        setSelectedChildIdx(next.length - 1);
        return next;
      });
      setNewLearnerName('');
      setNewLearnerPin('');
      setAddLearnerMsg({ ok: true, text: `${created.fullName} added to your family account!` });
    } catch (err: any) {
      sound.playIncorrect();
      setAddLearnerMsg({ ok: false, text: err?.message || 'Unable to add learner profile.' });
    } finally {
      setAddingLearner(false);
    }
  };

  const handleSaveLearnerPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    const cleanPin = updatedLearnerPin.replace(/\D/g, '').trim();
    if (cleanPin.length !== 4) {
      setPinUpdateMsg('PIN must be 4 digits');
      return;
    }
    setSavingPin(true);
    setPinUpdateMsg(null);
    sound.playClick();
    try {
      await parentService.setLearnerPin(activeChild.student.id, cleanPin);
      sound.playCorrect();
      setChildren(prev =>
        prev.map((c, idx) =>
          idx === selectedChildIdx
            ? { ...c, student: { ...c.student, hasLearnerPin: true } }
            : c
        )
      );
      setPinUpdateMsg('Learner PIN updated!');
      setUpdatedLearnerPin('');
      setIsEditingPin(false);
      setTimeout(() => setPinUpdateMsg(null), 3000);
    } catch (err: any) {
      sound.playIncorrect();
      setPinUpdateMsg(err?.message || 'Failed to update PIN');
    } finally {
      setSavingPin(false);
    }
  };

  // Skeletons
  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto p-4 space-y-6">
        <div className="h-16 bg-emerald-100 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-28 bg-amber-50 rounded-2xl animate-pulse border border-amber-200/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 pb-16 font-sans text-slate-800">
      {/* 42501 Access Denied Banner or Friendly Notice */}
      {errorNotice && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
          errorNotice.isAccessDenied ? 'bg-amber-100 text-amber-900 border-2 border-amber-300' : 'bg-rose-100 text-rose-900 border border-rose-300'
        }`}>
          <div className="flex items-center gap-2">
            <span>{errorNotice.isAccessDenied ? '🛡️' : '⚠️'}</span>
            <span>{errorNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorNotice(null)}
            className="text-slate-500 hover:text-slate-800 text-lg leading-none cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Header & Child Switcher (Green & Gold Kenyan Brand) */}
      <div className="bg-white border-2 border-emerald-500/20 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-amber-400 flex items-center justify-center text-2xl shadow-md">
              👨‍👩‍👧
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900">Jifuno Parent Portal</h1>
                <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-2 py-0.5 rounded-full border border-amber-300">
                  CBC GRADES 3-6
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Simple, transparent CBE insights for Kenyan parents
              </p>
            </div>
          </div>

          {/* Child Switcher Pills */}
          {children.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto p-1 bg-slate-100 rounded-2xl">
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
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{getAvatar(c.student.avatar).emoji}</span>
                  <span>{c.student.fullName.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Tabs (Mobile-first light pill bar) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-slate-100">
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
                  ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
        <div className="bg-white border-2 border-dashed border-amber-300 rounded-3xl p-10 text-center space-y-4">
          <div className="text-5xl">🧒</div>
          <h2 className="text-lg font-black text-slate-800">No Child Linked Yet</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Connect your child's Jifuno account to view their real CBC progress, set daily screen time limits, and create family rewards!
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('LINK')}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-md"
          >
            Link a Child Now 🔗
          </button>
        </div>
      )}

      {/* 1. HOME TAB: Big Number Cards (Under 10 Seconds) */}
      {activeTab === 'HOME' && activeChild && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-500/10 via-amber-500/10 to-transparent p-4 rounded-2xl border border-emerald-500/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">Learner Overview</span>
              <h2 className="text-base font-black text-slate-900">{activeChild.student.fullName}</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <label htmlFor="child-grade-select" className="text-[10px] font-bold text-slate-500 uppercase">Change Grade</label>
                <select
                  id="child-grade-select"
                  value={activeChild.student.gradeId}
                  disabled={updatingGrade}
                  onChange={(e) => handleUpdateChildGrade(e.target.value)}
                  className="text-xs font-bold bg-white text-slate-800 border border-emerald-200 rounded-lg px-2 py-1 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer disabled:opacity-50"
                >
                  <option value="grade-3">Grade 3</option>
                  <option value="grade-4">Grade 4</option>
                  <option value="grade-5">Grade 5</option>
                  <option value="grade-6">Grade 6</option>
                </select>
                {gradeUpdateMsg && (
                  <span className="text-[10px] text-emerald-600 font-bold mt-0.5">{gradeUpdateMsg}</span>
                )}
              </div>

              {/* Change Learner PIN button */}
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Learner PIN</span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsEditingPin(!isEditingPin);
                    setPinUpdateMsg(null);
                  }}
                  className="text-xs font-bold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg px-2.5 py-1 shadow-sm cursor-pointer"
                >
                  🔒 Change PIN
                </button>
                {pinUpdateMsg && (
                  <span className="text-[10px] text-emerald-600 font-bold mt-0.5">{pinUpdateMsg}</span>
                )}
              </div>

              {onOpenLearnerMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenLearnerMode(activeChild.student);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                >
                  ▶️ Learner View
                </button>
              )}

              <span className="text-2xl">{getAvatar(activeChild.student.avatar).emoji}</span>
            </div>
          </div>

          {isEditingPin && (
            <form
              onSubmit={handleSaveLearnerPin}
              className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <h3 className="text-xs font-extrabold text-slate-900">
                  Update 4-Digit Learner PIN for {activeChild.student.fullName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Your child uses this 4-digit PIN to select their avatar. Saving a new PIN also unlocks their profile.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={updatedLearnerPin}
                  onChange={e => setUpdatedLearnerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit PIN"
                  className="w-28 px-3 py-1.5 rounded-xl border border-slate-300 text-center font-mono tracking-widest text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="submit"
                  disabled={savingPin || updatedLearnerPin.length !== 4}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingPin ? 'Saving...' : 'Save PIN'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {/* 1. Minutes */}
            <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">This Week</span>
              <div className="text-3xl font-black text-emerald-600 my-1">{activeChild.totalStudyMinutes}m</div>
              <span className="text-[11px] font-medium text-slate-600">Learning Time</span>
            </div>

            {/* 2. Lessons */}
            <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Quests</span>
              <div className="text-3xl font-black text-amber-500 my-1">
                {activeChild.student.completedMissionIds?.length || activeChild.recentSessions?.length || (subjectProgress.length > 0 ? subjectProgress.length : 0)}
              </div>
              <span className="text-[11px] font-medium text-slate-600">Lessons Done</span>
            </div>

            {/* 3. Accuracy */}
            <div className="bg-white border border-teal-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Accuracy</span>
              <div className="text-3xl font-black text-teal-600 my-1">
                {subjectProgress.length > 0
                  ? `${Math.round(subjectProgress.reduce((sum, s) => sum + s.progressPct, 0) / subjectProgress.length)}%`
                  : weeklySummary?.accuracy_percentage
                    ? `${weeklySummary.accuracy_percentage}%`
                    : weeklySummary?.average_accuracy_pct
                      ? `${weeklySummary.average_accuracy_pct}%`
                      : '0%'}
              </div>
              <span className="text-[11px] font-medium text-slate-600">Concept Mastery</span>
            </div>

            {/* 4. Streak */}
            <div className="bg-white border border-orange-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Streak</span>
              <div className="text-3xl font-black text-orange-500 my-1">🔥 {activeChild.student.streakDays}</div>
              <span className="text-[11px] font-medium text-slate-600">Days Active</span>
            </div>

            {/* 5. XP */}
            <div className="bg-white border border-yellow-100 rounded-2xl p-4 shadow-sm text-center col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Points</span>
              <div className="text-3xl font-black text-amber-600 my-1">⭐ {activeChild.student.xp}</div>
              <span className="text-[11px] font-medium text-slate-600">Total XP</span>
            </div>
          </div>

          {/* Plain Language Weekly Insight Card */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <span className="text-2xl mt-0.5">💡</span>
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-amber-900">Parenting CBC Tip for this Week</h3>
              <p className="text-xs text-amber-800 leading-relaxed">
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
            <h2 className="text-base font-black text-slate-900">Subject Competency Progress</h2>
            <span className="text-xs text-slate-500 font-semibold">CBC Curriculum Aligned</span>
          </div>

          {loadingSubjectProgress ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : subjectProgress.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {subjectProgress.map((subj) => (
                <div key={subj.subjectId} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{subj.icon || '📚'}</span>
                      <span className="text-xs font-bold text-slate-800">{subj.subjectName}</span>
                    </div>
                    <span className={`text-xs font-black ${subj.needsPractice ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {subj.progressPct}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${subj.needsPractice ? 'bg-gradient-to-r from-amber-400 to-amber-600' : 'bg-gradient-to-r from-emerald-400 to-emerald-600'}`}
                      style={{ width: `${Math.min(100, Math.max(0, subj.progressPct))}%` }}
                    />
                  </div>

                  {/* Needs Practice Tip */}
                  {subj.needsPractice && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-start gap-2 text-rose-900">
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
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <span className="text-3xl">📚</span>
              <p className="text-xs font-bold text-slate-700">No subject progress recorded yet.</p>
              <p className="text-[11px] text-slate-400">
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
            <h2 className="text-base font-black text-slate-900">Weekly Learning Summaries</h2>
            <span className="text-xs text-slate-500 font-semibold">from weekly_learner_summaries</span>
          </div>

          {/* Weekly Learning Summary UI card */}
          {weeklySummary && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-emerald-950">Weekly Learning Summary</h3>
                <span className="text-xs font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                  🎯 {weeklySummary.accuracy_percentage || weeklySummary.average_accuracy_pct || 85}% accuracy
                </span>
              </div>
              <p className="text-xs text-emerald-800">
                Study Time: {weeklySummary.study_minutes || weeklySummary.total_study_minutes || 60} mins • Lessons: {weeklySummary.lessons_completed || 4}
              </p>
              <div className="pt-2 border-t border-emerald-200/60 text-xs">
                <span className="font-bold text-emerald-900">Weekly Focus Topics: </span>
                <span className="text-emerald-800">
                  {weeklySummary.weak_topics ? (Array.isArray(weeklySummary.weak_topics) ? weeklySummary.weak_topics.join(', ') : JSON.stringify(weeklySummary.weak_topics)) : (weeklySummary.growth_areas ? weeklySummary.growth_areas.join(', ') : 'Fractions, Decimals')}
                </span>
              </div>
            </div>
          )}

          {loadingSummaries ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />)}
            </div>
          ) : weeklySummaries.length === 0 ? (
            <div className="bg-white border rounded-2xl p-8 text-center text-slate-500 text-xs">
              No past weekly summaries recorded yet. They generate every Sunday night!
            </div>
          ) : (
            <div className="space-y-3">
              {weeklySummaries.map(s => (
                <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-emerald-800">
                      Week of {s.week_start_date} to {s.week_end_date}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span>⏱️ {s.total_study_minutes} mins</span>
                      <span>📖 {s.lessons_completed} lessons</span>
                      <span className="font-bold text-emerald-600">🎯 {s.average_accuracy_pct}% acc</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {s.top_strengths && s.top_strengths.length > 0 && (
                      <div className="bg-emerald-50 rounded-xl p-2.5 text-emerald-900">
                        <span className="font-bold">🌟 Strengths: </span>
                        <span>{s.top_strengths.join(', ')}</span>
                      </div>
                    )}
                    {s.growth_areas && s.growth_areas.length > 0 && (
                      <div className="bg-amber-50 rounded-xl p-2.5 text-amber-900">
                        <span className="font-bold">🌱 Focus Areas: </span>
                        <span>{s.growth_areas.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  {s.parent_action_tip && (
                    <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2 rounded-lg">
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
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900">Screen Time & Learning Controls</h2>
                <p className="text-xs text-slate-500">Saves directly to parent_controls</p>
              </div>
              {controlsSaveMsg && (
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  ✓ {controlsSaveMsg}
                </span>
              )}
            </div>

            {controls && (
              <div className="space-y-6">
                {/* 1. Daily Limit Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>Daily Learning Time Limit</span>
                    <span className="text-emerald-600 font-black">
                      {controls.daily_limit_minutes ? `${controls.daily_limit_minutes} minutes` : 'Off (Unlimited)'}
                    </span>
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
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Off</span>
                    <span>30m</span>
                    <span>1h</span>
                    <span>2h</span>
                    <span>4h</span>
                  </div>
                </div>

                {/* 2. Quiet Hours (Crosses midnight e.g. 21:00 to 06:00) */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800">Quiet Hours (Bedtime Lock)</h3>
                      <p className="text-[11px] text-slate-500">Jifuno will gently lock during these hours</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={controls.quiet_hours_enabled}
                      onChange={e => setControls({ ...controls, quiet_hours_enabled: e.target.checked })}
                      className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  {controls.quiet_hours_enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Start Time</label>
                        <input
                          type="time"
                          value={controls.quiet_hours_start || '21:00'}
                          onChange={e => setControls({ ...controls, quiet_hours_start: e.target.value })}
                          className="w-full p-2 border border-slate-300 rounded-xl text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">End Time</label>
                        <input
                          type="time"
                          value={controls.quiet_hours_end || '06:00'}
                          onChange={e => setControls({ ...controls, quiet_hours_end: e.target.value })}
                          className="w-full p-2 border border-slate-300 rounded-xl text-xs font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Subject Toggles */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-800">Learning Areas Visible to Child</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUBJECT_CATALOG.map(subj => {
                      const isHidden = controls.hidden_subject_ids?.includes(subj.id);
                      return (
                        <label
                          key={subj.id}
                          className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                        >
                          <span className="text-xs font-medium text-slate-700 flex items-center gap-2">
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
                            className="w-4 h-4 accent-emerald-600 rounded"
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
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all"
                >
                  {savingControls ? 'Saving Controls...' : 'Save Parent Controls'}
                </button>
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
              <h2 className="text-base font-black text-slate-900">Family Motivation Rewards</h2>
              <p className="text-xs text-slate-500">Reward real-life treats when learning milestones are reached</p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setIsNewRewardOpen(!isNewRewardOpen);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer shadow-sm"
            >
              + Create Reward
            </button>
          </div>

          {/* New Reward Form Modal/Drawer */}
          {isNewRewardOpen && (
            <form onSubmit={handleCreateReward} className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-amber-900">New Reward Milestone</h3>
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Reward Title (What your child earns)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 Hour at Swimming Pool or Special Chapati Dinner"
                  value={newRewardTitle}
                  onChange={e => setNewRewardTitle(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Trigger Condition</label>
                  <select
                    value={newRewardType}
                    onChange={e => setNewRewardType(e.target.value as any)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="STREAK_DAYS">Streak Days</option>
                    <option value="XP_TARGET">XP Points Target</option>
                    <option value="BADGE_COUNT">Badges Earned</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Target Value</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newRewardValue}
                    onChange={e => setNewRewardValue(Number(e.target.value))}
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsNewRewardOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm"
                >
                  Save Reward
                </button>
              </div>
            </form>
          )}

          {/* Rewards List */}
          {rewards.length === 0 ? (
            <div className="bg-white border rounded-2xl p-8 text-center text-slate-500 text-xs">
              No rewards created yet. Add a fun treat to motivate your child!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rewards.map(r => (
                <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">{r.title}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.status === 'CLAIMED'
                        ? 'bg-slate-100 text-slate-500'
                        : r.status === 'ACHIEVED'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.status === 'CLAIMED' ? '✓ Claimed' : r.status === 'ACHIEVED' ? '🎉 Achieved!' : 'In Progress'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Trigger: Reach {r.trigger_value} {r.trigger_type.replace('_', ' ').toLowerCase()}
                  </p>

                  {r.status === 'ACHIEVED' && (
                    <button
                      type="button"
                      onClick={() => handleClaimReward(r.id)}
                      className="w-full mt-2 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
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
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
            <ParentBillingSection studentId={activeChild?.student?.id} onSubscriptionUpdated={loadChildren} />
          </div>
        </ParentGate>
      )}

      {/* 7. ADD OR LINK A CHILD TAB */}
      {activeTab === 'LINK' && (
        <div className="space-y-6 max-w-lg mx-auto">
          {/* Card 0: Add New Learner Profile Directly (No child email needed) */}
          <div className="bg-white border-2 border-emerald-500/30 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <span className="text-4xl">🦁</span>
              <h2 className="text-lg font-black text-slate-900">Add Child Learner Profile</h2>
              <p className="text-xs text-slate-500">
                Create an independent learning profile under your parent account. No child email address is required.
              </p>
            </div>

            {addLearnerMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-bold text-center ${
                  addLearnerMsg.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {addLearnerMsg.text}
              </div>
            )}

            <form onSubmit={handleCreateLearnerProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Child&apos;s First Name or Nickname
                </label>
                <input
                  type="text"
                  required
                  value={newLearnerName}
                  onChange={e => setNewLearnerName(e.target.value)}
                  placeholder="e.g. Baraka or Wanjiku"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    CBC Grade
                  </label>
                  <select
                    value={newLearnerGrade}
                    onChange={e => setNewLearnerGrade(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold text-slate-900 focus:border-emerald-600 outline-none"
                  >
                    <option value="grade-3">Grade 3</option>
                    <option value="grade-4">Grade 4</option>
                    <option value="grade-5">Grade 5</option>
                    <option value="grade-6">Grade 6</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4-Digit Learner PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={newLearnerPin}
                    onChange={e => setNewLearnerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="e.g. 1234"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono tracking-widest text-slate-900 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Avatar
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {['🦁', '🐆', '🐘', '🦒', '🦓', '🦉'].map(em => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNewLearnerAvatar(em)}
                      className={`py-2 rounded-xl text-xl border ${
                        newLearnerAvatar === em
                          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={addingLearner}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all"
              >
                {addingLearner ? 'Creating Learner Profile...' : '+ Create Learner Profile'}
              </button>
            </form>
          </div>

          {/* Card 1: Generate Parent Link Code (create_parent_link_code) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <span className="text-4xl">🔑</span>
              <h2 className="text-lg font-black text-slate-900">Generate Child Link Code</h2>
              <p className="text-xs text-slate-500">
                Create a 6-character code to share with your child. They can enter it on their profile screen to connect.
              </p>
            </div>

            {generatedLinkCode ? (
              <div className="space-y-3">
                <div className="p-4 bg-emerald-50 border-2 border-dashed border-emerald-400 rounded-2xl text-center space-y-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 block">
                    Your 6-Character Link Code
                  </span>
                  <div className="text-3xl sm:text-4xl font-mono font-black tracking-widest text-emerald-950">
                    {generatedLinkCode}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1.5 pt-1">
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
                    className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{copiedCode ? '✓ Copied to Clipboard!' : '📋 Copy Link Code'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingCode}
                    onClick={handleGenerateLinkCode}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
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
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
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
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="text-center space-y-1">
              <span className="text-3xl">🔗</span>
              <h3 className="text-sm font-black text-slate-900">Have a code from your child?</h3>
              <p className="text-xs text-slate-500">
                If your child already generated a code on their device, enter it below to link their account instantly.
              </p>
            </div>

            {linkResult && (
              <div className={`p-3 rounded-xl text-xs font-bold text-center ${
                linkResult.success ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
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
                className="w-full text-center tracking-widest text-xl font-mono font-black p-3 bg-slate-50 border-2 border-slate-300 rounded-2xl uppercase focus:border-emerald-500 outline-none"
              />
              <button
                type="submit"
                disabled={linking || linkCode.length < 6}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all"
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
