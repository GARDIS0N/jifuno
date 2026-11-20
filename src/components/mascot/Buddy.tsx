import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';
import {
  BuddyAccessory,
  BuddyCharacter,
  BuddyEmotion,
  BuddySize,
  BUDDY_META,
  resolveBuddySizePx
} from './buddies/types.js';
import { DumaSvg } from './buddies/DumaSvg.js';
import { SunguraSvg } from './buddies/SunguraSvg.js';
import { TwigaSvg } from './buddies/TwigaSvg.js';
import { TaiSvg } from './buddies/TaiSvg.js';

export type { BuddyCharacter, BuddyEmotion, BuddyAccessory, BuddySize } from './buddies/types.js';
export { BUDDY_META, BUDDY_CHARACTERS, BUDDY_EMOTIONS, BUDDY_ACCESSORIES, getBuddyForGrade } from './buddies/types.js';

export interface BuddyProps {
  character: BuddyCharacter;
  emotion?: BuddyEmotion;
  size?: BuddySize;
  accessory?: BuddyAccessory;
  speechText?: string;
  reducedMotionOverride?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Reusable <Buddy /> companion component (Prompt 5).
 * Renders Duma (Grade 3), Sungura (Grade 4), Twiga (Grade 5), or Tai (Grade 6)
 * with 6 emotions and layered accessories, respecting reduce-motion preferences.
 */
export const Buddy: React.FC<BuddyProps> = ({
  character,
  emotion = 'happy',
  size = 'md',
  accessory = 'none',
  speechText,
  reducedMotionOverride,
  className = '',
  ariaLabel
}) => {
  const systemReducedMotion = useReducedMotionPreference();
  const isReducedMotion = reducedMotionOverride ?? systemReducedMotion;
  const px = resolveBuddySizePx(size);
  const meta = BUDDY_META[character];

  const renderSvg = () => {
    switch (character) {
      case 'sungura':
        return <SunguraSvg emotion={emotion} accessory={accessory} />;
      case 'twiga':
        return <TwigaSvg emotion={emotion} accessory={accessory} />;
      case 'tai':
        return <TaiSvg emotion={emotion} accessory={accessory} />;
      case 'duma':
      default:
        return <DumaSvg emotion={emotion} accessory={accessory} />;
    }
  };

  const getMotionProps = () => {
    if (isReducedMotion) {
      return { animate: { x: 0, y: 0, rotate: 0, scale: 1 } };
    }

    if (emotion === 'cheering' || emotion === 'celebrating') {
      return {
        initial: character === 'duma' ? { x: -16, scale: 0.94 } : undefined,
        animate: {
          x: 0,
          y: [0, -9, 0],
          scale: [1, 1.04, 1],
          rotate: character === 'twiga' ? [-2, 2, -2] : 0
        },
        transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' as const }
      };
    }

    if (emotion === 'thinking' || emotion === 'oops') {
      return {
        animate: {
          rotate: character === 'sungura' ? [0, -4, 2, 0] : [0, -3, 3, 0]
        },
        transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const }
      };
    }

    if (emotion === 'sleepy') {
      return {
        animate: { scaleY: [1, 0.97, 1], y: [0, 2, 0] },
        transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const }
      };
    }

    // happy -> gentle idle bob
    return {
      animate: { y: [0, -3, 0] },
      transition: { duration: 3.0, repeat: Infinity, ease: 'easeInOut' as const }
    };
  };

  return (
    <div
      role="img"
      aria-label={ariaLabel || `${meta.name} the ${meta.species} feeling ${emotion}`}
      data-buddy={character}
      data-emotion={emotion}
      className={`inline-flex flex-col items-center select-none ${className}`}
    >
      {speechText && (
        <div className="mb-2 px-3.5 py-2 rounded-2xl bg-card border-2 border-line text-foreground text-xs sm:text-sm font-bold max-w-[230px] text-center leading-snug">
          {speechText}
        </div>
      )}

      <motion.div
        style={{ width: px, height: px }}
        className="flex items-center justify-center shrink-0"
        {...getMotionProps()}
      >
        {renderSvg()}
      </motion.div>
    </div>
  );
};

export default Buddy;
