import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Sparkles, HelpCircle, HeartHandshake, Zap } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { Buddy, BuddyAccessory, BuddyCharacter, BuddyEmotion, BUDDY_META, getBuddyForGrade } from './Buddy.js';
import { Kasuku, KasukuMood } from './Kasuku.js';

/**
 * Canonical 7 reusable mascot interaction states across Jifuno.
 */
export type MascotState =
  | 'idle'
  | 'happy'
  | 'celebrating'
  | 'thinking'
  | 'encouraging'
  | 'surprised'
  | 'teaching';

export const MASCOT_STATES: MascotState[] = [
  'idle',
  'happy',
  'celebrating',
  'thinking',
  'encouraging',
  'surprised',
  'teaching'
];

export type MascotId = 'kasuku' | BuddyCharacter;

export interface JifunoMascotProps {
  mascot?: MascotId;
  grade?: GradeTheme | string;
  state?: MascotState;
  size?: number;
  accessory?: BuddyAccessory;
  speechText?: string;
  showStateBadge?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function mapMascotStateToBuddyEmotion(state: MascotState): BuddyEmotion {
  switch (state) {
    case 'celebrating':
      return 'celebrating';
    case 'thinking':
      return 'thinking';
    case 'encouraging':
      return 'oops';
    case 'surprised':
      return 'cheering';
    case 'teaching':
    case 'happy':
    case 'idle':
    default:
      return 'happy';
  }
}

export function mapMascotStateToKasukuMood(state: MascotState): KasukuMood {
  switch (state) {
    case 'celebrating':
      return 'celebrating';
    case 'thinking':
      return 'thinking';
    case 'encouraging':
      return 'oops';
    case 'surprised':
      return 'cheering';
    case 'teaching':
      return 'waving';
    case 'idle':
    case 'happy':
    default:
      return 'happy';
  }
}

/**
 * Unified expressive mascot wrapper bringing Kasuku and all 4 grade buddies
 * (Duma, Sungura, Twiga, Tai) to life across 7 reusable interaction states.
 */
export const JifunoMascot: React.FC<JifunoMascotProps> = ({
  mascot,
  grade = '3',
  state = 'happy',
  size = 76,
  accessory = 'none',
  speechText,
  showStateBadge = true,
  className = '',
  ariaLabel
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tokens = getGradeUiTokens(grade);
  const resolvedMascot: MascotId = mascot || getBuddyForGrade(grade);
  const mascotName =
    resolvedMascot === 'kasuku' ? 'Kasuku' : BUDDY_META[resolvedMascot].name;

  const stateAnim = reducedMotion
    ? undefined
    : state === 'celebrating'
    ? { y: [0, -7, 0], scale: [1, 1.05, 1] }
    : state === 'surprised'
    ? { scale: [1, 1.09, 1] }
    : state === 'encouraging'
    ? { rotate: [-2, 2, 0] }
    : state === 'teaching'
    ? { y: [0, -3, 0] }
    : undefined;

  const stateTransition =
    state === 'celebrating'
      ? { duration: 0.7, ease: 'easeInOut' as const }
      : { duration: 0.5, ease: 'easeOut' as const };

  const renderBadge = () => {
    if (!showStateBadge || state === 'idle' || state === 'happy') return null;

    let Icon = Sparkles;
    let badgeBg = tokens.primary;
    let badgeColor = tokens.primaryText;

    if (state === 'thinking') {
      Icon = HelpCircle;
      badgeBg = tokens.selectedBg;
      badgeColor = tokens.selectedText;
    } else if (state === 'encouraging') {
      Icon = HeartHandshake;
      badgeBg = tokens.wrongBg;
      badgeColor = tokens.wrongText;
    } else if (state === 'surprised') {
      Icon = Zap;
      badgeBg = tokens.primary;
      badgeColor = tokens.primaryText;
    } else if (state === 'teaching') {
      Icon = BookOpen;
      badgeBg = tokens.selectedBg;
      badgeColor = tokens.selectedText;
    } else if (state === 'celebrating') {
      Icon = Sparkles;
      badgeBg = tokens.correctBg;
      badgeColor = tokens.correctText;
    }

    return (
      <span
        style={{
          backgroundColor: badgeBg,
          color: badgeColor,
          borderTopColor: tokens.neutralBg,
          borderLeftColor: tokens.neutralBg,
          borderRightColor: tokens.neutralBg,
          borderBottomColor: tokens.neutralBg
        }}
        className="absolute -top-1 -right-1 w-6 h-6 rounded-full border-2 flex items-center justify-center shadow-xs pointer-events-none"
        aria-hidden="true"
      >
        <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    );
  };

  return (
    <motion.div
      animate={stateAnim}
      transition={stateTransition}
      className={`relative inline-flex flex-col items-center justify-center select-none ${className}`}
      data-mascot={resolvedMascot}
      data-mascot-state={state}
    >
      {resolvedMascot === 'kasuku' ? (
        <Kasuku
          mood={mapMascotStateToKasukuMood(state)}
          grade={grade}
          size={size}
          speechText={speechText}
        />
      ) : (
        <Buddy
          character={resolvedMascot}
          emotion={mapMascotStateToBuddyEmotion(state)}
          size={size}
          accessory={accessory}
          speechText={speechText}
          ariaLabel={ariaLabel || `${mascotName} (${state})`}
        />
      )}
      {renderBadge()}
    </motion.div>
  );
};

export default JifunoMascot;
