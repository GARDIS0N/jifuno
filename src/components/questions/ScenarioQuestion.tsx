import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';

interface Props {
  question: Question;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  disabled?: boolean;
  attemptId?: string;
}

export const ScenarioQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
  attemptId
}) => {
  const [localAttemptId] = useState(() => `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
  const effectiveAttemptId = attemptId || localAttemptId;

  const displayOptions = useMemo(() => {
    return getShuffledOptions(
      question.options || [],
      `${effectiveAttemptId}_${question.id}`,
      question
    );
  }, [question.options, effectiveAttemptId, question.id, question.type]);

  return (
    <div className="w-full space-y-4">
      {/* Rich Kenyan Scenario Hero Card */}
      <div className="bg-card border-2 border-line rounded-2xl p-5 shadow-lg space-y-3 text-foreground">
        <div className="flex items-center gap-2 text-foreground text-xs font-black uppercase tracking-wider">
          <span className="text-base">🇰🇪</span>
          <span>Kenyan Real-Life Scenario Challenge</span>
        </div>
        {question.storyScenario && (
          <p className="text-sm md:text-base text-foreground font-medium leading-relaxed italic">
            "{question.storyScenario}"
          </p>
        )}
        <div className="border-t border-line pt-2 text-xs text-[#6B6488] font-medium">
          📍 Context: {question.kenyanCulturalContext}
        </div>
      </div>

      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
        {displayOptions.map((opt, idx) => {
          const isSelected = selectedAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx);

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
              className={`flex items-center gap-3.5 p-4 rounded-2xl border-2 text-left font-medium transition-all transform active:scale-98 min-h-[56px] ${
                isSelected
                  ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/40'
                  : 'border-line bg-card text-foreground hover:border-primary hover:bg-surface'
              } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-primary text-white font-black shadow-md'
                    : 'bg-surface border border-line text-muted-foreground'
                }`}
              >
                {letter}
              </div>
              <div className="flex-1">
                <span className="text-lg font-bold text-foreground leading-snug">{opt.text}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
