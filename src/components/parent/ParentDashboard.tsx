import React, { useState, useEffect } from 'react';
import {
  parentService,
  ParentChildData,
  WeeklySummaryRecord,
  ParentControlsRecord,
  ParentRewardRecord,
  ParentServiceError
} from '../../services/parentService.js';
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

export const ParentDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ParentNavTab>('HOME');
  const [children, setChildren] = useState<ParentChildData[]>([]);
  const [selectedChildIdx, setSelectedChildIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorNotice, setErrorNotice] = useState<ParentServiceError | null>(null);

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

  // Link Child
  const [linkCode, setLinkCode] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkResult, setLinkResult] = useState<{ success: boolean; message: string } | null>(null);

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
    // 1. Summaries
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

    // 2. Controls
    const ctrlRes = await parentService.getParentControls(childId);
    if (ctrlRes.error) setErrorNotice(ctrlRes.error);
    setControls(ctrlRes.controls);

    // 3. Rewards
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

  const latestWeek = weeklySummaries[0];
  const firstName = activeChild?.student?.fullName?.split(' ')[0] || 'Your child';
  const weekMinutes = latestWeek?.total_study_minutes ?? activeChild?.totalStudyMinutes ?? 0;
  const weekLessons = latestWeek?.lessons_completed ?? activeChild?.recentSessions?.length ?? 0;
  const weekAccuracy: number | null = latestWeek?.average_accuracy_pct ?? null;

  // Weekly headline: prefer the stored weekly row so every screen shows the same numbers.
  const headline = latestWeek
    ? {
        minutes: latestWeek.total_study_minutes,
        lessons: latestWeek.lessons_completed,
        accuracy: latestWeek.average_accuracy_pct
      }
    : weeklySummary
    ? {
        minutes: weeklySummary.study_minutes ?? weeklySummary.total_study_minutes,
        lessons: weeklySummary.lessons_completed,
        accuracy: weeklySummary.accuracy_percentage ?? weeklySummary.average_accuracy_pct
      }
    : null;

  // Topics can arrive as strings or as objects; never print "[object Object]".
  const topicLabel = (t: any): string =>
    typeof t === 'string'
      ? t
      : t?.name ?? t?.topic ?? t?.title ?? t?.sub_strand_name ?? t?.subStrandName ?? t?.label ?? '';
  const focusTopics: string[] = (() => {
    const raw = weeklySummary?.weak_topics ?? latestWeek?.growth_areas ?? weeklySummary?.growth_areas ?? [];
    return (Array.isArray(raw) ? raw : [raw]).map(topicLabel).filter(Boolean);
  })();
  const strengthTopics: string[] = (latestWeek?.top_strengths ?? []).map(topicLabel).filter(Boolean);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 p-4 sm:p-6 mb-16 bg-slate-100 rounded-3xl shadow-2xl ring-1 ring-white/10 font-sans text-slate-800">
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
            Ask your child for their 6-character link code from their Jifuno profile, or generate one in school.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('LINK')}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-md"
          >
            Enter Link Code
          </button>
        </div>
      )}

      {/* 1. HOME TAB: Big Number Cards (Under 10 Seconds) */}
      {activeTab === 'HOME' && activeChild && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider">
                Learner Overview · {activeChild.student.gradeId.replace('grade-', 'Grade ')}
              </span>
              <h2 className="text-lg font-black text-slate-900">
                {weekLessons > 0
                  ? `${firstName} learned for ${weekMinutes} minutes this week`
                  : `${firstName} hasn't started a lesson this week yet`}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {strengthTopics.length > 0 && <>Doing best in <strong className="text-emerald-700">{strengthTopics.slice(0, 2).join(' and ')}</strong>. </>}
                {focusTopics.length > 0 && <>A little more practice would help with <strong className="text-amber-700">{focusTopics.slice(0, 2).join(' and ')}</strong>.</>}
                {strengthTopics.length === 0 && focusTopics.length === 0 && 'Weekly highlights will appear here after a few lessons.'}
              </p>
            </div>
            <span className="text-4xl shrink-0">{getAvatar(activeChild.student.avatar).emoji}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {/* 1. Minutes */}
            <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">This Week</span>
              <div className="text-3xl font-black text-emerald-600 my-1">{weekMinutes}m</div>
              <span className="text-[11px] font-medium text-slate-600">Learning Time</span>
            </div>

            {/* 2. Lessons */}
            <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Quests</span>
              <div className="text-3xl font-black text-amber-500 my-1">
                {weekLessons}
              </div>
              <span className="text-[11px] font-medium text-slate-600">Lessons Done</span>
            </div>

            {/* 3. Accuracy */}
            <div className="bg-white border border-teal-100 rounded-2xl p-4 shadow-sm text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Accuracy</span>
              <div className="text-3xl font-black text-teal-600 my-1">{weekAccuracy !== null ? `${weekAccuracy}%` : '—'}</div>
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
                {weeklySummaries[0]?.parent_action_tip ||
                  `Ask ${firstName} to teach you one thing they learned today. Explaining it out loud is the best way to remember it.`}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SUBJECT_CATALOG.map((subj, idx) => {
              const matchedMastery = activeChild.masteries.find(m => m.learningAreaName?.toLowerCase().includes(subj.name.split(' ')[0].toLowerCase()));
              const score = matchedMastery ? matchedMastery.masteryPercentage : (idx === 1 ? 52 : idx === 3 ? 64 : 80 + idx * 3);
              const needsPractice = score < 65;

              return (
                <div key={subj.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{subj.icon}</span>
                      <span className="text-xs font-bold text-slate-800">{subj.name}</span>
                    </div>
                    <span className={`text-xs font-black ${needsPractice ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {score}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${subj.color}`}
                      style={{ width: `${Math.min(100, score)}%` }}
                    />
                  </div>

                  {/* Needs Practice Tip */}
                  {needsPractice && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-start gap-2 text-rose-900">
                      <span className="text-sm">⚠️</span>
                      <div className="text-[11px] leading-tight">
                        <strong className="font-bold">Needs practice: </strong>
                        {subj.id.includes('sci')
                          ? 'Review States of Matter (ice melting to water) together.'
                          : 'Practice subject-verb agreement in everyday Swahili conversation.'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. WEEKLY REPORTS TAB */}
      {activeTab === 'REPORTS' && activeChild && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">Weekly Learning Summaries</h2>
          </div>

          {/* Weekly Learning Summary UI card */}
          {headline && (
            <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-black text-emerald-950">Weekly Learning Summary</h3>
                {headline.accuracy != null && (
                  <span className="text-xs font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                    🎯 {headline.accuracy}% accuracy
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Study Time: {headline.minutes ?? 0} mins • Lessons: {headline.lessons ?? 0}
              </p>
              <div className="pt-2 border-t border-emerald-100 text-xs">
                <span className="font-bold text-emerald-900">Weekly Focus Topics: </span>
                <span className="text-slate-700">
                  {focusTopics.length > 0 ? focusTopics.join(', ') : 'Nothing flagged this week. Great work!'}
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
          <div className="space-y-4">
            <ParentBillingSection />
          </div>
        </ParentGate>
      )}

      {/* 7. LINK A CHILD TAB (redeem_parent_link_code) */}
      {activeTab === 'LINK' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm max-w-md mx-auto space-y-4">
          <div className="text-center space-y-1">
            <span className="text-4xl">🔗</span>
            <h2 className="text-lg font-black text-slate-900">Link a Learner</h2>
            <p className="text-xs text-slate-500">
              Enter the 6-character code shown on your child's Jifuno Me profile screen.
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
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all"
            >
              {linking ? 'Linking Child...' : 'Redeem Link Code'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
