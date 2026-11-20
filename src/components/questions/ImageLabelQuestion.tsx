import React from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getCorrectOptionId } from '../../utils/answerValidation.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { OptionCard, OptionCardState } from '../ui/OptionCard.js';

interface Props {
  question: Question;
  selectedAnswer: any; // hotspotId or optionId
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  showResult?: boolean;
}

export const ImageLabelQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  showResult = false
}) => {
  const gradeUI = useGradeUI();
  const data = question.imageLabelData;
  const hotspots = data?.hotspots || [];
  const hasRealImage = Boolean(data?.imageUrl && !data.imageUrl.includes('placeholder'));

  const optionsToRender = hotspots.length > 0
    ? hotspots.map((spot: any, idx) => {
        let labelText = '';
        if (typeof spot.label === 'object' && spot.label !== null) {
          labelText = spot.label.en || spot.label.sw || String(spot.label);
        } else {
          labelText = String(spot.label || `Option ${String.fromCharCode(65 + idx)}`);
        }
        labelText = labelText.replace(/\[spot-[^\]]+\]/g, '').trim();
        return {
          id: spot.id || `opt-${idx + 1}`,
          text: labelText
        };
      })
    : (question.options || []).map((opt: any, idx) => ({
        id: opt.id || `opt-${idx + 1}`,
        text: String(opt.text || opt).replace(/\[spot-[^\]]+\]/g, '').trim()
      }));

  const correctOptionId = getCorrectOptionId(question);

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div className="bg-card border-2 border-line rounded-2xl p-3.5 text-sm text-foreground font-semibold flex items-start gap-2">
          <span className="text-base shrink-0" aria-hidden="true">🔬</span>
          <span>{question.storyScenario}</span>
        </div>
      )}

      <h3 className="text-xl md:text-2xl font-black text-foreground leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      {hasRealImage && data?.imageUrl && (
        <div className="relative w-full max-h-64 rounded-2xl bg-surface border-2 border-line overflow-hidden flex items-center justify-center p-2">
          <img
            src={data.imageUrl}
            alt={question.prompt}
            className="w-full h-auto max-h-60 object-contain rounded-xl"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {optionsToRender.map((opt, idx) => {
          const isSelected = selectedAnswer === opt.id || selectedAnswer === opt.text;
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
