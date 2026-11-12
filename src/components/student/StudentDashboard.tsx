import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentProfile, Grade, User } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { TopGameHUD } from '../navigation/TopGameHUD.js';
import { AppNavigation, AppTab } from '../navigation/AppNavigation.js';
import { LearningPathView } from '../path/LearningPathView.js';
import { PracticeHubView } from '../practice/PracticeHubView.js';
import { DukaniShopView } from '../shop/DukaniShopView.js';
import { MeProfileView } from './MeProfileView.js';
import { SubjectHub } from '../subject/SubjectHub.js';
import { ForYouDiscoveryView } from './ForYouDiscoveryView.js';
import { AITutorModal } from '../tutor/AITutorModal.js';
import { parentService, ParentControlsRecord } from '../../services/parentService.js';

interface Props {
  student: StudentProfile;
  currentUser?: User | null;
  grades: Grade[];
  onStartMission: (missionId: string) => void;
  onStudentUpdated: (student: StudentProfile) => void;
  language?: 'en' | 'sw';
  onToggleLanguage?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onGradeChange?: (gradeId: string) => void;
  onLogout?: () => void;
  onOpenAuthModal?: () => void;
  onOpenTutor?: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
  isGuestMode?: boolean;
  onOpenLogin?: () => void;
  refreshControlsKey?: number;
}

/**
 * Checks if current time is within quiet hours.
 * Handles ranges crossing midnight (e.g. 21:00 to 06:00) as well as daytime ranges (e.g. 13:00 to 15:00).
 */
export function isWithinQuietHours(startStr?: string | null, endStr?: string | null): boolean {
  if (!startStr || !endStr) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const [sH, sM] = startStr.split(':').map(Number);
  const [eH, eM] = endStr.split(':').map(Number);
  const startMin = sH * 60 + (sM || 0);
  const endMin = eH * 60 + (eM || 0);

  if (startMin <= endMin) {
    return currentMinutes >= startMin && currentMinutes < endMin;
  } else {
    // Crosses midnight (e.g. 21:00 to 06:00)
    return currentMinutes >= startMin || currentMinutes < endMin;
  }
}

