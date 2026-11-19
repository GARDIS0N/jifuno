import React, { useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

interface Props {
  question: Question;
  selectedAnswer: any; // constructed string
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
  language?: Language;
}

export const WordBuilderQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  language = getSavedLanguage()
}) => {
  const gradeUI = useGradeUI();
  const uiTokens = getGradeUiTokens(gradeUI.grade);
  const tokens = question.wordBuilderTokens?.scrambledTokens || [];
  const [selectedTokens, setSelectedTokens] = useState<string[]>(
    selectedAnswer ? String(selectedAnswer).split(' ').filter(Boolean) : []
  );

  const handleAddToken = (token: string) => {
    if (disabled) return;
    sound.playClick();
    const next = [...selectedTokens, token];
    setSelectedTokens(next);
    onSelectAnswer(next.join(' '));
  };

  const handleRemoveToken = (idxToRemove: number) => {
    if (disabled) return;
    sound.playClick();
    const next = selectedTokens.filter((_, idx) => idx !== idxToRemove);
    setSelectedTokens(next);
    onSelectAnswer(next.length > 0 ? next.join(' ') : null);
  };

  const handleReset = () => {
    if (disabled) return;
    sound.playClick();
    setSelectedTokens([]);
    onSelectAnswer(null);
  };

  const placedCountMap = selectedTokens.reduce((acc, t) => {
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-5">
      <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
        <VocabularyExplainer text={question.prompt} />
      </h3>

      {/* Target Construction Line */}
      <div
        style={{
          backgroundColor: uiTokens.neutralBg,
          borderColor: uiTokens.selectedBorder
        }}
        className="p-4 rounded-[18px] border-2 border-dashed min-h-[88px] flex flex-wrap items-center gap-2.5"
      >
        {selectedTokens.length === 0 ? (
          <span className="text-sm font-bold select-none" style={{ color: uiTokens.cardMutedText }}>
            {language === 'sw' ? 'Bonyeza maneno hapa chini kuunda sentensi' : 'Tap words below to build your sentence'}
          </span>
        ) : (
          selectedTokens.map((tok, idx) => (
            <button
              key={`${tok}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => handleRemoveToken(idx)}
              style={{
                backgroundColor: uiTokens.selectedBg,
                color: uiTokens.selectedText,
                borderTopColor: uiTokens.selectedBorder,
                borderLeftColor: uiTokens.selectedBorder,
                borderRightColor: uiTokens.selectedBorder,
                borderBottomColor: uiTokens.selectedEdge,
                fontFamily: "'Nunito', sans-serif"
              }}
              className="px-4 py-2.5 rounded-[14px] border-2 border-b-[4px] font-extrabold text-base flex items-center gap-2 cursor-pointer active:translate-y-[2px] active:border-b-[2px] motion-reduce:transition-none"
              title="Tap to remove"
            >
              <span>{tok}</span>
              <span className="text-xs font-black" aria-hidden="true">✕</span>
            </button>
          ))
        )}
      </div>

      {selectedTokens.length > 0 && !disabled && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleReset}
            style={{
              backgroundColor: uiTokens.neutralBg,
              color: uiTokens.neutralText,
              borderColor: uiTokens.neutralBorder
            }}
            className="text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 cursor-pointer"
          >
            {language === 'sw' ? 'Anza Upya ↺' : 'Clear ↺'}
          </button>
        </div>
      )}

      {/* Available Scrambled Chunky Word Tiles */}
      <div className="space-y-2">
        <span className="text-xs font-extrabold uppercase tracking-wider block" style={{ color: uiTokens.cardMutedText }}>
          {language === 'sw' ? 'Maneno Yanayopatikana:' : 'Available Words:'}
        </span>
        <div className="flex flex-wrap gap-2.5">
          {tokens.map((tok, idx) => {
            let countInTokens = 0;
            for (let i = 0; i <= idx; i++) {
              if (tokens[i] === tok) countInTokens++;
            }
            const isUsed = (placedCountMap[tok] || 0) >= countInTokens;

            return (
              <button
                key={`tok-${idx}`}
                type="button"
                disabled={disabled || isUsed}
                onClick={() => handleAddToken(tok)}
                style={{
                  backgroundColor: isUsed ? uiTokens.disabledBg : uiTokens.neutralBg,
                  color: isUsed ? uiTokens.disabledText : uiTokens.neutralText,
                  borderTopColor: isUsed ? uiTokens.disabledBorder : uiTokens.neutralBorder,
                  borderLeftColor: isUsed ? uiTokens.disabledBorder : uiTokens.neutralBorder,
                  borderRightColor: isUsed ? uiTokens.disabledBorder : uiTokens.neutralBorder,
                  borderBottomColor: isUsed ? uiTokens.disabledBorder : uiTokens.neutralEdge,
                  fontFamily: "'Nunito', sans-serif"
                }}
                className={`px-5 py-3 rounded-[14px] border-2 font-extrabold text-base transition-transform duration-100 min-h-[56px] ${
                  isUsed
                    ? 'border-b-2 cursor-not-allowed'
                    : 'border-b-[5px] cursor-pointer active:translate-y-[3px] active:border-b-[2px] motion-reduce:transition-none motion-reduce:active:translate-y-0'
                }`}
              >
                {tok}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
