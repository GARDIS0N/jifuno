import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';

interface Props {
  question: Question;
  selectedAnswer: string[] | null;
  onSelectAnswer: (orderIds: string[]) => void;
  disabled?: boolean;
  language?: Language;
}

export const OrderingQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
  language = getSavedLanguage()
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);
  const reducedMotion = useReducedMotionPreference();
  const options = question.options || [];
  const [items, setItems] = useState<{ id: string; text: string }[]>([]);

  useEffect(() => {
    if (selectedAnswer && selectedAnswer.length > 0) {
      const reordered = selectedAnswer
        .map(id => options.find(o => o.id === id))
        .filter(Boolean) as { id: string; text: string }[];
      setItems(reordered);
    } else {
      setItems([...options]);
      onSelectAnswer(options.map(o => o.id));
    }
  }, [question.id]);

  const moveItem = (index: number, direction: 'UP' | 'DOWN') => {
    if (disabled) return;
    const targetIdx = direction === 'UP' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    sound.playClick();
    const newItems = [...items];
    const temp = newItems[index];
    newItems[index] = newItems[targetIdx];
    newItems[targetIdx] = temp;

    setItems(newItems);
    onSelectAnswer(newItems.map(it => it.id));
  };

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div
          style={{
            backgroundColor: tokens.neutralBg,
            color: tokens.cardHeadingText,
            borderTopColor: tokens.neutralBorder,
            borderLeftColor: tokens.neutralBorder,
            borderRightColor: tokens.neutralBorder,
            borderBottomColor: tokens.neutralEdge,
            borderRadius: tokens.cardRadius
          }}
          className="border-2 border-b-[4px] p-4 text-base font-semibold flex items-start gap-2.5 shadow-sm"
        >
          <span className="text-lg shrink-0" aria-hidden="true">📖</span>
          <span>{question.storyScenario}</span>
        </div>
      )}

      <h3
        className="text-xl md:text-2xl font-black leading-snug"
        style={{ color: tokens.headingText, fontFamily: tokens.fontDisplay }}
      >
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <p className="text-sm font-bold" style={{ color: tokens.mutedText }}>
        {language === 'sw'
          ? 'Tumia mishale ya juu na chini kupanga hivi kwa mtiririko sahihi.'
          : 'Tap the up and down buttons to arrange these in the right order.'}
      </p>

      <div className="space-y-3 pt-1">
        {items.map((item, idx) => (
          <motion.div
            key={item.id}
            layout={!reducedMotion}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            style={{
              backgroundColor: tokens.neutralBg,
              color: tokens.cardHeadingText,
              borderTopColor: tokens.neutralBorder,
              borderLeftColor: tokens.neutralBorder,
              borderRightColor: tokens.neutralBorder,
              borderBottomColor: tokens.neutralEdge,
              borderRadius: tokens.buttonRadius,
              minHeight: Math.max(60, tokens.minTouchTarget)
            }}
            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 border-2 border-b-[5px] shadow-xs"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <span
                style={{
                  backgroundColor: tokens.primary,
                  color: tokens.primaryText
                }}
                className="w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center shrink-0 tabular-nums"
              >
                {idx + 1}
              </span>
              <span
                className="text-base sm:text-lg font-extrabold leading-snug break-words"
                style={{ color: tokens.cardHeadingText }}
              >
                <VocabularyExplainer text={item.text} />
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={disabled || idx === 0}
                onClick={() => moveItem(idx, 'UP')}
                style={{
                  backgroundColor: disabled || idx === 0 ? tokens.disabledBg : tokens.selectedBg,
                  color: disabled || idx === 0 ? tokens.disabledText : tokens.selectedText,
                  borderTopColor: disabled || idx === 0 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderLeftColor: disabled || idx === 0 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderRightColor: disabled || idx === 0 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderBottomColor: disabled || idx === 0 ? tokens.disabledBorder : tokens.selectedEdge
                }}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl border-2 border-b-[4px] disabled:cursor-not-allowed flex items-center justify-center cursor-pointer active:translate-y-[2px] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                title="Move up"
                aria-label="Move item up"
              >
                <ChevronUp className="w-5 h-5 stroke-[3]" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={disabled || idx === items.length - 1}
                onClick={() => moveItem(idx, 'DOWN')}
                style={{
                  backgroundColor:
                    disabled || idx === items.length - 1 ? tokens.disabledBg : tokens.selectedBg,
                  color:
                    disabled || idx === items.length - 1 ? tokens.disabledText : tokens.selectedText,
                  borderTopColor:
                    disabled || idx === items.length - 1 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderLeftColor:
                    disabled || idx === items.length - 1 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderRightColor:
                    disabled || idx === items.length - 1 ? tokens.disabledBorder : tokens.selectedBorder,
                  borderBottomColor:
                    disabled || idx === items.length - 1 ? tokens.disabledBorder : tokens.selectedEdge
                }}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl border-2 border-b-[4px] disabled:cursor-not-allowed flex items-center justify-center cursor-pointer active:translate-y-[2px] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                title="Move down"
                aria-label="Move item down"
              >
                <ChevronDown className="w-5 h-5 stroke-[3]" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
