import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

export type KasukuMood = 'happy' | 'waving' | 'cheering' | 'thinking' | 'oops' | 'sleepy' | 'celebrating';

interface Props {
  mood?: KasukuMood;
  size?: number | string;
  className?: string;
  speechText?: string;
  speechPosition?: 'top' | 'right' | 'left';
  peeking?: boolean;
}

/**
 * Kasuku the Parrot â€” Grade 3 Mascot Guide
 * 100% Original SVG illustration of a playful Kenyan parrot companion.
 * Color fills use the active grade theme tokens.
 * Moods: happy (idle bob + blink every 3-5s), waving, cheering, thinking, oops (gentle, never scary), sleepy, celebrating.
 */
export const Kasuku: React.FC<Props> = ({
  mood = 'happy',
  size = 120,
  className = '',
  speechText,
  speechPosition = 'top',
  peeking = false
}) => {
  const reducedMotion = useReducedMotionPreference();
  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 120;

  // Living mascot: subtle eye-blink cycle every 3-5 seconds
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (reducedMotion || mood === 'sleepy') return;

    let blinkTimer: any;
    let openTimer: any;

    const scheduleNextBlink = () => {
      const delay = 3200 + Math.random() * 2000;
      blinkTimer = setTimeout(() => {
        setIsBlinking(true);
        openTimer = setTimeout(() => {
          setIsBlinking(false);
          scheduleNextBlink();
        }, 160);
      }, delay);
    };

    scheduleNextBlink();

    return () => {
      clearTimeout(blinkTimer);
      clearTimeout(openTimer);
    };
  }, [reducedMotion, mood]);

  // Floating bob animation
  const floatAnim = reducedMotion ? {} : {
    y: peeking ? [0, -3, 0] : [0, -6, 0],
    rotate: mood === 'cheering' || mood === 'celebrating'
      ? [-2, 2, -2]
      : mood === 'waving'
      ? [-1, 2, -1]
      : mood === 'oops'
      ? [2, -1, 2]
      : [0, 1, 0],
    transition: {
      duration: mood === 'cheering' || mood === 'celebrating' ? 1.2 : 2.5,
      repeat: Infinity,
      ease: 'easeInOut' as const
    }
  };

  // Limit speech bubble to 8 words max per prompt spec
  const formattedSpeech = speechText
    ? speechText.split(' ').slice(0, 8).join(' ')
    : '';

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      style={{
        minWidth: numSize,
        minHeight: peeking ? Math.round(numSize * 0.72) : numSize,
        overflow: 'visible'
      }}
    >
      {/* Speech Bubble (Spring Pop-In, Max 8 Words) */}
      {formattedSpeech && (
        <motion.div
          initial={reducedMotion ? {} : { opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', damping: 14, stiffness: 220 }}
          className={`z-30 px-3.5 py-1.5 rounded-2xl bg-[var(--card)] border-2 border-[var(--border)] shadow-lg text-[var(--text)] text-xs font-bold text-center relative ${
            speechPosition === 'top' ? 'mb-2' : ''
          }`}
          style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
        >
          {formattedSpeech}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[var(--card)] border-r-2 border-b-2 border-[var(--border)] rotate-45" />
        </motion.div>
      )}

      {/* Kasuku SVG Artwork with Guaranteed Saturated Fills */}
      <motion.svg
        animate={floatAnim}
        width={numSize}
        height={peeking ? Math.round(numSize * 0.75) : numSize}
        viewBox={peeking ? "0 10 160 115" : "0 0 160 160"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-md select-none"
        role="img"
        aria-label={`Kasuku the parrot mascot in ${mood} mood`}
        style={{ overflow: 'visible' }}
      >
        {/* Soft ground shadow (hidden when peeking) */}
        {!peeking && (
          <ellipse cx="80" cy="148" rx="36" ry="8" fill="var(--background)" fillOpacity="0.14" />
        )}

        {/* Celebrating Star Rays */}
        {mood === 'celebrating' && (
          <g opacity="0.9">
            <line x1="80" y1="10" x2="80" y2="0" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <line x1="50" y1="20" x2="42" y2="12" stroke="var(--secondary)" strokeWidth="3" strokeLinecap="round" />
            <line x1="110" y1="20" x2="118" y2="12" stroke="var(--secondary)" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {/* Tail Feathers */}
        {!peeking && (
          <g>
            <path d="M58 124 C44 138 34 148 42 152 C48 154 62 138 72 130 Z" fill="var(--subject-kiswahili)" />
            <path d="M50 126 C36 142 26 154 34 156 C42 157 56 142 64 132 Z" fill="var(--secondary)" />
            <path d="M66 125 C54 140 46 152 54 154 C60 154 72 138 78 128 Z" fill="var(--primary)" />
          </g>
        )}

        {/* Body (Themed teal) */}
        <ellipse cx="82" cy="94" rx="42" ry="46" fill="var(--subject-kiswahili)" />

        {/* Chest Belly Patch (Crisp White #FFFFFF) */}
        <ellipse cx="88" cy="100" rx="26" ry="32" fill="var(--text)" />

        {/* Left Wing (Themed primary) */}
        {mood === 'cheering' || mood === 'celebrating' ? (
          <path d="M42 85 C22 58 12 44 20 40 C28 36 42 62 52 78 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : mood === 'thinking' ? (
          <path d="M42 92 C30 98 34 116 46 114 C54 112 60 100 52 88 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : mood === 'waving' ? (
          <path d="M42 85 C18 52 10 38 18 32 C26 28 38 56 48 76 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : (
          <path d="M44 88 C32 94 30 114 42 120 C52 124 58 108 52 92 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        )}

        {/* Right Wing (Themed primary) */}
        {mood === 'cheering' || mood === 'celebrating' ? (
          <path d="M122 85 C142 58 152 44 144 40 C136 36 122 62 112 78 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : mood === 'oops' ? (
          <path d="M118 90 C124 82 118 70 106 74 C98 78 102 96 114 96 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : mood === 'waving' ? (
          <path d="M120 88 C132 94 134 114 122 120 C112 124 106 108 112 92 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        ) : (
          <path d="M120 88 C132 94 134 114 122 120 C112 124 106 108 112 92 Z" fill="var(--primary)" stroke="var(--primary-dark)" strokeWidth="2" />
        )}

        {/* Head (Themed teal) */}
        <circle cx="86" cy="54" r="32" fill="var(--subject-kiswahili)" />

        {/* Head Crest Feathers (Playful Saturated Tuft) */}
        <path d="M84 24 C82 12 74 6 70 10 C68 14 76 22 80 26 Z" fill="var(--secondary)" />
        <path d="M88 23 C90 10 100 4 104 8 C106 12 96 20 92 26 Z" fill="var(--accent)" />
        <path d="M86 24 C86 8 88 4 92 6 C94 10 90 20 88 26 Z" fill="var(--tile-4)" />

        {/* Eye Mask Area (Crisp White Patches) */}
        <ellipse cx="76" cy="50" rx="10" ry="12" fill="var(--text)" />
        <ellipse cx="98" cy="50" rx="10" ry="12" fill="var(--text)" />

        {/* Pupils & Eye Expressions */}
        {isBlinking || mood === 'sleepy' ? (
          <>
            {/* Blinking or Sleepy Peaceful Closed Eyes */}
            <path d="M70 51 Q76 56 82 51" stroke="var(--background)" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M92 51 Q98 56 104 51" stroke="var(--background)" strokeWidth="3" strokeLinecap="round" fill="none" />
            {mood === 'sleepy' && (
              <text x="114" y="36" fill="var(--primary)" fontSize="14" fontWeight="bold" fontFamily="sans-serif">zZ</text>
            )}
          </>
        ) : mood === 'thinking' ? (
          <>
            <circle cx="78" cy="46" r="5" fill="var(--background)" />
            <circle cx="100" cy="46" r="5" fill="var(--background)" />
            <circle cx="79" cy="45" r="1.5" fill="var(--text)" />
            <circle cx="101" cy="45" r="1.5" fill="var(--text)" />
          </>
        ) : mood === 'oops' ? (
          <>
            <ellipse cx="76" cy="51" rx="5" ry="4" fill="var(--background)" />
            <ellipse cx="98" cy="51" rx="5" ry="4" fill="var(--background)" />
            <path d="M71 42 Q76 45 81 42" stroke="var(--background)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M93 42 Q98 45 103 42" stroke="var(--background)" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="77" cy="50" r="5" fill="var(--background)" />
            <circle cx="99" cy="50" r="5" fill="var(--background)" />
            <circle cx="75" cy="48" r="1.8" fill="var(--text)" />
            <circle cx="97" cy="48" r="1.8" fill="var(--text)" />
          </>
        )}

        {/* Rosy Cheeks (#FF6B8A Pink) */}
        <circle cx="68" cy="58" r="5.5" fill="var(--secondary)" fillOpacity="0.8" />
        <circle cx="106" cy="58" r="5.5" fill="var(--secondary)" fillOpacity="0.8" />

        {/* Parrot Beak (Themed gold) */}
        <path
          d="M84 54 C84 48 92 48 92 54 C94 66 88 74 86 76 C85 74 82 66 84 54 Z"
          fill="var(--accent)"
          stroke="var(--secondary)"
          strokeWidth="1.5"
        />
        <path d="M85 62 C86 64 88 64 89 62" stroke="var(--secondary)" strokeWidth="1" strokeLinecap="round" />

        {/* Feet / Perch (themed gold feet, hidden if peeking) */}
        {!peeking && (
          <>
            <ellipse cx="74" cy="140" rx="7" ry="4" fill="var(--accent)" />
            <ellipse cx="94" cy="140" rx="7" ry="4" fill="var(--accent)" />
          </>
        )}

        {/* Sparkles for Cheering / Celebrating */}
        {(mood === 'cheering' || mood === 'celebrating') && (
          <>
            <path d="M26 30 L29 22 L32 30 L40 33 L32 36 L29 44 L26 36 L18 33 Z" fill="var(--accent)" />
            <path d="M136 28 L138 22 L140 28 L146 30 L140 32 L138 38 L136 32 L130 30 Z" fill="var(--accent)" />
          </>
        )}
      </motion.svg>
    </div>
  );
};
