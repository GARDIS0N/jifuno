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

export const ScenarioQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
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

  return (
    <div className="w-full space-y-4">
      {/* Kenyan Scenario Card (16px+ body with Buddy avatar) */}
      <div className="bg-card border-2 border-line rounded-2xl p-4 space-y-2 text-foreground">
        <div className="flex items-center justify-between gap-2 text-foreground text-xs font-black uppercase tracking-wider">
          <div className="flex items-center gap-2">
            <span className="text-base" aria-hidden="true">🇰🇪</span>
            <span>Kenyan Real-Life Scenario</span>
          </div>
          <Buddy character={getBuddyForGrade(gradeUI.grade)} emotion="happy" size="sm" ariaLabel="Study buddy" />
        </div>
        {question.storyScenario && (
          <p className="text-base text-foreground font-semibold leading-relaxed">
            "{question.storyScenario}"
          </p>
        )}
        {question.kenyanCulturalContext && (
          <div className="border-t border-line pt-2 text-xs text-muted-foreground font-semibold">
            Context: {question.kenyanCulturalContext}
          </div>
        )}
      </div>

      <h3 className="text-xl md:text-2xl font-black text-foreground leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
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
