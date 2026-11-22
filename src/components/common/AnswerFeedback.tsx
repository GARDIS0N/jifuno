import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { CheckIcon, CloseIcon } from './JifunoIcons.js';
import { BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../mascot/Buddy.js';
import { JifunoMascot } from '../mascot/JifunoMascot.js';

export interface AnswerFeedbackProps {
  isCorrect: boolean;
  correctAnswerText?: string;
  explanation?: string;
  language?: 'en' | 'sw';
  gradeNum?: GradeTheme;
  xpAmount?: number | null;
  showMascot?: boolean;
  buddyAccessory?: BuddyAccessory;
  variant?: 'drawer' | 'card';
}

const PRAISE_LINES_EN = [
  'Great job! You found the right solution!',
  'Awesome! Your brain is growing stronger!',
  'Spot on! Keep up the super focus!',
  'Brilliant work! Ready for the next challenge!'
];

const PRAISE_LINES_SW = [
  'Umefanya vizuri sana! Endelea hivi!',
  'Safi kabisa! Akili yako inazidi kung’aa!',
  'Hongera! Umepata jibu sahihi!',
  'Kazi nzuri! Songa mbele kwa ujasiri!'
];

export function extractFirstSentence(text?: string | null): string {
  if (!text) return '';
  const cleaned = text.trim();
  const match = cleaned.match(/^.*?[.!?](?:\s|$)/);
  return match ? match[0].trim() : cleaned;
}

/**
 * Reusable AnswerFeedback component (src/components/common/AnswerFeedback.tsx)
 *
 * Uses soft green (#2FBF71 / #E6FAEE) for correct answers and
 * warm soft orange (#FF9F43 / #FFF3E0) for try-again answers — never harsh red.
 * Accessible via `role="status"` and `aria-live="polite"` with tick/cross icons.
 */
export const AnswerFeedback: React.FC<AnswerFeedbackProps> = ({
  isCorrect,
  correctAnswerText,
  explanation,
  language = 'en',
  gradeNum = '3',
  xpAmount = null,
  showMascot = false,
  buddyAccessory = 'none',
  variant = 'card'
}) => {
  const isSw = language === 'sw';
  const tokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(gradeNum);
  const buddyMeta = BUDDY_META[buddyId];

  const titleText = isCorrect
    ? isSw
      ? 'Hongera!'
      : 'Correct!'
    : isSw
    ? 'Karibu upate!'
    : 'Almost!';

  const praiseIndex = ((explanation?.length || 0) + (xpAmount || 0)) % PRAISE_LINES_EN.length;
  const rotatingPraise = isSw ? PRAISE_LINES_SW[praiseIndex] : PRAISE_LINES_EN[praiseIndex];

  const firstSentence = extractFirstSentence(explanation);
  const explanationText =
    firstSentence ||
    (isCorrect
      ? rotatingPraise
      : isSw
      ? `${buddyMeta.name} anasema: Kumbuka dokezo na jaribu tena.`
      : `${buddyMeta.name} says: Think about the clue and try again!`);

  const isCard = variant === 'card';
  const containerBg = isCard ? (isCorrect ? tokens.correctBg : tokens.wrongBg) : 'transparent';
  const containerBorder = isCard ? (isCorrect ? tokens.correctBorder : tokens.wrongBorder) : 'transparent';
  const textColor = isCorrect ? tokens.correctText : tokens.wrongText;

  return (
    <motion.div
      role="status"
      aria-live="polite"
      animate={gradeNum === '3' && !isCorrect ? { x: [-4, 4, -3, 3, 0] } : undefined}
      transition={{ duration: 0.35 }}
      style={
        isCard
          ? {
              backgroundColor: containerBg,
              borderColor: containerBorder,
              borderRadius: tokens.cardRadius,
              color: textColor
            }
          : { color: textColor }
      }
      className={isCard ? 'p-4 border-2 border-b-4' : 'w-full sm:w-auto'}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 flex-1">
          {isCorrect ? (
            <motion.div
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: [0.5, 1.15, 1], rotate: [-15, 10, 0] }}
              transition={{ type: 'spring', damping: 14, stiffness: 220 }}
              style={{
                backgroundColor: tokens.correctBorder,
                color: '#0A2E1A'
              }}
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 font-black"
              aria-hidden="true"
            >
              <CheckIcon size={22} color="#0A2E1A" animated />
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0.85 }}
              animate={{ scale: [0.85, 1.06, 1] }}
              transition={{ duration: 0.25 }}
              style={{
                backgroundColor: tokens.wrongBorder,
                color: '#4A2200'
              }}
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 font-black"
              aria-hidden="true"
            >
              <CloseIcon size={22} color="#4A2200" strokeWidth={3} />
            </motion.div>
          )}

          <div className="text-left space-y-1 flex-1">
            <span className="sr-only">
              {isCorrect
                ? typeof xpAmount === 'number' && xpAmount > 0
                  ? `Correct. Plus ${xpAmount} XP.`
                  : 'Correct.'
                : 'Almost. Check the tip.'}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-black"
                style={{ color: textColor }}
              >
                <span aria-hidden="true">{isCorrect ? '✓' : '✕'}</span>
                <span>{titleText}</span>
              </span>
              {isCorrect && <span aria-hidden="true" className="text-base">🎉</span>}
            </div>

            {!isCorrect && correctAnswerText && (
              <p className="text-sm sm:text-base font-extrabold" style={{ color: textColor }}>
                {isSw ? 'Jibu Sahihi' : 'Correct Answer'}: {correctAnswerText}
              </p>
            )}

            <p className="text-xs sm:text-sm font-semibold leading-relaxed max-w-md" style={{ color: textColor }}>
              {explanationText}
            </p>

            {isCorrect && typeof xpAmount === 'number' && xpAmount > 0 && (
              <p className="text-xs font-black num-lining" style={{ color: textColor }}>
                +{xpAmount} XP
              </p>
            )}
          </div>
        </div>

        {/* Grade Buddy Reaction (Celebrating on correct, Encouraging on wrong) */}
        {showMascot && (
          <div className="shrink-0 flex items-center justify-center" data-testid="answer-feedback-mascot">
            <JifunoMascot
              mascot={buddyId}
              grade={gradeNum}
              state={isCorrect ? 'celebrating' : 'encouraging'}
              size={58}
              accessory={buddyAccessory}
              ariaLabel={`${buddyMeta.name} ${isCorrect ? 'celebrating' : 'encouraging you'}`}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AnswerFeedback;
