import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { getCorrectOptionId } from '../../utils/answerValidation.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { OptionCard, OptionCardState } from '../ui/OptionCard.js';

interface Props {
  question: Question;
  selectedAnswer: any; // optionId
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  showResult?: boolean;
  attemptId?: string;
}

export const ReadingComprehensionQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  showResult = false,
  attemptId
}) => {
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

  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  return (
    <div className="space-y-5">
      {question.readingPassage && (
        <div className="p-4 md:p-5 rounded-2xl bg-card border-2 border-line space-y-2 text-foreground">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
            <span aria-hidden="true">📖</span>
            <span>{isKiswahili ? 'Kifungu cha Kusoma' : 'Reading Passage'}</span>
          </div>
          <p className="text-sm md:text-base text-foreground leading-relaxed font-medium">
            "{question.readingPassage}"
          </p>
        </div>
      )}

      <h3 className="text-xl md:text-2xl font-black text-foreground leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <div className="space-y-3">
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
            <OptionCard
              key={opt.id}
              grade={gradeUI.grade}
              state={cardState}
              leading={letter}
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
            >
              {opt.text}
            </OptionCard>
          );
        })}
      </div>
    </div>
  );
};
