import React, { useState, useEffect } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { CoinIcon } from '../common/CoinIcon.js';

interface Props {
  question: Question;
  selectedAnswer: any;
  onSelectAnswer: (ans: any) => void;
  disabled?: boolean;
}

interface Denomination {
  value: number;
  label: string;
  type: 'COIN' | 'NOTE';
  color: string;
  textColor: string;
  borderColor: string;
  icon: string;
}

const DENOMINATIONS: Denomination[] = [
  { value: 1, label: 'KES 1', type: 'COIN', color: 'bg-reward-soft', textColor: 'text-reward-soft-text', borderColor: 'border-reward-soft-border', icon: 'COIN' },
  { value: 5, label: 'KES 5', type: 'COIN', color: 'bg-reward-soft', textColor: 'text-reward-soft-text', borderColor: 'border-reward-soft-border', icon: 'COIN' },
  { value: 10, label: 'KES 10', type: 'COIN', color: 'bg-success-soft', textColor: 'text-success-soft-text', borderColor: 'border-success-soft-border', icon: 'COIN' },
  { value: 20, label: 'KES 20', type: 'COIN', color: 'bg-success-soft', textColor: 'text-success-soft-text', borderColor: 'border-success-soft-border', icon: 'COIN' },
  { value: 50, label: 'KES 50', type: 'NOTE', color: 'bg-primary-soft', textColor: 'text-primary-soft-text', borderColor: 'border-primary-soft-border', icon: '💵' },
  { value: 100, label: 'KES 100', type: 'NOTE', color: 'bg-primary-soft', textColor: 'text-primary-soft-text', borderColor: 'border-primary-soft-border', icon: '💵' },
  { value: 200, label: 'KES 200', type: 'NOTE', color: 'bg-primary-soft', textColor: 'text-primary-soft-text', borderColor: 'border-primary-soft-border', icon: '💵' },
  { value: 500, label: 'KES 500', type: 'NOTE', color: 'bg-success-soft', textColor: 'text-success-soft-text', borderColor: 'border-success-soft-border', icon: '💵' }
];

export const KenyanMoneyQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false
}) => {
  // Determine target amount from question data
  const targetAmount: number = (() => {
    if (typeof question.numericAnswer?.value === 'number') {
      return question.numericAnswer.value;
    }
    // Attempt parse from prompt or explanation
    const match = question.prompt.match(/(?:KES|KSh|shilingi|Kshs\.?)\s*([0-9,]+)/i);
    if (match && match[1]) {
      return parseInt(match[1].replace(/,/g, ''), 10);
    }
    return 45; // Default standard amount
  })();

  const [tappedItems, setTappedItems] = useState<number[]>(() => {
    if (Array.isArray(selectedAnswer)) return selectedAnswer;
    return [];
  });

  const currentTotal = tappedItems.reduce((acc, curr) => acc + curr, 0);

  useEffect(() => {
    // Notify parent of current total
    onSelectAnswer(currentTotal > 0 ? currentTotal : null);
  }, [currentTotal]);

  const handleAddMoney = (value: number) => {
    if (disabled) return;
    sound.playClick();
    const updated = [...tappedItems, value];
    setTappedItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    if (disabled) return;
    sound.playClick();
    const updated = tappedItems.filter((_, i) => i !== index);
    setTappedItems(updated);
  };

  const handleClear = () => {
    if (disabled) return;
    sound.playClick();
    setTappedItems([]);
  };

  const isExactMatch = currentTotal === targetAmount;
  const isOver = currentTotal > targetAmount;

  return (
    <div className="space-y-6 text-left">
      {/* Prompt */}
      <div className="space-y-2">
        {question.storyScenario && (
          <div className="p-3.5 rounded-2xl bg-card border border-line text-xs text-foreground leading-relaxed flex items-start gap-2.5">
            <span className="text-base shrink-0">🛒</span>
            <p>{question.storyScenario}</p>
          </div>
        )}
        <h3 className="text-xl md:text-2xl font-black text-[#1E1B4B] leading-snug">
          <VocabularyExplainer text={question.prompt} />
        </h3>
      </div>

      {/* Target Amount vs Current Amount Display */}
      <div className="grid grid-cols-2 gap-3 p-4 rounded-3xl bg-card border-2 border-line shadow-inner">
        <div className="p-3 rounded-2xl bg-surface border border-line text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#6B6488] block">
            Target Amount
          </span>
          <span className="text-2xl md:text-3xl font-black text-reward-accessible mt-1 block">
            KES {targetAmount}
          </span>
        </div>

        <div
          className={`p-3 rounded-2xl border text-center transition-all ${
            isExactMatch
              ? 'bg-success-soft border-success shadow-md ring-2 ring-success'
              : isOver
              ? 'bg-error-soft border-error ring-2 ring-error'
              : 'bg-surface border-line'
          }`}
        >
          <span className="text-[10px] font-black uppercase tracking-wider text-[#6B6488] block">
            Your Total
          </span>
          <span
            className={`text-2xl md:text-3xl font-black mt-1 block ${
              isExactMatch
                ? 'text-success-soft-text'
                : isOver
                ? 'text-error-soft-text'
                : 'text-foreground'
            }`}
          >
            KES {currentTotal}
          </span>
        </div>
      </div>

      {/* Tapped Items Receipt / Breakdown */}
      <div className="p-4 rounded-2xl bg-surface border border-line space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            Money Added ({tappedItems.length} {tappedItems.length === 1 ? 'item' : 'items'}):
          </span>
          {tappedItems.length > 0 && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[11px] text-error hover:underline font-bold cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {tappedItems.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-2">
            Tap coins or notes below to add Kenyan Shillings to your payment.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {tappedItems.map((val, idx) => (
              <button
                key={`${val}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleRemoveItem(idx)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-line text-xs font-bold text-foreground hover:border-error hover:bg-error-soft transition-all cursor-pointer group"
                title="Tap to remove"
              >
                <span>{val >= 50 ? '💵' : <CoinIcon size={14} />}</span>
                <span>KES {val}</span>
                <span className="text-muted-foreground group-hover:text-error text-[10px]">✕</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Denominations Touch Grid */}
      <div className="space-y-2">
        <span className="text-xs font-black text-foreground uppercase tracking-wider block">
          Tap Money to Add:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DENOMINATIONS.map(denom => (
            <button
              key={denom.value}
              type="button"
              disabled={disabled}
              onClick={() => handleAddMoney(denom.value)}
              className={`p-3.5 rounded-2xl border-2 ${denom.borderColor} ${denom.color} flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 hover:brightness-110 min-h-[64px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400`}
            >
              <span className="text-2xl">{denom.type === 'COIN' ? <CoinIcon size={24} /> : denom.icon}</span>
              <span className={`text-sm font-black ${denom.textColor}`}>
                {denom.label}
              </span>
              <span className={`text-[9px] uppercase tracking-wider font-bold ${denom.textColor}`}>
                {denom.type === 'COIN' ? 'Coin' : 'Note'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
