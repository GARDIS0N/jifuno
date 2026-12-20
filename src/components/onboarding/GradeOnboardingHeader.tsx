import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { OnboardingStepId, ONBOARDING_STEPS_CONFIG } from '../../config/onboardingConfig.js';
import { LessonProgressBar } from '../ui/LessonProgressBar.js';

interface HeaderProps {
  currentStep: OnboardingStepId;
  grade: GradeTheme;
  progressPercent?: number;
  onBack: () => void;
  onSkip: () => void;
  onChangeGrade?: () => void;
  language?: 'en' | 'sw';
}

export function getOnboardingChapterNumber(step: OnboardingStepId): number {
  switch (step) {
    case 'WELCOME':
    case 'GRADE':
      return 1;
    case 'NAME':
    case 'INTERESTS':
      return 2;
    case 'LEVEL_CHECK':
      return 3;
    case 'FIRST_LESSON':
    case 'DAILY_GOAL':
      return 4;
    case 'SAVE_PROGRESS':
    case 'PARENT_STEP':
    case 'HOME':
    default:
      return 5;
  }
}

export const GradeOnboardingHeader: React.FC<HeaderProps> = ({
  currentStep,
  grade,
  onBack,
  onSkip,
  onChangeGrade,
  language = 'en'
}) => {
  const stepConfig = ONBOARDING_STEPS_CONFIG.find(s => s.id === currentStep);
  const tokens = getGradeUiTokens(grade);

  const chapterNum = getOnboardingChapterNumber(currentStep);
  const chapterProgress = Math.min(100, chapterNum * 20);
  const isFinalChapter = chapterNum === 5;
  const showBar = currentStep !== 'WELCOME' && (stepConfig?.showProgressBar ?? true);
  const showChangeGrade = Boolean(onChangeGrade) && currentStep !== 'WELCOME' && currentStep !== 'GRADE';

  const progressLabel =
    grade === '3'
      ? 'Grade 3 Star Progress'
      : grade === '4'
      ? 'Grade 4 Chapter Progress'
      : grade === '5'
      ? 'Grade 5 XP Progress'
      : grade === '6'
      ? 'Grade 6 Assessment Progress'
      : `Grade ${grade} Learning Progress`;

  return (
    <header className="flex flex-col gap-2 pt-2 pb-3 w-full">
      <div className="flex items-center justify-between gap-3 w-full">
      {/* Back button */}
      {stepConfig?.allowBack ? (
        <button
          type="button"
          onClick={onBack}
          style={{
            backgroundColor: tokens.neutralBg,
            borderTopColor: tokens.neutralBorder,
            borderLeftColor: tokens.neutralBorder,
            borderRightColor: tokens.neutralBorder,
            borderBottomColor: tokens.neutralEdge,
            color: tokens.neutralText
          }}
          className="w-12 h-12 min-h-[48px] min-w-[48px] rounded-[12px] border-2 border-b-[4px] flex items-center justify-center cursor-pointer transition-transform active:translate-y-[2px] active:border-b-[2px] motion-reduce:transition-none"
          aria-label={language === 'sw' ? 'Rudi' : 'Back'}
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
        </button>
      ) : (
        <div className="w-12 h-12" />
      )}

      {/* 5-Chapter Progress Bar */}
      {showBar ? (
        <div className="flex-1 max-w-[360px] mx-1 space-y-1">
          <div
            className="flex items-center justify-between text-xs font-extrabold px-0.5"
            style={{ color: tokens.headingText }}
          >
            <span>
              {language === 'sw' ? `Sura ${chapterNum} ya 5` : `Chapter ${chapterNum} of 5`}
            </span>
            <span className="num-lining font-black">{chapterProgress}%</span>
          </div>
          <LessonProgressBar
            progress={chapterProgress}
            grade={grade}
            label={progressLabel}
          />
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Skip button ONLY on the final chapter (Prompt 6) */}
      {isFinalChapter ? (
        <button
          type="button"
          onClick={onSkip}
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
          className="text-xs font-extrabold tracking-wide cursor-pointer py-2 px-3.5 rounded-[12px] border-2 min-h-[48px] transition-transform active:translate-y-[1px]"
        >
          {language === 'sw' ? 'Ruka' : 'Skip'}
        </button>
      ) : (
        <div className="w-12 h-12" />
      )}
      </div>

      {showChangeGrade && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onChangeGrade}
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.neutralBorder,
              color: tokens.neutralText
            }}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1.5 min-h-[36px] rounded-full border-2 cursor-pointer transition-transform active:translate-y-[1px]"
            aria-label={
              language === 'sw'
                ? `Badili Gredi (Gredi ya ${grade})`
                : `Change Grade (Grade ${grade})`
            }
          >
            <span>{language === 'sw' ? `Gredi ya ${grade}` : `Grade ${grade}`}</span>
            <span aria-hidden="true">·</span>
            <span className="underline">{language === 'sw' ? 'Badili Gredi' : 'Change Grade'}</span>
          </button>
        </div>
      )}
    </header>
  );
};
