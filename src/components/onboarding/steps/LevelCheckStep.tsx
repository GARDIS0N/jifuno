import React from 'react';
import { motion } from 'motion/react';
import { Question } from '../../../types/cbe.js';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { getShuffledOptions } from '../../../utils/optionShuffler.js';
import { getCorrectOptionId, resolveCorrectAnswerText } from '../../../utils/answerValidation.js';
import { springTransition } from '../../../utils/motion.js';
import { AnswerFeedback } from '../../common/AnswerFeedback.js';
import { OptionCard, OptionCardState } from '../../ui/OptionCard.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';
import { LessonProgressBar } from '../../ui/LessonProgressBar.js';
import { getLevelCheckCopyForGrade } from '../../../config/onboardingConfig.js';
import { Buddy, BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';

export interface LevelCheckFeedbackState {
  correctOptionId: string | null;
  correctAnswerText: string;
  explanation: string;
  swahiliExplanation: string;
}

export interface LevelCheckStepProps {
  gradeNum: GradeTheme;
  gradeId?: string;
  styles: GradeStyleSet;
  buddyAccessory?: BuddyAccessory;
  language: 'en' | 'sw';
  placementQuestions: Question[];
  currentQIndex: number;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isCheckingAnswer?: boolean;
  isOptionCorrect: boolean | null;
  checkedFeedback?: LevelCheckFeedbackState | null;
  onSelectOption: (optionId: string) => void;
  onCheckAnswer: () => void;
  onNextQuestion: () => void;
}

export const LevelCheckStep: React.FC<LevelCheckStepProps> = ({
  gradeNum,
  gradeId,
  buddyAccessory = 'none',
  language,
  placementQuestions,
  currentQIndex,
  selectedOption,
  isAnswerChecked,
  isCheckingAnswer = false,
  isOptionCorrect,
  checkedFeedback,
  onSelectOption,
  onCheckAnswer,
  onNextQuestion
}) => {
  const effectiveGrade = gradeId || `grade-${gradeNum}`;
  const tokens = getGradeUiTokens(gradeNum);
  const levelCheckCopy = getLevelCheckCopyForGrade(effectiveGrade);
  const currentQ = placementQuestions[currentQIndex];
  const totalQ = Math.max(1, placementQuestions.length);
  const questionProgress = Math.round(((currentQIndex + (isAnswerChecked ? 1 : 0)) / totalQ) * 100);
  const buddyId = getBuddyForGrade(effectiveGrade);
  const buddyMeta = BUDDY_META[buddyId];
  const buddyEmotion = !isAnswerChecked ? 'thinking' : isOptionCorrect ? 'cheering' : 'oops';

  return (
    <motion.div
      key="level-check-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      {/* Question X of 4 + Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: tokens.headingText }}>
            {language === 'sw'
              ? `Swali la ${currentQIndex + 1} kati ya ${placementQuestions.length}`
              : `Question ${currentQIndex + 1} of ${placementQuestions.length}`}
          </span>
          <span
            className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border"
            style={{
              backgroundColor: tokens.chipBg,
              borderColor: tokens.chipBorder,
              color: tokens.chipText
            }}
          >
            {language === 'sw' ? levelCheckCopy.badgeSw : levelCheckCopy.badgeEn}
          </span>
        </div>
        <LessonProgressBar
          progress={questionProgress}
          grade={gradeNum}
          label={`Question ${currentQIndex + 1} of ${placementQuestions.length}`}
        />
      </div>

      {currentQ ? (
        <div className="space-y-4">
          <div
            className="p-4 text-left rounded-[18px] border-2 flex items-center gap-3"
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.neutralBorder,
              color: tokens.neutralText
            }}
          >
            <div className="shrink-0">
              <Buddy
                character={buddyId}
                emotion={buddyEmotion}
                size="sm"
                accessory={buddyAccessory}
                ariaLabel={buddyMeta.name}
              />
            </div>
            <p className="text-base sm:text-lg font-extrabold leading-snug">
              {language === 'sw' && currentQ.swahiliPrompt ? currentQ.swahiliPrompt : currentQ.prompt}
            </p>
          </div>

          <div className="space-y-2.5">
            {getShuffledOptions(currentQ.options || [], `onboarding_diagnostic_${currentQ.id}`).map((opt, idx) => {
              const isSelected = selectedOption === opt.id;
              const correctId = checkedFeedback?.correctOptionId || getCorrectOptionId(currentQ);
              let cardState: OptionCardState = 'default';

              if (isAnswerChecked) {
                if (opt.id === correctId) cardState = 'correct';
                else if (isSelected) cardState = 'wrong';
              } else if (isSelected) {
                cardState = 'selected';
              }

              return (
                <OptionCard
                  key={opt.id}
                  grade={gradeNum}
                  state={cardState}
                  leading={String.fromCharCode(65 + idx)}
                  disabled={isAnswerChecked || isCheckingAnswer}
                  onClick={() => onSelectOption(opt.id)}
                >
                  {opt.text}
                </OptionCard>
              );
            })}
          </div>

          {isAnswerChecked && (
            <AnswerFeedback
              isCorrect={Boolean(isOptionCorrect)}
              correctAnswerText={checkedFeedback?.correctAnswerText || resolveCorrectAnswerText(currentQ)}
              explanation={
                language === 'sw'
                  ? (checkedFeedback?.swahiliExplanation || currentQ.swahiliExplanation || checkedFeedback?.explanation || currentQ.explanation)
                  : (checkedFeedback?.explanation || currentQ.explanation)
              }
              language={language}
              gradeNum={gradeNum}
              xpAmount={null}
              showMascot={true}
              variant="card"
            />
          )}

          <div className="pt-2">
            {!isAnswerChecked ? (
              <ChunkyButton
                grade={gradeNum}
                variant={selectedOption && !isCheckingAnswer ? 'primary' : 'disabled'}
                disabled={!selectedOption || isCheckingAnswer}
                onClick={onCheckAnswer}
              >
                {isCheckingAnswer
                  ? (language === 'sw' ? 'Inakagua...' : 'Checking...')
                  : (language === 'sw' ? 'Kagua Jibu' : 'Check Answer')}
              </ChunkyButton>
            ) : (
              <ChunkyButton
                grade={gradeNum}
                variant={isOptionCorrect ? 'success' : 'danger'}
                onClick={onNextQuestion}
              >
                {language === 'sw' ? 'Endelea' : 'Continue'}
              </ChunkyButton>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-sm font-bold" style={{ color: tokens.mutedText }}>
            Loading diagnostic questions...
          </p>
        </div>
      )}
    </motion.div>
  );
};
