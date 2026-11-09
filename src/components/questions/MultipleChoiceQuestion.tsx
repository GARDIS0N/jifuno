import React, { useMemo, useState } from 'react';
import { Question } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { VocabularyExplainer } from '../common/VocabularyExplainer.js';
import { useGradeUI } from '../../utils/themeManager.js';

interface Props {
  question: Question;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  disabled?: boolean;
  attemptId?: string;
}

const GRADE_3_CIRCLE_COLORS = [
  'bg-[#FF6B8A] text-[#1A1A2E]', // A: Pink (tile-1)
  'bg-[#17B890] text-[#1A1A2E]', // B: Teal (tile-2)
  'bg-[#FF8A1F] text-[#1A1A2E]', // C: Orange (tile-3)
  'bg-[#7B79FF] text-[#1A1A2E]', // D: Periwinkle (tile-4)
  'bg-[#FF4D6A] text-[#1A1A2E]'  // E+: Coral (tile-5)
];

const GRADE_4_CIRCLE_COLORS = [
  'bg-[#E8707A] text-[#1A1A2E]', // A: Rose (tile-1)
  'bg-[#14A98A] text-[#1A1A2E]', // B: Teal (tile-2, Kiswahili)
  'bg-[#F28C28] text-[#1A1A2E]', // C: Amber (tile-3)
  'bg-[#6F6AF0] text-[#1A1A2E]', // D: Periwinkle (tile-4)
  'bg-[#E04860] text-[#1A1A2E]'  // E+: Coral (tile-5)
];

