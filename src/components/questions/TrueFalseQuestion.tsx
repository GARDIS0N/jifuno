import { motion } from 'motion/react';
import { staggerContainerVariants, staggerItemVariants } from '../../motion/motionPresets.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { CheckIcon, CloseIcon } from '../common/JifunoIcons.js';
import React from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';

interface Props {
  question: Question;
  selectedAnswer: boolean | null;
  onSelectAnswer: (answer: boolean) => void;
  disabled?: boolean;
}

export const TrueFalseQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  const cardBorderClass = gradeUI.isGrade5
    ? 'rounded-[14px] border-[3px] border-[#0D0D0D]'
    : gradeUI.isGrade6
    ? 'rounded-[16px] border border-line'
    : 'rounded-2xl border-2 border-line';

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div className={`bg-card border-2 border-line p-3.5 text-sm text-foreground flex items-start gap-2.5 shadow-sm ${
          gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl'
        }`}>
          <span className="text-base shrink-0">📖</span>
          <span>{question.storyScenario}</span>
        </div>
      )}

      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <motion.div variants={staggerContainerVariants} initial="hidden" animate="show" custom={reducedMotion} className="grid grid-cols-2 gap-4 pt-4">
        {/* TRUE / KWELI Button */}
        <motion.button
          type="button"
          variants={staggerItemVariants}
          custom={reducedMotion}
          whileTap={reducedMotion ? {} : { scale: 0.96 }}
          disabled={disabled}
          onClick={() => {
            sound.playClick();
            onSelectAnswer(true);
          }}
          className={`flex flex-col items-center justify-center p-6 transition-all transform active:scale-98 min-h-[96px] ${cardBorderClass} ${
            gradeUI.isGrade5
              ? selectedAnswer === true
                ? 'bg-[#00B24C] text-white shadow-[3px_3px_0_#0D0D0D] ring-2 ring-[#0D0D0D]'
                : 'bg-white text-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] hover:bg-surface'
              : selectedAnswer === true
              ? 'border-success bg-success text-white shadow-xl ring-2 ring-success'
              : 'border-line bg-card text-foreground hover:border-success hover:bg-surface shadow-sm'
          } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <CheckIcon size={32} color="#10B981" className="mb-1.5" />
          <span className="text-xl font-black tracking-wide">
            {isKiswahili ? 'KWELI' : 'TRUE'}
          </span>
        </motion.button>

        {/* FALSE / SI KWELI Button */}
        <motion.button
          type="button"
          variants={staggerItemVariants}
          custom={reducedMotion}
          whileTap={reducedMotion ? {} : { scale: 0.96 }}
          disabled={disabled}
          onClick={() => {
            sound.playClick();
            onSelectAnswer(false);
          }}
          className={`flex flex-col items-center justify-center p-6 transition-all transform active:scale-98 min-h-[96px] ${cardBorderClass} ${
            gradeUI.isGrade5
              ? selectedAnswer === false
                ? 'bg-[#FF3B1F] text-white shadow-[3px_3px_0_#0D0D0D] ring-2 ring-[#0D0D0D]'
                : 'bg-white text-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] hover:bg-surface'
              : selectedAnswer === false
              ? 'border-error bg-error text-white shadow-xl ring-2 ring-error'
              : 'border-line bg-card text-foreground hover:border-error hover:bg-surface shadow-sm'
          } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <CloseIcon size={32} color="#EF4444" strokeWidth={3} className="mb-1.5" />
          <span className="text-xl font-black tracking-wide">
            {isKiswahili ? 'SI KWELI' : 'FALSE'}
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
};
