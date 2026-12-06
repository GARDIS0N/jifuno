import React from 'react';
import { Question } from '../../types/cbe.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

interface Props {
  question: Question;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  disabled?: boolean;
}

export const FillBlankQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);
  const template = question.blankTemplate || question.prompt;
  const parts = template.split('[BLANK]');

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
        className="border-2 border-b-[5px] p-6 text-center space-y-4 shadow-md"
      >
        <div
          className="text-lg md:text-xl leading-relaxed font-bold"
          style={{ color: tokens.cardHeadingText }}
        >
          {parts[0]}
          <span className="inline-block mx-2 my-1">
            <input
              type="text"
              disabled={disabled}
              value={selectedAnswer || ''}
              onChange={(e) => onSelectAnswer(e.target.value)}
              placeholder="Type your answer..."
              aria-label="Fill in the blank answer"
              style={{
                backgroundColor: tokens.selectedBg,
                color: tokens.selectedText,
                borderTopColor: tokens.selectedBorder,
                borderLeftColor: tokens.selectedBorder,
                borderRightColor: tokens.selectedBorder,
                borderBottomColor: tokens.selectedEdge,
                minHeight: Math.max(56, tokens.minTouchTarget)
              }}
              className="border-2 border-b-[4px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl px-4 py-3 text-center font-black text-lg w-56 max-w-full shadow-inner transition-colors disabled:opacity-60"
            />
          </span>
          {parts[1] || ''}
        </div>

        <p className="text-xs font-bold" style={{ color: tokens.cardMutedText }}>
          Enter your answer in the highlighted box above.
        </p>
      </div>
    </div>
  );
};