export const MultipleChoiceQuestion: React.FC<Props> = ({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled,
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

  const isG3 = gradeUI.isGrade3;
  const isG4 = gradeUI.isGrade4;
  const isG5 = gradeUI.isGrade5;

  return (
    <div className="w-full space-y-4">
      {question.storyScenario && (
        <div
          className={
            isG3
              ? 'bg-[#FFE3BD] border-2 border-[#E2CFAE] rounded-2xl p-3.5 text-sm text-[#1A1A2E] font-medium flex items-start gap-2.5 shadow-sm'
              : isG4
              ? 'bg-[#EBDCC6] border border-[#DCC9AC] rounded-[18px] p-3.5 text-sm text-[#1A1A2E] font-medium flex items-start gap-2.5 shadow-sm'
              : isG5
              ? 'bg-[#F5C437] border-[3px] border-[#0D0D0D] rounded-[14px] p-3.5 text-sm text-[#1A1A1A] font-black flex items-start gap-2.5 shadow-[4px_4px_0_#0D0D0D]'
              : 'bg-[#E8E8F0] border border-[#D6D6E2] rounded-[16px] p-3.5 text-sm text-[#161622] font-medium flex items-start gap-2.5 shadow-xs'
          }
        >
          <span className="text-base shrink-0">📖</span>
          <span>{question.storyScenario}</span>
        </div>
      )}

      <h3
        className={
          isG3 || isG4
            ? 'text-xl md:text-2xl font-black text-[#1A1A2E] leading-snug font-display'
            : isG5
            ? 'text-xl md:text-2xl font-black text-[#1A1A1A] leading-snug uppercase font-display tracking-tight'
            : 'text-xl md:text-2xl font-black text-[#161622] leading-snug font-display'
        }
      >
        <VocabularyExplainer text={question.prompt} />
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
        {displayOptions.map((opt, idx) => {
          const isSelected = selectedAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx); // A, B, C, D

          if (isG3) {
            // Grade 3: Huge pill (min 64px), rounded 28px, squish animation, colored A/B/C/D circle with dark text
            const circleColor = GRADE_3_CIRCLE_COLORS[idx % GRADE_3_CIRCLE_COLORS.length];
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  sound.playClick();
                  onSelectAnswer(opt.id);
                }}
                className={`flex items-center gap-3.5 p-4 rounded-[28px] border-2 text-left font-bold transition-all duration-150 transform active:scale-[0.96] min-h-[64px] ${
                  isSelected
                    ? 'border-[#5B3FD9] bg-[#FFE3BD] text-[#1A1A2E] shadow-md ring-4 ring-[#5B3FD9]/20'
                    : 'border-[#E2CFAE] bg-white text-[#1A1A2E] shadow-sm hover:border-[#5B3FD9] hover:bg-[#FFE3BD]/30'
                } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 shadow-sm transition-transform duration-100 ${circleColor}`}
                >
                  {letter}
                </div>
                <div className="flex-1">
                  <span className="text-base sm:text-lg font-bold text-[#1A1A2E] leading-snug">
                    <VocabularyExplainer text={opt.text} />
                  </span>
                </div>
              </button>
            );
          }

          if (isG4) {
            // Grade 4: Large rounded rows (rounded-[20px], min 58px) with colored letter chips, gentle depress feel
            const circleColor = GRADE_4_CIRCLE_COLORS[idx % GRADE_4_CIRCLE_COLORS.length];
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  sound.playClick();
                  onSelectAnswer(opt.id);
                }}
                className={`flex items-center gap-3.5 p-4 rounded-[20px] border-2 text-left font-bold transition-all duration-150 transform active:translate-y-0.5 active:scale-[0.99] min-h-[58px] ${
                  isSelected
                    ? 'border-[#4F35C2] bg-[#EBDCC6] text-[#1A1A2E] shadow-sm ring-3 ring-[#4F35C2]/20'
                    : 'border-[#DCC9AC] bg-white text-[#1A1A2E] shadow-sm hover:border-[#4F35C2] hover:bg-[#EBDCC6]/30'
                } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-sm transition-transform duration-100 ${circleColor}`}
                >
                  {letter}
                </div>
                <div className="flex-1">
                  <span className="text-base sm:text-lg font-bold text-[#1A1A2E] leading-snug">
                    <VocabularyExplainer text={opt.text} />
                  </span>
                </div>
              </button>
            );
          }

          if (isG5) {
            // Grade 5: Chunky Arcade buttons with square letter blocks, translate-down on press, hard offset shadows
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  sound.playClick();
                  onSelectAnswer(opt.id);
                }}
                className={`flex items-center gap-3.5 p-4 rounded-[14px] border-[3px] border-[#0D0D0D] text-left font-bold transition-all duration-100 transform active:translate-x-[3px] active:translate-y-[3px] min-h-[58px] ${
                  isSelected
                    ? 'bg-[#F5C437] text-[#1A1A1A] shadow-[2px_2px_0_#0D0D0D] ring-4 ring-[#0D0D0D]/20'
                    : 'bg-white text-[#1A1A1A] shadow-[5px_5px_0_#0D0D0D] hover:bg-[#D9CBB5]/30 active:shadow-[1px_1px_0_#0D0D0D]'
                } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div
                  className={`w-11 h-11 rounded-[10px] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] flex items-center justify-center font-black text-lg shrink-0 transition-all ${
                    isSelected ? 'bg-[#0D0D0D] text-[#F5C437]' : 'bg-[#5A48D8] text-white'
                  }`}
                  style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                >
                  {letter}
                </div>
                <div className="flex-1">
                  <span className="text-base sm:text-lg font-bold text-[#1A1A1A] leading-snug">
                    <VocabularyExplainer text={opt.text} />
                  </span>
                </div>
              </button>
            );
          }

          // Grade 6: Clean modern mature style (White cards, 1px border #D6D6E2, radio-like letter chip, dark #161622 text)
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                sound.playClick();
                onSelectAnswer(opt.id);
              }}
              className={`flex items-center gap-3.5 p-3.5 sm:p-4 rounded-[14px] text-left transition-all min-h-[56px] ${
                isSelected
                  ? 'border-2 border-[#4B3FC4] bg-[#4B3FC4]/6 text-[#161622] shadow-xs'
                  : 'border border-[#D6D6E2] bg-white text-[#161622] hover:border-[#4B3FC4] hover:bg-[#F4F4F8] shadow-xs'
              } ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  isSelected
                    ? 'bg-[#4B3FC4] text-white shadow-xs'
                    : 'bg-[#E8E8F0] border border-[#D6D6E2] text-[#161622]'
                }`}
              >
                {letter}
              </div>
              <div className="flex-1">
                <span className="text-base sm:text-lg font-bold text-[#161622] leading-snug">
                  <VocabularyExplainer text={opt.text} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
