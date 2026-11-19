import { motion } from 'motion/react';
import { staggerContainerVariants, staggerItemVariants } from '../../motion/motionPresets.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { CheckIcon, CloseIcon } from '../common/JifunoIcons.js';
import React from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { OptionCard, OptionCardState } from '../ui/OptionCard.js';

interface Props {
  question: Question;
  selectedAnswer: boolean | null;
  onSelectAnswer: (answer: boolean) => void;
  disabled?: boolean;
  showResult?: boolean;
}

export const TrueFalseQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
  showResult = false
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  const getCardState = (value: boolean): OptionCardState => {
    const isSelected = selectedAnswer === value;
    if (showResult) {
      if (question.correctBoolean === value) return 'correct';
      if (isSelected) return 'wrong';
      return 'default';
    }
    return isSelected ? 'selected' : 'default';
  };

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div className="bg-card border-2 border-line rounded-2xl p-3.5 text-sm text-foreground font-semibold flex items-start gap-2.5">
          <span className="text-base shrink-0" aria-hidden="true">📖</span>
          <span>{question.storyScenario}</span>
        </div>
      )}

      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="show"
        custom={reducedMotion}
        className="grid grid-cols-2 gap-3.5 pt-2"
      >
        {/* TRUE / KWELI OptionCard */}
        <motion.div variants={staggerItemVariants} custom={reducedMotion}>
          <OptionCard
            grade={gradeUI.grade}
            state={getCardState(true)}
            disabled={disabled}
            leading={<CheckIcon size={20} color="#00A84F" />}
            onClick={() => {
              sound.playClick();
              onSelectAnswer(true);
            }}
            className="min-h-[76px]"
          >
            <span className="text-lg font-black tracking-wide whitespace-nowrap">
              {isKiswahili ? 'KWELI' : 'TRUE'}
            </span>
          </OptionCard>
        </motion.div>

        {/* FALSE / SI KWELI OptionCard */}
        <motion.div variants={staggerItemVariants} custom={reducedMotion}>
          <OptionCard
            grade={gradeUI.grade}
            state={getCardState(false)}
            disabled={disabled}
            leading={<CloseIcon size={20} color="#B45309" strokeWidth={3} />}
            onClick={() => {
              sound.playClick();
              onSelectAnswer(false);
            }}
            className="min-h-[76px]"
          >
            <span className="text-lg font-black tracking-wide whitespace-nowrap">
              {isKiswahili ? 'SI KWELI' : 'FALSE'}
            </span>
          </OptionCard>
        </motion.div>
      </motion.div>
    </div>
  );
};
