import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

export type MbwehaMood = 'calm' | 'waving' | 'peeking' | 'thinking' | 'cheering' | 'curious';

interface Props {
  mood?: MbwehaMood;
  size?: number | string;
  className?: string;
  speechText?: string;
}

/**
 * Mbweha the Fox — Grade 4 Storybook Companion
 * 100% Original SVG illustration of a charming Kenyan bat-eared fox.
 * Softer, calmer and storybook-like for 9-10 year old learners.
 *
 * Fallback fills:
 * - fur: #F28C28
 * - belly: #FFF1DC
 * - ear tips and tail tip: #1A1A2E
 * - eye: #1A1A2E
 * - scarf: #4F35C2 (signature deep purple storybook scarf)
 *
 * Moods: peeking, thinking, cheering, waving, curious, calm
 */
export const Mbweha: React.FC<Props> = ({
  mood = 'calm',
  size = 88,
  className = '',
  speechText
}) => {
  const reducedMotion = useReducedMotionPreference();
  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 88;

  // Gentle waving animation
  const waveAnim = (mood === 'waving' && !reducedMotion) ? {
    rotate: [0, 16, -6, 14, 0],
    transition: {
      duration: 1.8,
      repeat: Infinity,
      repeatDelay: 1.0,
      ease: 'easeInOut' as const
    }
  } : {};

  // Gentle cheering bob
  const cheerAnim = (mood === 'cheering' && !reducedMotion) ? {
    y: [0, -4, 0],
    transition: {
      duration: 1.2,
      repeat: Infinity,
      repeatDelay: 0.4,
      ease: 'easeInOut' as const
    }
  } : {};

  // Ambient gentle float for calm/curious
  const floatAnim = (!reducedMotion && mood !== 'peeking') ? {
    y: [0, -2.5, 0],
    transition: {
      duration: 3.2,
      repeat: Infinity,
      ease: 'easeInOut' as const
    }
  } : {};

  const isPeeking = mood === 'peeking';
  const svgHeight = isPeeking ? Math.round(numSize * 0.75) : numSize;

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      style={{
        minWidth: numSize,
        minHeight: svgHeight,
        overflow: 'visible'
      }}
    >
      {speechText && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="z-20 px-3.5 py-1.5 rounded-[16px] bg-[#F6EBDD] border border-[#DCC9AC] shadow-sm text-[#1A1A2E] text-xs font-bold max-w-[200px] text-center mb-1.5 relative leading-snug"
          style={{ fontFamily: "'Nunito', sans-serif" }}
        >
          {speechText}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#F6EBDD] border-r border-b border-[#DCC9AC] rotate-45" />
        </motion.div>
      )}

      <motion.div
        animate={mood === 'cheering' ? cheerAnim : floatAnim}
        className="w-full flex items-center justify-center"
      >
        <svg
          width={numSize}
          height={svgHeight}
          viewBox={isPeeking ? "0 22 150 115" : "0 0 150 150"}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={`Mbweha the fox companion in ${mood} posture`}
          style={{ overflow: 'visible' }}
        >
          {/* Soft Ground Shadow */}
          {!isPeeking && (
            <ellipse cx="75" cy="144" rx="36" ry="6" fill="#1A1A2E" fillOpacity="0.12" />
          )}

          {/* Large Bat-Ears with #1A1A2E Tips (Signature Kenyan Bat-Eared Fox) */}
          {/* Left Ear */}
          <g transform={mood === 'curious' ? 'rotate(-3 48 65)' : undefined}>
            <path d="M48 65 C28 30 28 8 44 6 C56 5 66 32 64 65 Z" fill="#F28C28" />
            <path d="M37 20 C33 13 36 7 44 6 C50 6 56 12 55 20 Z" fill="#1A1A2E" />
            <path d="M47 58 C36 34 36 18 45 15 C52 13 60 35 58 58 Z" fill="#FFE3BD" />
          </g>

          {/* Right Ear */}
          <g transform={mood === 'curious' ? 'rotate(5 102 65)' : undefined}>
            <path d="M102 65 C122 30 122 8 106 6 C94 5 84 32 86 65 Z" fill="#F28C28" />
            <path d="M113 20 C117 13 114 7 106 6 C100 6 94 12 95 20 Z" fill="#1A1A2E" />
            <path d="M103 58 C114 34 114 18 105 15 C98 13 90 35 92 58 Z" fill="#FFE3BD" />
          </g>

          {/* Bushy Tail with #1A1A2E Tip */}
          {!isPeeking && (
            <g>
              <path
                d="M96 118 C124 122 142 108 140 88 C138 76 122 82 110 94 C100 104 96 114 96 118 Z"
                fill="#F28C28"
              />
              {/* Tail Tip #1A1A2E */}
              <path
                d="M136 82 C142 86 140 92 134 96 C126 94 124 86 130 82 Z"
                fill="#1A1A2E"
              />
            </g>
          )}

          {/* Body */}
          {!isPeeking && (
            <path
              d="M48 98 C48 80 102 80 102 98 C102 128 92 140 75 140 C58 140 48 128 48 98 Z"
              fill="#F28C28"
            />
          )}

          {/* Belly Ruff / Chest #FFF1DC */}
          {!isPeeking && (
            <path
              d="M62 94 C62 86 88 86 88 94 C88 120 75 130 75 130 C75 130 62 120 62 94 Z"
              fill="#FFF1DC"
            />
          )}

          {/* Head */}
          <g transform={mood === 'thinking' ? 'rotate(-4 75 74)' : mood === 'curious' ? 'rotate(5 75 74)' : undefined}>
            <circle cx="75" cy="74" r="28" fill="#F28C28" />

            {/* White Cheek Tufts #FFF1DC */}
            <path d="M48 76 C38 76 40 88 52 86 C58 84 56 76 48 76 Z" fill="#FFF1DC" />
            <path d="M102 76 C112 76 110 88 98 86 C92 84 94 76 102 76 Z" fill="#FFF1DC" />

            {/* Snout #FFF1DC */}
            <ellipse cx="75" cy="80" rx="10" ry="7" fill="#FFF1DC" />
            {/* Nose #1A1A2E */}
            <path d="M72 76 Q75 74 78 76 L75 80 Z" fill="#1A1A2E" />

            {/* Expressive Eyes */}
            {mood === 'cheering' ? (
              /* Joyful crescent eyes */
              <>
                <path d="M60 70 Q64 64 68 70" stroke="#1A1A2E" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M82 70 Q86 64 90 70" stroke="#1A1A2E" strokeWidth="2.5" strokeLinecap="round" />
              </>
            ) : mood === 'thinking' ? (
              /* Thinking inquisitive eyes looking up */
              <>
                <ellipse cx="64" cy="68" rx="3.5" ry="4" fill="#1A1A2E" />
                <ellipse cx="86" cy="68" rx="3.5" ry="4" fill="#1A1A2E" />
                <circle cx="63" cy="66.5" r="1.3" fill="#FFFFFF" />
                <circle cx="85" cy="66.5" r="1.3" fill="#FFFFFF" />
                {/* Curious Brow */}
                <path d="M60 63 Q65 61 69 64" stroke="#1A1A2E" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M81 64 Q85 61 90 63" stroke="#1A1A2E" strokeWidth="1.2" strokeLinecap="round" />
              </>
            ) : mood === 'curious' ? (
              /* Curious wide eyes */
              <>
                <ellipse cx="63" cy="70" rx="4" ry="4.5" fill="#1A1A2E" />
                <ellipse cx="87" cy="70" rx="4" ry="4.5" fill="#1A1A2E" />
                <circle cx="62" cy="68" r="1.5" fill="#FFFFFF" />
                <circle cx="86" cy="68" r="1.5" fill="#FFFFFF" />
              </>
            ) : (
              /* Standard calm/waving/peeking eyes */
              <>
                <ellipse cx="64" cy="70" rx="3.5" ry="4" fill="#1A1A2E" />
                <ellipse cx="86" cy="70" rx="3.5" ry="4" fill="#1A1A2E" />
                <circle cx="63" cy="68.5" r="1.2" fill="#FFFFFF" />
                <circle cx="85" cy="68.5" r="1.2" fill="#FFFFFF" />
              </>
            )}

            {/* Calm Warm Smile */}
            <path
              d={mood === 'cheering' ? "M71 82 Q75 86 79 82" : "M72 82 Q75 84 78 82"}
              stroke="#1A1A2E"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>

          {/* Signature Storybook Scarf #4F35C2 wrapped around neck */}
          <g>
            {/* Scarf Collar Band */}
            <path
              d="M56 88 Q75 93 94 88 Q96 95 90 98 Q75 101 60 98 Q54 95 56 88 Z"
              fill="#4F35C2"
            />
            {/* Scarf Fold Lines */}
            <path d="M62 90 Q75 94 88 90" stroke="#35238F" strokeWidth="1" strokeLinecap="round" />
            {/* Scarf Hanging Tails */}
            <path
              d="M84 94 L87 112 Q89 116 93 115 L96 93 Z"
              fill="#4F35C2"
            />
            <path
              d="M89 96 L91 108 L95 107 L94 95 Z"
              fill="#35238F"
            />
          </g>

          {/* Front Paws / Arm Gestures by Mood */}
          {mood === 'waving' ? (
            <>
              {/* Left Paw Resting */}
              <ellipse cx="64" cy="134" rx="6" ry="4" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1" />
              {/* Right Waving Paw */}
              <motion.g
                style={{ transformOrigin: '88px 105px' }}
                animate={waveAnim}
              >
                <ellipse cx="96" cy="96" rx="6.5" ry="7" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.5" />
              </motion.g>
            </>
          ) : mood === 'thinking' ? (
            <>
              {/* Left Paw Resting */}
              <ellipse cx="64" cy="134" rx="6" ry="4" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1" />
              {/* Right Paw to Chin */}
              <ellipse cx="82" cy="88" rx="6" ry="5.5" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.2" />
            </>
          ) : mood === 'cheering' ? (
            <>
              {/* Both Paws Raised in Air */}
              <ellipse cx="54" cy="85" rx="6.5" ry="7" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.5" />
              <ellipse cx="96" cy="85" rx="6.5" ry="7" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.5" />
            </>
          ) : isPeeking ? (
            <>
              {/* Cute Paws Resting on Bottom Ledge */}
              <ellipse cx="60" cy="104" rx="8" ry="5.5" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.2" />
              <ellipse cx="90" cy="104" rx="8" ry="5.5" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1.2" />
            </>
          ) : (
            <>
              {/* Standard Paws Resting Calmly */}
              <ellipse cx="65" cy="136" rx="6" ry="4" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1" />
              <ellipse cx="85" cy="136" rx="6" ry="4" fill="#FFF1DC" stroke="#F28C28" strokeWidth="1" />
            </>
          )}
        </svg>
      </motion.div>
    </div>
  );
};

