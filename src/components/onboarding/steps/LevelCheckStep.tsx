import React from 'react';
import { motion } from 'motion/react';
import { Question } from '../../../types/cbe.js';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { getShuffledOptions } from '../../../utils/optionShuffler.js';
import { getCorrectOptionId, resolveCorrectAnswerText } from '../../../utils/answerValidation.js';
import { springTransition } from '../../../utils/motion.js';
import { AnswerFeedback } from '../../common/AnswerFeedback.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';

export interface LevelCheckStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  language: 'en' | 'sw';
  placementQuestions: Question[];
  currentQIndex: number;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isOptionCorrect: boolean | null;
  onSelectOption: (optionId: string) => void;
  onCheckAnswer: () => void;
  onNextQuestion: () => void;
}

export const LevelCheckStep: React.FC<LevelCheckStepProps> = ({
  gradeNum,
  styles,
  language,
  placementQuestions,
  currentQIndex,
  selectedOption,
  isAnswerChecked,
  isOptionCorrect,
  onSelectOption,
  onCheckAnswer,
  onNextQuestion
}) => {
  const currentQ = placementQuestions[currentQIndex];

  return (
    <motion.div
      key="level-check-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {gradeNum === '3' ? (
            <span className="text-xl">🦜</span>
          ) : gradeNum === '4' ? (
            <span className="text-xl">🦊</span>
          ) : gradeNum === '5' ? (
            <span className="text-xs font-mono font-black text-[#FFD60A] bg-[#0D0D0D] px-2 py-0.5 border border-[#0D0D0D]">
              TRIAL
            </span>
          ) : (
            <span className="text-xs font-mono font-bold text-[#4A34E0]">
              CALIBRATION
            </span>
          )}
          <span className={`text-xs font-bold ${gradeNum === '3' ? 'text-[#5B3FD9]' : gradeNum === '4' ? 'text-white' : gradeNum === '5' ? 'text-[#FFD60A]' : 'text-[#4A34E0]'}`}>
            {language === 'sw'
              ? `Swali la ${currentQIndex + 1} kati ya ${placementQuestions.length}`
              : `Question ${currentQIndex + 1} of ${placementQuestions.length}`}
          </span>
        </div>
        <span
          className={`text-xs font-black px-2.5 py-1 rounded-full border ${
            gradeNum === '3'
              ? 'text-[#1A1A2E] bg-[#FFC21A] border-[#FF6A00]'
              : gradeNum === '4'
              ? 'text-white bg-[#4F3CD0] border-[#FFC400]/60'
              : gradeNum === '5'
              ? 'text-[#0D0D0D] bg-[#FFD60A] border-[#0D0D0D]'
              : 'text-[#161622] bg-[#CFC7FF] border-[#4A34E0]'
          }`}
        >
          {language === 'sw' ? 'Uhakiki wa Haraka' : 'Quick Level Check'}
        </span>
      </div>

      {gradeNum === '4' && (
        <div className="rounded-[22px] overflow-hidden border border-[#4F3CD0] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
          <StorybookScene sceneId="market" height={120} parallax waveColor="#FFFFFF" />
          <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
            <Mbweha mood="peeking" size={140} />
          </div>
          <div className="p-2.5 text-center bg-white">
            <span className="text-[11px] font-bold text-[#6A4DFF] uppercase tracking-wider">
              {language === 'sw' ? 'Sura ya 3: Uhakiki wa Maarifa' : 'Chapter 3: Quick Skill Check'}
            </span>
          </div>
        </div>
      )}

      {currentQ ? (
        <div className="space-y-4">
          <div
            className={`p-4 text-left border ${
              gradeNum === '3'
                ? 'rounded-3xl bg-white border-2 border-[#FFC21A] shadow-sm'
                : gradeNum === '4'
                ? 'rounded-[22px] bg-white border-2 border-[#4F3CD0] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
                : gradeNum === '5'
                ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D]'
                : 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-xs'
            }`}
          >
            <p className={`text-base sm:text-lg font-bold leading-snug ${gradeNum === '5' ? 'text-[#0D0D0D]' : 'text-[#1E1B4B]'}`}>
              {language === 'sw' && currentQ.swahiliPrompt ? currentQ.swahiliPrompt : currentQ.prompt}
            </p>
          </div>

          <div className="space-y-2.5">
            {getShuffledOptions(currentQ.options || [], `onboarding_diagnostic_${currentQ.id}`).map(opt => {
              const isSelected = selectedOption === opt.id;
              let btnStyle = styles.optionButton.default;

              if (isAnswerChecked) {
                const isThisCorrect = opt.id === getCorrectOptionId(currentQ);
                if (isThisCorrect) {
                  btnStyle = styles.optionButton.correct;
                } else if (isSelected && !isThisCorrect) {
                  btnStyle = styles.optionButton.wrong;
                }
              } else if (isSelected) {
                btnStyle = styles.optionButton.selected;
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectOption(opt.id)}
                  className={`w-full min-h-[56px] p-3.5 border-2 text-left text-sm sm:text-base font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-between ${styles.optionButton.base} ${btnStyle}`}
                >
                  <span>{opt.text}</span>
                  {isAnswerChecked && opt.id === getCorrectOptionId(currentQ) && (
                    <span className={styles.optionButton.tick}>✓</span>
                  )}
                </button>
              );
            })}
          </div>

          {isAnswerChecked && (
            <AnswerFeedback
              isCorrect={Boolean(isOptionCorrect)}
              correctAnswerText={resolveCorrectAnswerText(currentQ)}
              explanation={
                language === 'sw' && currentQ.swahiliExplanation
                  ? currentQ.swahiliExplanation
                  : currentQ.explanation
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
              <button
                type="button"
                onClick={onCheckAnswer}
                disabled={!selectedOption}
                className={`w-full min-h-[56px] py-3.5 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer disabled:cursor-not-allowed ${styles.primaryButton} ${styles.disabledButton}`}
              >
                {language === 'sw' ? 'Kagua Jibu' : 'Check Answer'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onNextQuestion}
                className={`w-full min-h-[56px] py-3.5 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer flex items-center justify-center gap-2 ${styles.primaryButton}`}
              >
                <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                <span>➔</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-muted-foreground text-sm">Loading diagnostic questions...</p>
        </div>
      )}
    </motion.div>
  );
};
