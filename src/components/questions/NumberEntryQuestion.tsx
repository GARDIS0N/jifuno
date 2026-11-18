import React, { useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';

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
  const [val, setVal] = useState<string>(selectedAnswer !== undefined && selectedAnswer !== null ? String(selectedAnswer) : '');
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
    <div className="space-y-6">
      {/* Question prompt & scenario */}
      <div className="space-y-2">
        {question.storyScenario && (
          <div className="p-3.5 rounded-2xl bg-card border border-line text-xs text-[#1E1B4B] leading-relaxed flex items-start gap-2.5 shadow-sm">
            <span className="text-base shrink-0">📖</span>
            <p>{question.storyScenario}</p>
          </div>
        )}
        <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug">
          <VocabularyExplainer text={question.prompt} />
        </h3>
      </div>

      {/* Number Display Input & Centered Keypad */}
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
            className="w-full text-center text-3xl font-black py-4 px-6 rounded-3xl bg-card border-2 border-primary focus:border-cta focus:ring-4 focus:ring-primary/20 text-foreground outline-none tracking-wider placeholder:text-muted-foreground transition-all shadow-sm min-h-[64px]"
          />
          {unit && (
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black uppercase tracking-wider text-foreground bg-surface px-2.5 py-1 rounded-xl border border-line">
              {unit}
            </span>
          )}
        </div>

        {/* Friendly Kid On-Screen Numeric Keypad for low-end mobile touch (Centered under display, 56px min tap targets) */}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-sm mx-auto pt-2">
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
                className={`py-4 rounded-2xl font-black text-xl transition-all select-none cursor-pointer active:scale-95 min-h-[56px] ${
                  isAction
                    ? 'bg-surface hover:brightness-95 text-foreground border-2 border-line shadow-sm'
                    : 'bg-card hover:bg-surface text-foreground border-2 border-line shadow-sm hover:border-primary'
                } disabled:opacity-60`}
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