export const StudentDashboard: React.FC<Props> = ({
  student,
  currentUser = null,
  grades,
  onStartMission,
  onStudentUpdated,
  language = 'en',
  onToggleLanguage,
  isMuted = false,
  onToggleMute,
  onGradeChange,
  onLogout,
  onOpenAuthModal,
  onOpenTutor,
  onNavigateLegal,
  isGuestMode = false,
  onOpenLogin,
  refreshControlsKey = 0
}) => {
  const [currentTab, setCurrentTab] = useState<AppTab | 'SUBJECTS' | 'FOR_YOU'>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const v = (p.get('view') || p.get('tab') || '').toUpperCase();
      if (v === 'FOR_YOU' || v === 'FORYOU') return 'FOR_YOU';
      if (v === 'SUBJECTS') return 'SUBJECTS';
      if (v === 'PRACTICE') return 'PRACTICE';
      if (v === 'SHOP') return 'SHOP';
      if (v === 'ME' || v === 'PROFILE') return 'ME';
    } catch {}
    return 'LEARN';
  });
  const [isTutorOpen, setIsTutorOpen] = useState(false);

  // Parent Controls & Daily Minutes state
  const [parentControls, setParentControls] = useState<ParentControlsRecord | null>(null);
  const [todayMinutes, setTodayMinutes] = useState<number>(0);
  const [isDailyLimitReached, setIsDailyLimitReached] = useState<boolean>(false);
  const [isQuietHoursActive, setIsQuietHoursActive] = useState<boolean>(false);

  useEffect(() => {
    evaluateParentControls();
  }, [student.id, refreshControlsKey]);

  const evaluateParentControls = async () => {
    try {
      const [ctrlRes, minutes] = await Promise.all([
        parentService.getParentControls(student.id),
        parentService.getMyTodayMinutes(student.id)
      ]);

      const ctrl = ctrlRes.controls;
      setParentControls(ctrl);
      setTodayMinutes(minutes);

      // 1. Enforce Daily Time Limit
      if (ctrl?.daily_limit_minutes && ctrl.daily_limit_minutes > 0) {
        setIsDailyLimitReached(minutes >= ctrl.daily_limit_minutes);
      } else {
        setIsDailyLimitReached(false);
      }

      // 2. Enforce Quiet Hours
      if (ctrl?.quiet_hours_enabled) {
        setIsQuietHoursActive(isWithinQuietHours(ctrl.quiet_hours_start, ctrl.quiet_hours_end));
      } else {
        setIsQuietHoursActive(false);
      }
    } catch (err) {
      console.warn('[StudentDashboard] Error evaluating parent controls:', err);
    }
  };

  const currentGrade = grades.find(g => g.id === student.gradeId) || grades[1] || grades[0];

  const handleOpenTutor = () => {
    if (onOpenTutor) {
      onOpenTutor();
    } else {
      setIsTutorOpen(true);
    }
  };

  // Friendly Blockers for Parent Controls
  if (isDailyLimitReached) {
    return (
      <div className="w-full min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center space-y-5 animate-fade-in">
        <div className="w-20 h-20 rounded-3xl bg-reward border-2 border-line flex items-center justify-center text-5xl shadow-xl">
          🌟
        </div>
        <div className="space-y-2 max-w-md">
          <span className="text-xs font-black uppercase text-cta tracking-wider">
            Daily Goal Complete
          </span>
          <h1 className="text-2xl font-black text-foreground">
            Great job today, see you tomorrow!
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            You've completed your daily learning time ({parentControls?.daily_limit_minutes} minutes) set by your parent. Rest your eyes, play outside, and come back tomorrow to level up!
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 bg-card border-2 border-line text-xs font-bold text-foreground rounded-xl min-h-[44px] cursor-pointer"
            >
              Parent Unlock
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 bg-cta text-xs font-bold text-on-cta rounded-xl min-h-[44px] cursor-pointer"
            >
              Log Out
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isQuietHoursActive) {
    return (
      <div className="w-full min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center space-y-5 animate-fade-in">
        <div className="w-20 h-20 rounded-3xl bg-primary border-2 border-line flex items-center justify-center text-5xl shadow-xl text-white">
          🌙
        </div>
        <div className="space-y-2 max-w-md">
          <span className="text-xs font-black uppercase text-cta tracking-wider">
            Bedtime / Quiet Hours
          </span>
          <h1 className="text-2xl font-black text-foreground">
            It's quiet time! Jifuno is resting.
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            Your parent has set quiet hours from {parentControls?.quiet_hours_start} to {parentControls?.quiet_hours_end}. Time for sweet dreams, sleep, or reading a story book offline!
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 bg-card border-2 border-line text-xs font-bold text-foreground rounded-xl min-h-[44px] cursor-pointer"
            >
              Parent Unlock
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 bg-cta text-xs font-bold text-on-cta rounded-xl min-h-[44px] cursor-pointer"
            >
              Log Out
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-background text-foreground flex flex-col md:flex-row relative">
      {/* 1. Navigation: Desktop Left Sidebar + Mobile Bottom Tab Bar */}
      <AppNavigation
        currentTab={currentTab === 'SUBJECTS' || currentTab === 'FOR_YOU' ? 'LEARN' : currentTab}
        onSelectTab={tab => {
          sound.playClick();
          setCurrentTab(tab);
        }}
        student={student}
        language={language}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
      />

      {/* 2. Main Content Canvas */}
      <div className="flex-1 md:ml-64 lg:ml-72 flex flex-col min-h-screen pb-20 md:pb-8">
        {/* Top Strip HUD (Streak with Daily Goal Ring, Hearts, Utilities) */}
        <TopGameHUD
          student={student}
          onOpenShop={() => setCurrentTab('SHOP')}
          onOpenPractice={() => setCurrentTab('PRACTICE')}
          language={language}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          onOpenParentArea={onOpenAuthModal}
          onOpenLogin={onOpenLogin}
          isGuestMode={isGuestMode}
          onLogout={onLogout}
        />

        {/* Tab View Container */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 pt-3">
          {(currentTab === 'LEARN' || currentTab === 'FOR_YOU') && (
            <div className="max-w-4xl mx-auto w-full px-3 sm:px-4 pt-3 flex items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-surface border border-line rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrentTab('LEARN');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    currentTab === 'LEARN' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
                  }`}
                >
                  🗺️ {language === 'sw' ? 'Njia ya Masomo' : 'Learning Path'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrentTab('FOR_YOU');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    currentTab === 'FOR_YOU' ? 'bg-cta text-on-cta shadow-sm' : 'text-muted hover:text-foreground'
                  }`}
                >
                  🌟 {language === 'sw' ? 'Kwako Wewe' : 'For You'}
                </button>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {currentTab === 'FOR_YOU' && (
              <motion.div
                key="foryou-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <ForYouDiscoveryView
                  student={student}
                  onStartQuest={onStartMission}
                  language={language}
                />
              </motion.div>
            )}

            {currentTab === 'LEARN' && (
              <motion.div
                key="learn-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <LearningPathView
                  student={student}
                  gradeId={student.gradeId}
                  onStartQuest={onStartMission}
                  language={language}
                  hiddenSubjectIds={parentControls?.hidden_subject_ids || []}
                />
              </motion.div>
            )}

            {currentTab === 'PRACTICE' && (
              <motion.div
                key="practice-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <PracticeHubView
                  student={student}
                  onStartPractice={questId => onStartMission(questId || 'quest-g4-math-place-value')}
                  language={language}
                />
              </motion.div>
            )}

            {currentTab === 'SHOP' && (
              <motion.div
                key="shop-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <DukaniShopView
                  student={student}
                  onStudentUpdated={onStudentUpdated}
                  language={language}
                />
              </motion.div>
            )}

            {currentTab === 'SUBJECTS' && (
              <motion.div
                key="subjects-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <SubjectHub
                  gradeId={student.gradeId}
                  student={student}
                  onSelectSubject={() => {}}
                  onStartQuest={onStartMission}
                />
              </motion.div>
            )}

            {currentTab === 'ME' && (
              <motion.div
                key="me-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <MeProfileView
                  student={student}
                  currentUser={currentUser}
                  grades={grades}
                  onGradeChange={onGradeChange || (() => {})}
                  onStudentUpdated={onStudentUpdated}
                  onOpenTutor={handleOpenTutor}
                  language={language}
                  onToggleLanguage={onToggleLanguage || (() => {})}
                  isMuted={isMuted}
                  onToggleMute={onToggleMute || (() => {})}
                  onLogout={onLogout || (() => {})}
                  onOpenAuthModal={onOpenAuthModal || (() => {})}
                  onNavigateLegal={onNavigateLegal}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Socratic AI Tutor Modal */}
      <AITutorModal
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        studentName={student.fullName}
        gradeName={currentGrade?.name}
      />
    </div>
  );
};
