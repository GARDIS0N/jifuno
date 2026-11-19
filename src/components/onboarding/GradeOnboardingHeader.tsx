import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { OnboardingStepId, ONBOARDING_STEPS_CONFIG } from '../../config/onboardingConfig.js';
import { LessonProgressBar } from '../ui/LessonProgressBar.js';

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
  const tokens = getGradeUiTokens(grade);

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

  const progressLabel = !isPostGrade
    ? language === 'sw'
      ? 'Maendeleo ya kuanza'
      : 'Setup progress'
    : grade === '3'
    ? 'Grade 3 Star Progress'
    : grade === '4'
    ? 'Grade 4 Chapter Progress'
    : grade === '5'
    ? 'Grade 5 XP Progress'
    : 'Grade 6 Assessment Progress';

  return (
    <header className="flex items-center justify-between gap-3 pt-2 pb-3 w-full">
      {/* Back button */}
      {stepConfig?.allowBack ? (
        <button
          type="button"
          onClick={onBack}
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            borderBottomColor: tokens.neutralEdge,
            color: tokens.neutralText
          }}
          className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-[12px] border-2 border-b-[4px] flex items-center justify-center cursor-pointer transition-transform active:translate-y-[2px] active:border-b-[2px] motion-reduce:transition-none"
          aria-label={language === 'sw' ? 'Rudi' : 'Back'}
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
        </button>
      ) : (
        <div className="w-11 h-11" />
      )}

      {/* Shared Duolingo-style LessonProgressBar */}
      {stepConfig?.showProgressBar ? (
        <div className="flex-1 max-w-[260px] mx-1 space-y-1">
          {isPostGrade && (
            <div
              className="flex items-center justify-between text-[11px] font-extrabold px-0.5"
              style={{ color: tokens.mutedText }}
            >
              <span>
                {grade === '4'
                  ? language === 'sw'
                    ? `Sura ${activeIndex || 1} ya 5`
                    : `Chapter ${activeIndex || 1} of 5`
                  : grade === '5'
                  ? `LVL 1 · ${activeIndex * 20} XP`
                  : grade === '6'
                  ? 'CBC Prep'
                  : language === 'sw'
                  ? `Hatua ${activeIndex || 1} / 5`
                  : `Step ${activeIndex || 1} of 5`}
              </span>
              <span className="tabular-nums">{progressPercent}%</span>
            </div>
          )}
          <LessonProgressBar
            progress={progressPercent}
            grade={grade}
            label={progressLabel}
          />
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Skip button for skippable steps */}
      {stepConfig?.skippable ? (
        <button
          type="button"
          onClick={onSkip}
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
          className="text-xs font-extrabold tracking-wide cursor-pointer py-2 px-3 rounded-[12px] border-2 min-h-[40px] transition-transform active:translate-y-[1px]"
        >
          {language === 'sw' ? 'Ruka' : 'Skip'}
        </button>
      ) : (
        <div className="w-11 h-11" />
      )}
    </header>
  );
};
