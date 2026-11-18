import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../utils/themeManager.js';
import { CheckIcon, CloseIcon } from './JifunoIcons.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';

export interface AnswerFeedbackProps {
  isCorrect: boolean;
  correctAnswerText?: string;
  explanation?: string;
  language?: 'en' | 'sw';
  gradeNum?: GradeTheme;
  xpAmount?: number | null;
  showMascot?: boolean;
  variant?: 'drawer' | 'card';
}

/**
 * Extract only the first sentence of an explanation, keeping feedback concise for children.
 */
export function extractFirstSentence(text?: string | null): string {
  if (!text) return '';
  const cleaned = text.trim();
  const match = cleaned.match(/^.*?[.!?](?:\s|$)/);
  return match ? match[0].trim() : cleaned;
}

/**
 * Reusable AnswerFeedback component (src/components/common/AnswerFeedback.tsx)
 *
 * Used in both DuolingoLessonModal (bottom drawer) and OnboardingFlow Quick Level Check (inline card).
 * - Preserves each grade's colors and shapes.
 * - Follows language setting:
 *   - English: "Correct!" and "Almost!"
 *   - Swahili: "Hongera!" and "Karibu upate!"
 * - Shows "+{xpAmount} XP" only when xpAmount > 0 (omitted in Quick Level Check where no XP is awarded).
 * - Shows the grade mascot reacting when `showMascot` is true (cheering when right, encouraging pose when wrong).
 * - Accessible via `role="status"` and `aria-live="polite"`, combining explicit words with a tick (`✓`) or cross (`✕`) icon.
 */
