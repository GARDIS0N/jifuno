import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Flame, Sparkles, Trophy, Compass } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { BuddyAccessory } from '../mascot/Buddy.js';
import { ProgressRing } from '../ui/ProgressRing.js';
import { AchievementBadgePill } from '../ui/AchievementBadgePill.js';
import { computeLearnerAchievements, computeLearnerLevel } from '../../utils/learningWorlds.js';
import { getGradeWorld, JIFUNO_BRAND_COLORS } from '../../config/gradeWorlds.js';
import { getApprovedWorldBanner } from '../../config/visualUniverseManifest.js';

export interface LearnerDashboardHeroProps {
  student: StudentProfile;
  gradeNum: GradeTheme;
  gradeLabel: string;
  buddyAccessory?: BuddyAccessory;
  dailyGoalMinutes?: number;
  language?: 'en' | 'sw';
}

/**
 * Personalised Learner Home Hero — displays the learner's Jifuno Visual Universe
 * Grade World banner, Kasuku mascot greeting, current grade, XP & level progress,
 * daily goal ring, learning streak, and recent achievements using live student data.
 */
export const LearnerDashboardHero: React.FC<LearnerDashboardHeroProps> = ({
  student,
  gradeNum,
  gradeLabel,
  dailyGoalMinutes = 10,
  language = 'en'
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const reducedMotion = useReducedMotionPreference();
  const gradeWorld = getGradeWorld(gradeNum);
  const approvedBanner = getApprovedWorldBanner(gradeNum);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const learnerName =
    student.fullName?.split(' ')[0] ||
    (student as any).name?.split(' ')[0] ||
    (language === 'sw' ? 'Mwanafunzi' : 'Explorer');

  const levelInfo = computeLearnerLevel(student.xp || 0, language);
  const achievements = computeLearnerAchievements(student, language);
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  const completedCount = (student.completedMissionIds || []).length;
  const lessonsNeededToday = Math.max(1, Math.round(dailyGoalMinutes / 5));
  const dailyLessonsDone = Math.min(
    lessonsNeededToday,
    completedCount > 0 ? Math.max(1, completedCount % (lessonsNeededToday + 1)) : 0
  );
  const dailyGoalPercent = Math.min(100, Math.round((dailyLessonsDone / lessonsNeededToday) * 100));
  const streakDays = student.streakDays || 0;
  const worldTitle = language === 'sw' ? gradeWorld.worldNameSw : gradeWorld.worldName;
  const worldTagline = language === 'sw' ? gradeWorld.taglineSw : gradeWorld.tagline;

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springTransition}
      aria-label={language === 'sw' ? 'Muhtasari wa Mwanafunzi' : 'Learner Dashboard Summary'}
      data-grade-world={gradeWorld.worldId}
      className="space-y-3"
    >
      {/* Main Grade World Hero Card */}
      <div
        style={{
          background: gradeWorld.heroGradient,
          color: gradeWorld.heroTextColor,
          borderRadius: tokens.cardRadius
        }}
        className="relative overflow-hidden p-4 sm:p-5 border-2 border-b-[5px] border-[#14532D]/40 shadow-md space-y-4"
      >
        {/* Approved Grade World Banner Backdrop (Grade 1 Jungle; Grades 2–9 use rich world gradient) */}
        {approvedBanner && !bannerImgFailed && (
          <>
            <img
              src={approvedBanner.path}
              alt={approvedBanner.alt}
              onError={() => setBannerImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
              loading="eager"
              decoding="async"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(120deg, rgba(20,83,45,0.88) 0%, rgba(20,83,45,0.68) 55%, rgba(13,148,136,0.72) 100%)'
              }}
            />
          </>
        )}

        <div className="relative z-10 flex items-center justify-between gap-3">
          {/* Left: Expressive Kasuku + World Greeting */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="shrink-0">
              <Kasuku
                mood={streakDays >= 3 ? 'celebrating' : 'welcoming'}
                grade={gradeNum}
                size={68}
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  style={{
                    backgroundColor: JIFUNO_BRAND_COLORS.sunshineYellow,
                    color: JIFUNO_BRAND_COLORS.forestGreen
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wide shadow-xs"
                >
                  <Compass className="w-3 h-3" aria-hidden="true" />
                  <span>{gradeLabel} · {worldTitle}</span>
                </span>
              </div>

              <h1
                className="text-xl sm:text-2xl font-black leading-tight truncate text-[#FFFDF2]"
                style={{ fontFamily: tokens.fontDisplay }}
              >
                {language === 'sw' ? `Habari, ${learnerName}!` : `Habari, ${learnerName}!`}
              </h1>

              <p className="text-xs sm:text-sm font-bold leading-snug text-[#FFFDF2]/90 line-clamp-1">
                {worldTagline}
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
              trackColorOverride="#FFFDF2"
              textColorOverride="#FFFDF2"
            />
          </div>
        </div>

        {/* XP Level Progress Bar + Streak Chip */}
        <div
          style={{
            backgroundColor: JIFUNO_BRAND_COLORS.warmCream,
            color: '#14532D',
            borderColor: 'rgba(20,83,45,0.22)'
          }}
          className="relative z-10 p-3 rounded-2xl border-2 border-b-[4px] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-[#14532D]">
                <Trophy className="w-4 h-4 shrink-0 text-[#CA8A04]" aria-hidden="true" />
                <span>
                  {language === 'sw'
                    ? `Kiwango ${levelInfo.level} · ${levelInfo.rankTitle} (${levelInfo.xp} XP)`
                    : `Level ${levelInfo.level} · ${levelInfo.rankTitle} · ${levelInfo.xp} XP`}
                </span>
              </span>
              <span className="tabular-nums text-[11px] text-[#14532D]/75 font-bold">
                {levelInfo.xpToNextLevel} XP {language === 'sw' ? 'hadi kiwango kipya' : 'to next level'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#14532D]/15">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(levelInfo.percentToNext, levelInfo.xp > 0 ? 10 : 0)}%`,
                  backgroundColor: '#16A34A'
                }}
              />
            </div>
          </div>

          <div
            style={{
              backgroundColor: JIFUNO_BRAND_COLORS.sunshineYellow,
              color: JIFUNO_BRAND_COLORS.forestGreen,
              borderColor: '#CA8A04'
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-b-[3px] text-xs font-black shrink-0"
          >
            <Flame className="w-4 h-4" aria-hidden="true" />
            <span>
              {streakDays} {language === 'sw' ? 'Siku Mfululizo' : 'Day Streak'}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Achievements Strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span
            className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider"
            style={{ color: tokens.mutedText }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'sw' ? 'Tuzo Zako' : 'Recent Achievements'}</span>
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
