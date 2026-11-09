import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

export type MbwehaMood = 'calm' | 'waving' | 'peeking';

interface Props {
  mood?: MbwehaMood;
  size?: number | string;
  className?: string;
  speechText?: string;
}

/**
 * Mbweha the Fox — Grade 4 Companion
 * 100% Original SVG illustration of a charming Kenyan bat-eared fox.
 * Softer, calmer and storybook-like for 9-10 year old learners.
 */
export const Mbweha: React.FC<Props> = ({
  mood = 'calm',
  size = 110,
  className = '',
  speechText
}) => {
  const reducedMotion = useReducedMotionPreference();
  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 110;

  const waveAnim = (mood === 'waving' && !reducedMotion) ? {
    rotate: [0, 14, -6, 12, 0],
    transition: {
      duration: 1.6,
      repeat: Infinity,
      repeatDelay: 1.2,
      ease: 'easeInOut' as const
    }
  } : {};

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      style={{
        minWidth: numSize,
        minHeight: mood === 'peeking' ? Math.round(numSize * 0.75) : numSize,
        overflow: 'visible'
      }}
    >
      {speechText && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="z-10 px-3 py-1.5 rounded-xl bg-white border border-[#4CC9A8]/30 shadow-sm text-foreground text-xs font-semibold max-w-[190px] text-center mb-1.5 relative"
          style={{ fontFamily: "'Nunito', sans-serif" }}
        >
          {speechText}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white border-r border-b border-[#4CC9A8]/30 rotate-45" />
        </motion.div>
      )}

      <svg
        width={numSize}
        height={mood === 'peeking' ? Math.round(numSize * 0.75) : numSize}
        viewBox={mood === 'peeking' ? "0 25 150 115" : "0 0 150 150"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Mbweha the fox companion in ${mood} posture`}
      >
        {/* Soft shadow */}
        {mood !== 'peeking' && (
          <ellipse cx="75" cy="142" rx="34" ry="6" fill="#1A1A2E" fillOpacity="0.1" />
        )}

        {/* Large Bat-Ears (Signature Kenyan Bat-Eared Fox) */}
        {/* Left Ear */}
        <path d="M48 65 C30 32 30 10 44 8 C54 7 66 32 64 65 Z" fill="#E8975F" />
        <path d="M47 58 C36 34 36 18 45 15 C52 13 60 35 58 58 Z" fill="#F8D3B8" />

        {/* Right Ear */}
        <path d="M102 65 C120 32 120 10 106 8 C96 7 84 32 86 65 Z" fill="#E8975F" />
        <path d="M103 58 C114 34 114 18 105 15 C98 13 90 35 92 58 Z" fill="#F8D3B8" />

        {/* Fluffy Bushy Tail */}
        {mood !== 'peeking' && (
          <path d="M96 118 C120 120 138 108 136 92 C134 82 120 86 110 96 C102 104 98 114 96 118 Z" fill="#D97A43" />
        )}
        {mood !== 'peeking' && (
          <path d="M128 88 C136 92 136 98 132 102 C126 100 124 94 128 88 Z" fill="#FFF2E8" />
        )}

        {/* Body */}
        {mood !== 'peeking' && (
          <path d="M50 100 C50 82 100 82 100 100 C100 128 92 138 75 138 C58 138 50 128 50 100 Z" fill="#E8975F" />
        )}
        {/* White Chest Ruff */}
        {mood !== 'peeking' && (
          <path d="M64 96 C64 88 86 88 86 96 C86 118 75 125 75 125 C75 125 64 118 64 96 Z" fill="#FFF8F2" />
        )}

        {/* Head */}
        <circle cx="75" cy="74" r="28" fill="#E8975F" />

        {/* White Cheek Tufts */}
        <path d="M48 76 C40 76 42 88 52 86 C58 84 56 76 48 76 Z" fill="#FFF8F2" />
        <path d="M102 76 C110 76 108 88 98 86 C92 84 94 76 102 76 Z" fill="#FFF8F2" />

        {/* Snout */}
        <ellipse cx="75" cy="80" rx="10" ry="7" fill="#FFF8F2" />
        <path d="M72 76 Q75 74 78 76 L75 80 Z" fill="#1A1A2E" />

        {/* Gentle Eyes */}
        <ellipse cx="64" cy="70" rx="3.5" ry="4" fill="#1A1A2E" />
        <ellipse cx="86" cy="70" rx="3.5" ry="4" fill="#1A1A2E" />
        <circle cx="63" cy="68.5" r="1.2" fill="#FFFFFF" />
        <circle cx="85" cy="68.5" r="1.2" fill="#FFFFFF" />

        {/* Calm smile */}
        <path d="M72 82 Q75 84 78 82" stroke="#1A1A2E" strokeWidth="1.2" strokeLinecap="round" />

        {/* Front Paws / Waving Paw */}
        {mood === 'waving' ? (
          <>
            <ellipse cx="64" cy="132" rx="6" ry="4" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1" />
            <motion.g
              style={{ transformOrigin: '88px 105px' }}
              animate={waveAnim}
            >
              <ellipse cx="94" cy="98" rx="6" ry="7" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1.5" />
            </motion.g>
          </>
        ) : mood === 'peeking' ? (
          <>
            <ellipse cx="62" cy="102" rx="8" ry="5" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1" />
            <ellipse cx="88" cy="102" rx="8" ry="5" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1" />
          </>
        ) : (
          <>
            <ellipse cx="65" cy="135" rx="6" ry="4" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1" />
            <ellipse cx="85" cy="135" rx="6" ry="4" fill="#FFF8F2" stroke="#D97A43" strokeWidth="1" />
          </>
        )}
      </svg>
    </div>
  );
};
