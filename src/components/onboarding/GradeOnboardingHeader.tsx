import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../utils/themeManager.js';
import { OnboardingStepId, ONBOARDING_STEPS_CONFIG } from '../../config/onboardingConfig.js';

interface HeaderProps {
  currentStep: OnboardingStepId;
  grade: GradeTheme;
  progressPercent: number;
  onBack: () => void;
  onSkip: () => void;
  language?: 'en' | 'sw';
}

export const GradeOnboardingHeader: React.FC<HeaderProps> = ({
  currentStep,
  grade,
  progressPercent,
  onBack,
  onSkip,
  language = 'en'
}) => {
  const stepConfig = ONBOARDING_STEPS_CONFIG.find(s => s.id === currentStep);

  // Map onboarding steps to a 1-5 indexed scale for grade indicators
  const stepScale: Record<OnboardingStepId, number> = {
    WELCOME: 0,
    GRADE: 0,
    NAME: 1,
    INTERESTS: 2,
    LEVEL_CHECK: 3,
    FIRST_LESSON: 4,
    DAILY_GOAL: 4,
    SAVE_PROGRESS: 5,
    PARENT_STEP: 5,
    HOME: 5
  };

  const activeIndex = stepScale[currentStep] ?? 0;
  const isPostGrade = currentStep !== 'WELCOME' && currentStep !== 'GRADE';

  return (
    <header className="flex items-center justify-between gap-3 pt-2 pb-3 w-full">
      {/* Back button */}
      {stepConfig?.allowBack ? (
        <button
          type="button"
          onClick={onBack}
          className={`w-11 h-11 flex items-center justify-center text-xl cursor-pointer transition-all active:scale-95 shadow-sm min-h-[44px] min-w-[44px] ${
            grade === '3'
              ? 'rounded-full bg-[var(--card)] border-2 border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface)]'
              : grade === '4'
              ? 'rounded-[18px] bg-white border-2 border-[#4F3CD0] text-[#1A1A2E] hover:bg-[#4F3CD0] hover:text-white'
              : grade === '5'
              ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D] text-[#1A1A1A] font-black hover:bg-[#FFD60A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
              : 'rounded-[14px] bg-white border border-[#D6D6E2] hover:border-[#4A34E0] text-[#161622] hover:bg-[#CFC7FF] shadow-xs'
          }`}
          aria-label={language === 'sw' ? 'Rudi' : 'Back'}
        >
          ←
        </button>
      ) : (
        <div className="w-11 h-11" />
      )}

      {/* Grade-tailored Progress Bar */}
      {stepConfig?.showProgressBar ? (
        <div className="flex-1 max-w-[240px] mx-2">
          {!isPostGrade ? (
            /* Universal default bar before grade is picked */
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label={language === 'sw' ? 'Maendeleo ya kuanza' : 'Setup progress'}
              className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5 border border-slate-700/60"
            >
              <motion.div
                className="bg-gradient-to-r from-emerald-500 to-green-400 h-full rounded-full shadow-sm shadow-emerald-500/30"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          ) : grade === '3' ? (
            /* Grade 3: Star Light-Up Progress Bar */
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="Grade 3 Star Progress"
              className="flex items-center justify-center gap-1.5 py-1"
            >
              {[1, 2, 3, 4, 5].map(starNum => {
                const isLit = activeIndex >= starNum;
                return (
                  <motion.span
                    key={starNum}
                    initial={false}
                    animate={{
                      scale: isLit ? [1, 1.25, 1] : 1,
                      filter: isLit ? 'drop-shadow(0 0 6px rgba(255, 201, 60, 0.7))' : 'none'
                    }}
                    transition={{ duration: 0.35 }}
                    className={`text-lg transition-colors ${
                      isLit ? 'text-[var(--accent)]' : 'text-[var(--border)] opacity-40'
                    }`}
                  >
                    ★
                  </motion.span>
                );
              })}
            </div>
          ) : grade === '4' ? (
            /* Grade 4: Storybook Chapter & Footprint Path Indicator */
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="Grade 4 Chapter Progress"
              className="space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-white px-1">
                <span>🐾 {language === 'sw' ? `Sura ${activeIndex || 1} ya 5` : `Chapter ${activeIndex || 1} of 5`}</span>
                <span className="text-white/90 font-medium">{progressPercent}%</span>
              </div>
              <div className="relative w-full bg-[#4F3CD0] h-2.5 rounded-full overflow-hidden border border-[#6A4DFF]">
                <motion.div
                  className="bg-[#FFC400] h-full rounded-full"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                />
              </div>
            </div>
          ) : grade === '5' ? (
            /* Grade 5: Arcade Striped Yellow XP Bar with +XP pop badge */
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="Grade 5 XP Progress"
              className="space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-white px-0.5">
                <span>LVL 1 • {activeIndex * 20} XP</span>
                <span className="bg-[#FF3B1F] text-white px-2 py-0.2 rounded-[4px] border-2 border-[#0D0D0D] text-[9px] font-black shadow-[1px_1px_0_#0D0D0D]">
                  +XP
                </span>
              </div>
              <div className="w-full bg-[#0D0D0D] h-3.5 rounded-[8px] border-2 border-[#0D0D0D] overflow-hidden shadow-[2px_2px_0_#0D0D0D] p-0.5">
                <motion.div
                  className="h-full rounded-[4px]"
                  style={{
                    backgroundColor: '#FFD60A',
                    backgroundImage: 'repeating-linear-gradient(45deg, #FFD60A, #FFD60A 8px, #E5B220 8px, #E5B220 16px)'
                  }}
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.25 }}
                />
              </div>
            </div>
          ) : (
            /* Grade 6: Clean Geometric Hairline Progress Bar */
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="Grade 6 Assessment Progress"
              className="space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#3F3F5C]">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[#4A34E0]">CBC Prep</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{progressPercent}%</span>
              </div>
              <div className="w-full bg-[#CFC7FF] h-1.5 rounded-full overflow-hidden">
                <motion.div
                  className="bg-[#4A34E0] h-full rounded-full"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Skip button for skippable steps */}
      {stepConfig?.skippable ? (
        <button
          type="button"
          onClick={onSkip}
          className={`text-xs font-black tracking-wide cursor-pointer py-2 px-3 transition-all min-h-[38px] active:scale-95 ${
            grade === '3'
              ? 'text-[var(--accent)] bg-[var(--card)] border border-[var(--border)] rounded-full hover:bg-[var(--surface)]'
              : grade === '4'
              ? 'text-white bg-[#4F3CD0] border border-[#6A4DFF] rounded-[14px] hover:bg-[#6A4DFF]'
              : grade === '5'
              ? 'text-[#0D0D0D] bg-[#FFD60A] border-2 border-[#0D0D0D] rounded-[12px] shadow-[2px_2px_0_#0D0D0D] hover:bg-[#FFC400]'
              : 'text-[#4A34E0] bg-[#CFC7FF] border border-[#D6D6E2] rounded-[12px] hover:bg-[#A78BFF] font-bold'
          }`}
        >
          {language === 'sw' ? 'Ruka' : 'Skip'}
        </button>
      ) : (
        <div className="w-11 h-11" />
      )}
    </header>
  );
};
