import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';

interface Props {
  question: Question;
  selectedAnswer: any; // optionId
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  attemptId?: string;
}

export const ReadingComprehensionQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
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

  const isKiswahili = Boolean(
    question.subStrandId?.includes('kisw') ||
    question.id?.includes('-kisw-')
  );

  return (
    <div className="space-y-6">
      {/* Story Reading Passage */}
      {question.readingPassage && (
        <div className="p-4 md:p-5 rounded-3xl bg-card border border-line space-y-2 shadow-inner text-foreground">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <span>📖</span>
            <span>{isKiswahili ? 'Kifungu cha Kusoma' : 'Reading Passage'}</span>
          </div>
          <p className="text-sm md:text-base text-foreground leading-relaxed font-serif italic">
            "{question.readingPassage}"
          </p>
        </div>
      )}

      {/* Prompt */}
      <div className="space-y-1.5">
        <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug">
          <VocabularyExplainer text={question.prompt} />
        </h3>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {displayOptions.map(opt => {
          const isSelected = selectedAnswer === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
              className={`w-full p-4 rounded-2xl border-2 text-left font-bold transition-all cursor-pointer flex items-center justify-between min-h-[56px] ${
                isSelected
                  ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/40'
                  : 'border-line bg-card text-foreground hover:border-primary hover:bg-surface'
              } disabled:opacity-50`}
            >
              <span className="text-lg font-bold text-foreground leading-snug">{opt.text}</span>
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border shrink-0 ${
                  isSelected
                    ? 'border-primary bg-primary text-white font-black'
                    : 'border-line bg-surface text-muted-foreground'
                }`}
              >
                {isSelected ? '✓' : ''}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