export const AnswerFeedback: React.FC<AnswerFeedbackProps> = ({
  isCorrect,
  correctAnswerText,
  explanation,
  language = 'en',
  gradeNum = '3',
  xpAmount = null,
  showMascot = false,
  variant = 'card'
}) => {
  const isSw = language === 'sw';
  const isG3 = gradeNum === '3';
  const isG4 = gradeNum === '4';
  const isG5 = gradeNum === '5';
  const isG6 = gradeNum === '6';

  const titleText = isCorrect
    ? isSw
      ? 'Hongera!'
      : 'Correct!'
    : isSw
    ? 'Karibu upate!'
    : 'Almost!';

  const firstSentence = extractFirstSentence(explanation);
  const explanationText =
    firstSentence ||
    (isCorrect
      ? isSw
        ? 'Umefanya vizuri sana! Endelea hivi!'
        : 'Great job! You found the right solution!'
      : isSw
      ? 'Kumbuka dokezo na jaribu tena.'
      : 'Think about the clues and try again.');

  const isCard = variant === 'card';

  const cardContainerClasses = isCard
    ? isG5
      ? isCorrect
        ? 'p-4 rounded-[16px] bg-[#00B24C] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-white'
        : 'p-4 rounded-[16px] bg-[#FF3B1F] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] text-white'
      : isG3
      ? isCorrect
        ? 'p-4 rounded-3xl bg-[#E8F8F0] border-2 border-[#00A84F] text-[#1A1A2E] shadow-sm'
        : 'p-4 rounded-3xl bg-[#FFF3C4] border-2 border-[#E0143C] text-[#1A1A2E] shadow-sm'
      : isG4
      ? isCorrect
        ? 'p-4 rounded-[22px] bg-[#00A84F] border-2 border-[#00A84F] text-white shadow-md'
        : 'p-4 rounded-[22px] bg-[#E0143C] border-2 border-[#E0143C] text-white shadow-md'
      : isCorrect
      ? 'p-4 rounded-[16px] bg-white border-2 border-[#0E9F4F] text-[#161622] shadow-xs'
      : 'p-4 rounded-[16px] bg-white border-2 border-[#D61F3A] text-[#161622] shadow-xs'
    : 'w-full sm:w-auto';

  const onDarkSurface = isG5 || (isG4 && isCard) || (!isCard && (isG3 || isG4 || isG5));

  return (
    <motion.div
      role="status"
      aria-live="polite"
      animate={isG3 && !isCorrect ? { x: [-6, 6, -4, 4, -2, 2, 0] } : undefined}
      transition={{ duration: 0.4 }}
      className={cardContainerClasses}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 flex-1">
          {isCorrect ? (
            <motion.div
              initial={{ scale: 0.5, rotate: -20 }}
              animate={{ scale: [0.5, 1.25, 1], rotate: [-20, 15, 0] }}
              transition={{ type: 'spring', damping: 12, stiffness: 200 }}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-md font-black relative overflow-hidden ${
                isG5
                  ? 'bg-[#0D0D0D] text-[#F5C437] border-2 border-white rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
                  : isG3
                  ? 'bg-[#1FA85A] text-white'
                  : isG4
                  ? 'bg-[#1E9E52] text-white border border-white/40'
                  : 'bg-[#178F45] text-white rounded-[14px]'
              }`}
              aria-hidden="true"
            >
              <CheckIcon size={22} color="#FFFFFF" animated />
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: [0.8, 1.08, 1] }}
              transition={{ duration: 0.3 }}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-md font-black ${
                isG5
                  ? 'bg-[#0D0D0D] text-white border-2 border-white rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
                  : isG3
                  ? 'bg-[#E0143C] text-white'
                  : isG4
                  ? 'bg-[#B91C1C] text-white border border-white/40'
                  : 'bg-[#D61F3A] text-white rounded-[14px]'
              }`}
              aria-hidden="true"
            >
              <CloseIcon size={22} color="#FFFFFF" strokeWidth={3} />
            </motion.div>
          )}

          <div className="text-left space-y-1 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 text-lg sm:text-xl font-black ${
                  onDarkSurface
                    ? 'text-white'
                    : isCorrect
                    ? isG6
                      ? 'text-[#0E7A3D]'
                      : 'text-[#0E7A3D]'
                    : 'text-[#B91C1C]'
                } ${isG5 ? 'uppercase' : ''}`}
              >
                <span aria-hidden="true">{isCorrect ? '✓' : '✕'}</span>
                <span>{titleText}</span>
              </span>
              {isCorrect && <span aria-hidden="true" className="text-base">🎉</span>}
            </div>

            {!isCorrect && correctAnswerText && (
              <p
                className={`text-sm sm:text-base font-bold ${
                  onDarkSurface ? 'text-white' : 'text-[#1E1B4B]'
                }`}
              >
                {isSw ? 'Jibu Sahihi' : 'Correct Answer'}: {correctAnswerText}
              </p>
            )}

            <p
              className={`text-xs sm:text-sm font-medium leading-relaxed max-w-md ${
                onDarkSurface ? 'text-white/95' : 'text-[#1E1B4B]'
              }`}
            >
              {explanationText}
            </p>

            {isCorrect && typeof xpAmount === 'number' && xpAmount > 0 && (
              <p
                className={`text-xs font-black ${
                  isG5
                    ? 'text-[#F5C437]'
                    : onDarkSurface
                    ? 'text-[#FFF3C4]'
                    : isG3
                    ? 'text-[#5B2EFF]'
                    : isG4
                    ? 'text-[#4F35C2]'
                    : 'text-[#4A34E0]'
                }`}
              >
                +{xpAmount} XP
              </p>
            )}
          </div>
        </div>

        {/* Grade Mascot Reaction (when showMascot is enabled, e.g. Quick Level Check) */}
        {showMascot && (
          <div className="shrink-0 flex items-center justify-center" data-testid="answer-feedback-mascot">
            {isG3 ? (
              <Kasuku mood={isCorrect ? 'cheering' : 'oops'} size={56} />
            ) : isG4 ? (
              <Mbweha mood={isCorrect ? 'cheering' : 'curious'} size={56} />
            ) : isG5 ? (
              <div className="px-2.5 py-1 rounded-[10px] bg-[#FFD60A] text-[#0D0D0D] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] text-[10px] font-black uppercase tracking-wider">
                {isCorrect ? '⚡ COMBO UP!' : '🛡️ TRY AGAIN'}
              </div>
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#CFC7FF] border border-[#D6D6E2] flex items-center justify-center text-lg">
                {isCorrect ? '🎯' : '💡'}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AnswerFeedback;
