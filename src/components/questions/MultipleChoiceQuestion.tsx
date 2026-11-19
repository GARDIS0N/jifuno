import { motion } from 'motion/react';
import { staggerContainerVariants, staggerItemVariants } from '../../motion/motionPresets.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { getCorrectOptionId } from '../../utils/answerValidation.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { OptionCard, OptionCardState } from '../ui/OptionCard.js';
import { Buddy, getBuddyForGrade } from '../mascot/Buddy.js';

interface Props {
  question: Question;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  disabled?: boolean;
  showResult?: boolean;
  attemptId?: string;
}

export const MultipleChoiceQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
  showResult = false,
  attemptId
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const [localAttemptId] = useState(() => `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
  const effectiveAttemptId = attemptId || localAttemptId;

  const displayOptions = useMemo(() => {
    return getShuffledOptions(
      question.options || [],
      `${effectiveAttemptId}_${question.id}`,
      question
    );
  }, [question.options, effectiveAttemptId, question.id, question.type]);

  const correctOptionId = getCorrectOptionId(question);

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div className="bg-card border-2 border-line rounded-2xl p-4 text-base text-foreground font-semibold flex items-center gap-3">
          <div className="shrink-0">
            <Buddy character={getBuddyForGrade(gradeUI.grade)} emotion="happy" size="sm" ariaLabel="Study buddy" />
          </div>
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
        className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1"
      >
        {displayOptions.map((opt, idx) => {
          const isSelected = selectedAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx);
          let cardState: OptionCardState = 'default';
          if (showResult) {
            if (opt.id === correctOptionId) cardState = 'correct';
            else if (isSelected) cardState = 'wrong';
          } else if (isSelected) {
            cardState = 'selected';
          }

          return (
            <motion.div key={opt.id} variants={staggerItemVariants} custom={reducedMotion}>
              <OptionCard
                grade={gradeUI.grade}
                state={cardState}
                leading={letter}
                disabled={disabled}
                onClick={() => {
                  sound.playClick();
                  onSelectAnswer(opt.id);
                }}
              >
                <VocabularyExplainer text={opt.text} />
              </OptionCard>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};
