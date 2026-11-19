import React, { useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

interface Props {
  question: Question;
  selectedAnswer: any;
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
}

export const NumberEntryQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);
  const [val, setVal] = useState<string>(
    selectedAnswer !== undefined && selectedAnswer !== null ? String(selectedAnswer) : ''
  );
  const unit = question.numericAnswer?.unit || '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setVal(raw);
    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      onSelectAnswer(parsed);
    } else {
      onSelectAnswer(null);
    }
  };

  const handleQuickKey = (num: string) => {
    if (disabled) return;
    sound.playClick();
    const next = val + num;
    setVal(next);
    const parsed = parseFloat(next);
    if (!isNaN(parsed)) {
      onSelectAnswer(parsed);
    }
  };

  const handleBackspace = () => {
    if (disabled || val.length === 0) return;
    sound.playClick();
    const next = val.slice(0, -1);
    setVal(next);
    const parsed = parseFloat(next);
    onSelectAnswer(!isNaN(parsed) && next.length > 0 ? parsed : null);
  };

  const handleClear = () => {
    if (disabled) return;
    sound.playClick();
    setVal('');
    onSelectAnswer(null);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        {question.storyScenario && (
          <div className="p-3.5 rounded-2xl bg-card border-2 border-line text-sm text-foreground font-semibold leading-relaxed flex items-start gap-2.5">
            <span className="text-base shrink-0" aria-hidden="true">📖</span>
            <p>{question.storyScenario}</p>
          </div>
        )}
        <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug font-display">
          <VocabularyExplainer text={question.prompt} />
        </h3>
      </div>

      {/* Number Display Input & Centered Chunky Keypad */}
      <div className="w-full flex flex-col items-center justify-center gap-3">
        <div className="relative w-full max-w-sm mx-auto">
          <input
            type="number"
            inputMode="numeric"
            pattern="[0-9]*"
            value={val}
            onChange={handleChange}
            disabled={disabled}
            placeholder="0"
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.selectedBorder,
              color: tokens.neutralText,
              fontFamily: "'Nunito', sans-serif"
            }}
            className="w-full text-center text-3xl font-black py-4 px-6 rounded-[18px] border-2 border-b-[4px] outline-none tracking-wider tabular-nums placeholder:opacity-50 min-h-[64px]"
          />
          {unit && (
            <span
              style={{
                backgroundColor: tokens.selectedBg,
                borderColor: tokens.selectedBorder,
                color: tokens.selectedText
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-xl border"
            >
              {unit}
            </span>
          )}
        </div>

        {/* Chunky tactile keypad using grade tokens (no dark slate island) */}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-sm mx-auto pt-1">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(k => {
            const isAction = k === 'C' || k === '⌫';
            return (
              <button
                key={k}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (k === 'C') handleClear();
                  else if (k === '⌫') handleBackspace();
                  else handleQuickKey(k);
                }}
                style={{
                  backgroundColor: isAction ? tokens.selectedBg : tokens.neutralBg,
                  color: isAction ? tokens.selectedText : tokens.neutralText,
                  borderTopColor: isAction ? tokens.selectedBorder : tokens.neutralBorder,
                  borderLeftColor: isAction ? tokens.selectedBorder : tokens.neutralBorder,
                  borderRightColor: isAction ? tokens.selectedBorder : tokens.neutralBorder,
                  borderBottomColor: isAction ? tokens.selectedEdge : tokens.neutralEdge,
                  fontFamily: "'Nunito', sans-serif"
                }}
                className="py-3.5 rounded-[14px] border-2 border-b-[5px] font-black text-xl tabular-nums transition-transform duration-100 select-none cursor-pointer active:translate-y-[3px] active:border-b-[2px] motion-reduce:transition-none motion-reduce:active:translate-y-0 min-h-[56px] disabled:opacity-60 disabled:cursor-not-allowed"
                aria-label={k === 'C' ? 'Clear' : k === '⌫' ? 'Backspace' : `Number ${k}`}
              >
                {k}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
