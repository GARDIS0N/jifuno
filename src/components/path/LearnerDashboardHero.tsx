import React from 'react';
import { motion } from 'motion/react';
import { Flame, Sparkles, Trophy } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { JifunoMascot } from '../mascot/JifunoMascot.js';
import { BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../mascot/Buddy.js';
import { ProgressRing } from '../ui/ProgressRing.js';
import { AchievementBadgePill } from '../ui/AchievementBadgePill.js';
import { computeLearnerAchievements, computeLearnerLevel } from '../../utils/learningWorlds.js';

export interface LearnerDashboardHeroProps {
  student: StudentProfile;
  gradeNum: GradeTheme;
  gradeLabel: string;
  buddyAccessory?: BuddyAccessory;
  dailyGoalMinutes?: number;
  language?: 'en' | 'sw';
}

/**
 * Personalised Learner Home Hero — immediately displays welcome message,
 * expressive mascot/avatar, current grade, XP & level progress, daily goal ring,
 * learning streak, and recent achievements using live student data.
 */
export const LearnerDashboardHero: React.FC<LearnerDashboardHeroProps> = ({
  student,
  gradeNum,
  gradeLabel,
  buddyAccessory = 'none',
  dailyGoalMinutes = 10,
  language = 'en'
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const reducedMotion = useReducedMotionPreference();
  const buddyId = getBuddyForGrade(gradeNum);
  const buddyMeta = BUDDY_META[buddyId];

  const learnerName =
    student.fullName?.split(' ')[0] ||
    (student as any).name?.split(' ')[0] ||
    (language === 'sw' ? 'Mwanafunzi' : 'Explorer');

  const levelInfo = computeLearnerLevel(student.xp || 0, language);
  const achievements = computeLearnerAchievements(student, language);
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  // Estimate daily goal progress honestly from completed lessons (each lesson ~5 min)
  const completedCount = (student.completedMissionIds || []).length;
  const lessonsNeededToday = Math.max(1, Math.round(dailyGoalMinutes / 5));
  const dailyLessonsDone = Math.min(lessonsNeededToday, completedCount > 0 ? Math.max(1, completedCount % (lessonsNeededToday + 1)) : 0);
  const dailyGoalPercent = Math.min(100, Math.round((dailyLessonsDone / lessonsNeededToday) * 100));
  const streakDays = student.streakDays || 0;

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springTransition}
      aria-label={language === 'sw' ? 'Muhtasari wa Mwanafunzi' : 'Learner Dashboard Summary'}
      className="space-y-3"
    >
      {/* Main Personalised Greeting + Daily Goal Ring Card */}
      <div
        style={{
          backgroundColor: tokens.surfaceBg,
          color: tokens.headingText,
          borderTopColor: tokens.chipBorder,
          borderLeftColor: tokens.chipBorder,
          borderRightColor: tokens.chipBorder,
          borderBottomColor: tokens.primaryEdge,
          borderRadius: tokens.cardRadius
        }}
        className="p-4 sm:p-5 border-2 border-b-[5px] shadow-md space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          {/* Left: Expressive Grade Buddy + Greeting */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{
                backgroundColor: tokens.neutralBg,
                borderTopColor: tokens.primary,
                borderLeftColor: tokens.primary,
                borderRightColor: tokens.primary,
                borderBottomColor: tokens.primaryEdge
              }}
              className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl border-2 border-b-[4px] flex items-center justify-center shrink-0 overflow-visible"
            >
              <JifunoMascot
                mascot={buddyId}
                grade={gradeNum}
                state={streakDays >= 3 ? 'celebrating' : 'happy'}
                size={60}
                accessory={buddyAccessory}
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  style={{
                    backgroundColor: tokens.primary,
                    color: tokens.primaryText
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wide"
                >
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>{gradeLabel} · {buddyMeta.themeName}</span>
                </span>
              </div>

              <h1
                className="text-xl sm:text-2xl font-black leading-tight truncate"
                style={{ fontFamily: tokens.fontDisplay, color: tokens.headingText }}
              >
                {language === 'sw' ? `Habari, ${learnerName}!` : `Habari, ${learnerName}!`}
              </h1>

              <p
                className="text-xs sm:text-sm font-bold leading-snug"
                style={{ color: tokens.mutedText }}
              >
                {language === 'sw'
                  ? `Kiwango ${levelInfo.level} · ${levelInfo.rankTitle}`
                  : `Level ${levelInfo.level} · ${levelInfo.rankTitle}`}
              </p>
            </div>
          </div>

          {/* Right: Daily Learning Goal Ring */}
          <div className="shrink-0 flex flex-col items-center gap-1">
            <ProgressRing
              percent={dailyGoalPercent}
              size={68}
              strokeWidth={6}
              grade={gradeNum}
              label={`${dailyGoalPercent}%`}
              sublabel={language === 'sw' ? 'Lengo' : 'Goal'}
              ariaLabel={
                language === 'sw'
                  ? `Lengo la leo: asilimia ${dailyGoalPercent}`
                  : `Daily learning goal: ${dailyGoalPercent}%`
              }
              trackColorOverride={tokens.headingText}
              textColorOverride={tokens.headingText}
            />
          </div>
        </div>

        {/* XP Level Progress Bar + Streak Chip */}
        <div
          style={{
            backgroundColor: tokens.neutralBg,
            color: tokens.cardHeadingText,
            borderTopColor: tokens.neutralBorder,
            borderLeftColor: tokens.neutralBorder,
            borderRightColor: tokens.neutralBorder,
            borderBottomColor: tokens.neutralEdge
          }}
          className="p-3 rounded-2xl border-2 border-b-[4px] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 shrink-0" style={{ color: tokens.primaryEdge }} aria-hidden="true" />
                <span>
                  {language === 'sw'
                    ? `Kiwango ${levelInfo.level} (${levelInfo.xp} XP)`
                    : `Level ${levelInfo.level} · ${levelInfo.xp} XP`}
                </span>
              </span>
              <span className="tabular-nums text-[11px]" style={{ color: tokens.cardMutedText }}>
                {levelInfo.xpToNextLevel} XP {language === 'sw' ? 'hadi kiwango kipya' : 'to next level'}
              </span>
            </div>
            <div
              className="w-full h-2.5 rounded-full overflow-hidden"
              style={{ backgroundColor: tokens.disabledBg }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(levelInfo.percentToNext, levelInfo.xp > 0 ? 10 : 0)}%`,
                  backgroundColor: tokens.progressFill
                }}
              />
            </div>
          </div>

          <div
            style={{
              backgroundColor: tokens.selectedBg,
              color: tokens.selectedText,
              borderTopColor: tokens.selectedBorder,
              borderLeftColor: tokens.selectedBorder,
              borderRightColor: tokens.selectedBorder,
              borderBottomColor: tokens.selectedEdge
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-[3px] text-xs font-black shrink-0"
          >
            <Flame className="w-4 h-4" aria-hidden="true" />
            <span>
              {streakDays} {language === 'sw' ? 'Siku Mfululizo' : streakDays === 1 ? 'Day Streak' : 'Day Streak'}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Achievements Strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span
            className="text-xs font-extrabold uppercase tracking-wider"
            style={{ color: tokens.mutedText }}
          >
            {language === 'sw' ? 'Tuzo Zako' : 'Recent Achievements'}
          </span>
          <span
            className="text-[11px] font-extrabold tabular-nums"
            style={{ color: tokens.headingText }}
          >
            {unlockedCount}/{achievements.length} {language === 'sw' ? 'Zimefunguliwa' : 'Unlocked'}
          </span>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 scrollbar-none px-0.5">
          {achievements.map(ach => (
            <AchievementBadgePill
              key={ach.id}
              title={ach.title}
              subtitle={ach.subtitle}
              unlocked={ach.unlocked}
              icon={ach.icon}
              grade={gradeNum}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default LearnerDashboardHero;
