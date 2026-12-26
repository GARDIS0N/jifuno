import React from 'react';
import { motion } from 'motion/react';
import { Check, Gift, Lock, Play, Star } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { BuddyAccessory } from '../mascot/Buddy.js';
import { Kasuku } from '../mascot/Kasuku.js';

export type PathNodeState = 'completed' | 'mastered' | 'current' | 'available' | 'locked' | 'bonus_chest';

export interface PathNodeProps {
  title: string;
  state: PathNodeState;
  grade?: GradeTheme | string | null;
  stars?: number;
  language?: 'en' | 'sw';
  showBuddy?: boolean;
  buddyAccessory?: BuddyAccessory;
  onClick?: () => void;
  /** Optional colour override from a grade skin (structure remains identical) */
  accentBg?: string;
  accentEdge?: string;
  accentText?: string;
  /** Optional custom icon for current/completed node */
  icon?: React.ReactNode;
}

/**
 * Shared Duolingo-style chunky circular lesson node (Stage 7D + Prompt 9).
 * - Current node: larger (76px) pulsing ring with 'START' pill + optional Buddy saying 'Ready?'.
 * - Completed node: 68px with a tick icon and earned stars pill.
 * - Locked node: 68px flat grey with a lock icon.
 * - Bonus chest node: 68px treasure chest reward node at the end of a unit.
 */
export const PathNode: React.FC<PathNodeProps> = ({
  title,
  state,
  grade = '3',
  stars = 3,
  language = 'en',
  showBuddy = false,
  buddyAccessory = 'none',
  onClick,
  accentBg,
  accentEdge,
  accentText,
  icon
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tokens = getGradeUiTokens(grade);
  const isLocked = state === 'locked';
  const isCurrent = state === 'current';
  const isAvailable = state === 'available';
  const isCompleted = state === 'completed' || state === 'mastered';
  const isMastered = state === 'mastered';
  const isBonusChest = state === 'bonus_chest';

  const bg = isLocked
    ? tokens.disabledBg
    : isMastered
    ? '#FACC15'
    : isCompleted
    ? tokens.successBg
    : isBonusChest
    ? tokens.accent1
    : isAvailable
    ? accentBg || '#0D9488'
    : accentBg || tokens.primary;

  const edge = isLocked
    ? tokens.disabledBorder
    : isMastered
    ? '#CA8A04'
    : isCompleted
    ? tokens.successEdge
    : isAvailable
    ? accentEdge || '#0F766E'
    : accentEdge || tokens.primaryEdge;

  const text = isLocked
    ? tokens.disabledText
    : isMastered
    ? '#14532D'
    : isCompleted
    ? tokens.successText
    : isAvailable
    ? accentText || '#FFFFFF'
    : accentText || tokens.primaryText;

  return (
    <div className="relative flex flex-col items-center">
      {/* Small bouncing 'Start' bubble above the current node */}
      {isCurrent && (
        <motion.div
          animate={reducedMotion ? undefined : { y: [0, -5, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: edge,
            color: tokens.neutralText
          }}
          className="mb-2 px-3 py-1 rounded-xl border-2 font-black text-xs uppercase tracking-wider select-none"
        >
          {language === 'sw' ? 'ANZA' : 'START'}
        </motion.div>
      )}

      <div className="relative flex items-center justify-center">
        {/* Chunky Circular Node Button */}
        <button
          type="button"
          disabled={isLocked}
          onClick={onClick}
          style={{
            backgroundColor: bg,
            color: text,
            borderTopColor: edge,
            borderLeftColor: edge,
            borderRightColor: edge,
            borderBottomColor: edge
          }}
          aria-label={`${title} - ${
            isCompleted ? 'Completed' : isCurrent ? 'Current' : isBonusChest ? 'Bonus Chest' : 'Locked'
          }`}
          className={[
            'relative rounded-full flex items-center justify-center border-2 select-none transition-transform duration-100',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            isCurrent ? 'w-[76px] h-[76px]' : 'w-[68px] h-[68px]',
            isLocked
              ? 'border-b-2 cursor-not-allowed'
              : 'border-b-[6px] cursor-pointer active:translate-y-[4px] active:border-b-[2px] motion-reduce:transition-none motion-reduce:active:translate-y-0',
            isCurrent && !reducedMotion ? 'ring-4 ring-primary/35 animate-pulse' : ''
          ].join(' ')}
        >
          {isLocked ? (
            <Lock className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
          ) : isCompleted ? (
            icon || <Check className="w-7 h-7 stroke-[3]" aria-hidden="true" />
          ) : isBonusChest ? (
            icon || <Gift className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
          ) : (
            icon || <Play className="w-7 h-7 fill-current ml-0.5" aria-hidden="true" />
          )}

          {/* Stars badge on completed nodes */}
          {isCompleted && (
            <div
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder
              }}
              className="absolute -bottom-2.5 flex items-center justify-center gap-0.5 border-2 rounded-full px-2 py-0.5"
              aria-label={`${stars} stars`}
            >
              {[1, 2, 3].map(s => (
                <Star
                  key={s}
                  className="w-3 h-3"
                  style={{
                    color: s <= stars ? tokens.primaryEdge : tokens.disabledText,
                    fill: s <= stars ? tokens.primary : 'none'
                  }}
                  aria-hidden="true"
                />
              ))}
            </div>
          )}

          {/* Bonus Chest label pill */}
          {isBonusChest && (
            <span
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="absolute -bottom-2.5 px-2 py-0.5 rounded-full border-2 text-[10px] font-black uppercase"
            >
              {language === 'sw' ? 'Zawadi' : 'Bonus'}
            </span>
          )}
        </button>

        {/* Companion Kasuku standing beside the current node saying Ready? */}
        {isCurrent && showBuddy && (
          <div className="hidden sm:flex items-center gap-1.5 absolute left-[92px] top-1 pointer-events-none">
            <Kasuku
              mood="excited"
              grade={grade}
              size={46}
            />
            <span
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="px-2.5 py-1 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap shadow-xs"
            >
              {language === 'sw' ? 'Tayari?' : 'Ready?'}
            </span>
          </div>
        )}
      </div>

      {/* Node Title */}
      <div className="text-center mt-3 max-w-[140px]">
        <span
          className="text-xs font-extrabold line-clamp-2 block leading-tight"
          style={{ color: tokens.headingText }}
        >
          {title}
        </span>
      </div>
    </div>
  );
};

export default PathNode;
