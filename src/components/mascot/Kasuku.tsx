import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

export type KasukuMood = 'happy' | 'cheering' | 'thinking' | 'oops';

interface Props {
  mood?: KasukuMood;
  size?: number | string;
  className?: string;
  speechText?: string;
  speechPosition?: 'top' | 'right' | 'left';
}

/**
 * Kasuku the Parrot — Grade 3 Mascot Guide
 * 100% Original SVG illustration of a friendly Kenyan parrot with 4 distinct moods.
 * Colors theme with Jifuno's grade palette (vibrant emerald green, sunny yellow, coral red, teal).
 */
export const Kasuku: React.FC<Props> = ({
  mood = 'happy',
  size = 120,
  className = '',
  speechText,
  speechPosition = 'top'
}) => {
  const reducedMotion = useReducedMotionPreference();

  // Floating bob animation for Kasuku
  const floatAnim = reducedMotion ? {} : {
    y: [0, -6, 0],
    rotate: mood === 'cheering' ? [-2, 2, -2] : [0, 1, 0],
    transition: {
      duration: mood === 'cheering' ? 1.4 : 2.6,
      repeat: Infinity,
      ease: 'easeInOut' as const
    }
  };

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      {/* Optional Speech Bubble */}
      {speechText && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className={`z-10 px-3.5 py-2 rounded-2xl bg-white border-2 border-primary/20 shadow-md text-foreground text-xs md:text-sm font-bold max-w-[200px] text-center mb-2 relative ${
            speechPosition === 'top' ? 'mb-2' : ''
          }`}
          style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}
        >
          {speechText}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-primary/20 rotate-45" />
        </motion.div>
      )}

      {/* Original Kasuku SVG Artwork */}
      <motion.svg
        animate={floatAnim}
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-md select-none"
        role="img"
        aria-label={`Kasuku the parrot mascot in ${mood} mood`}
      >
        {/* Shadow under mascot */}
        <ellipse cx="80" cy="148" rx="38" ry="8" fill="#1A1A2E" fillOpacity="0.12" />

        {/* Tail Feathers */}
        <path d="M60 125 C45 138 35 148 42 152 C48 154 62 138 72 130 Z" fill="#0D9488" />
        <path d="M52 128 C38 142 28 154 36 156 C44 157 58 142 66 132 Z" fill="#2DBE6C" />
        <path d="M68 126 C55 140 48 152 56 154 C62 154 74 138 80 128 Z" fill="#FFA24D" />

        {/* Body (Emerald Green Plumage) */}
        <ellipse cx="82" cy="94" rx="42" ry="46" fill="#2DBE6C" />

        {/* Chest Belly Patch (Sunny Golden Yellow) */}
        <ellipse cx="88" cy="100" rx="26" ry="32" fill="#FFC93C" />

        {/* Left Wing */}
        {mood === 'cheering' ? (
          <path d="M42 85 C24 62 14 50 20 44 C26 38 42 65 52 78 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        ) : mood === 'thinking' ? (
          <path d="M42 92 C32 100 36 118 48 116 C56 114 62 102 54 90 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        ) : (
          <path d="M44 88 C32 94 30 114 42 120 C52 124 58 108 52 92 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        )}

        {/* Right Wing */}
        {mood === 'cheering' ? (
          <path d="M122 85 C140 62 150 50 144 44 C138 38 122 65 112 78 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        ) : mood === 'oops' ? (
          <path d="M118 90 C124 82 118 70 106 74 C98 78 102 96 114 96 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        ) : (
          <path d="M120 88 C132 94 134 114 122 120 C112 124 106 108 112 92 Z" fill="#1F9E58" stroke="#167440" strokeWidth="2" />
        )}

        {/* Head */}
        <circle cx="86" cy="54" r="32" fill="#2DBE6C" />

        {/* Head Crest Feathers (Playful Tuft) */}
        <path d="M84 24 C82 12 74 6 70 10 C68 14 76 22 80 26 Z" fill="#FF5A6E" />
        <path d="M88 23 C90 10 100 4 104 8 C106 12 96 20 92 26 Z" fill="#FFC93C" />
        <path d="M86 24 C86 8 88 4 92 6 C94 10 90 20 88 26 Z" fill="#3CCFA4" />

        {/* Eye Area (Friendly White Masks) */}
        <ellipse cx="76" cy="50" rx="10" ry="12" fill="#FFFFFF" />
        <ellipse cx="98" cy="50" rx="10" ry="12" fill="#FFFFFF" />

        {/* Pupils & Expressions */}
        {mood === 'thinking' ? (
          <>
            <circle cx="78" cy="46" r="5" fill="#1A1A2E" />
            <circle cx="100" cy="46" r="5" fill="#1A1A2E" />
            <circle cx="79" cy="45" r="1.5" fill="#FFFFFF" />
            <circle cx="101" cy="45" r="1.5" fill="#FFFFFF" />
          </>
        ) : mood === 'oops' ? (
          <>
            <ellipse cx="76" cy="51" rx="5" ry="4" fill="#1A1A2E" />
            <ellipse cx="98" cy="51" rx="5" ry="4" fill="#1A1A2E" />
            <path d="M72 40 Q76 43 80 40" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
            <path d="M94 40 Q98 43 102 40" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="77" cy="50" r="5" fill="#1A1A2E" />
            <circle cx="99" cy="50" r="5" fill="#1A1A2E" />
            <circle cx="75" cy="48" r="1.8" fill="#FFFFFF" />
            <circle cx="97" cy="48" r="1.8" fill="#FFFFFF" />
          </>
        )}

        {/* Rosy Cheeks */}
        <circle cx="68" cy="58" r="5" fill="#FF5A6E" fillOpacity="0.45" />
        <circle cx="106" cy="58" r="5" fill="#FF5A6E" fillOpacity="0.45" />

        {/* Parrot Beak (Curved Coral Orange) */}
        <path d="M84 54 C84 48 92 48 92 54 C94 66 88 74 86 76 C85 74 82 66 84 54 Z" fill="#FFA24D" stroke="#E67E22" strokeWidth="1.5" />
        <path d="M85 62 C86 64 88 64 89 62" stroke="#D35400" strokeWidth="1" strokeLinecap="round" />

        {/* Feet / Perch */}
        <ellipse cx="74" cy="140" rx="7" ry="4" fill="#FFA24D" />
        <ellipse cx="94" cy="140" rx="7" ry="4" fill="#FFA24D" />

        {/* Little Sparkles for Cheering */}
        {mood === 'cheering' && (
          <>
            <path d="M26 30 L29 22 L32 30 L40 33 L32 36 L29 44 L26 36 L18 33 Z" fill="#FFC93C" />
            <path d="M136 28 L138 22 L140 28 L146 30 L140 32 L138 38 L136 32 L130 30 Z" fill="#FFC93C" />
          </>
        )}
      </motion.svg>
    </div>
  );
};
