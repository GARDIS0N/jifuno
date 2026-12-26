import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, HelpCircle, HeartHandshake, Moon, Trophy, Flame } from 'lucide-react';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { GradeTheme, normalizeGrade } from '../../utils/themeManager.js';
import { getGradeWorld, JIFUNO_BRAND_COLORS } from '../../config/gradeWorlds.js';
import { getApprovedKasukuPortrait } from '../../config/visualUniverseManifest.js';

export type KasukuMood =
  | 'idle'
  | 'happy'
  | 'excited'
  | 'waving'
  | 'welcoming'
  | 'cheering'
  | 'thinking'
  | 'curious'
  | 'encouraging'
  | 'surprised'
  | 'teaching'
  | 'oops'
  | 'sad'
  | 'disappointed'
  | 'sleepy'
  | 'sleeping'
  | 'celebrating'
  | 'leveling_up';

export interface KasukuProps {
  mood?: KasukuMood;
  grade?: GradeTheme | string | number | null;
  size?: number | string;
  className?: string;
  speechText?: string;
  speechPosition?: 'top' | 'right' | 'left';
  peeking?: boolean;
  /** 'auto' renders approved Visual Universe artwork with automatic SVG fallback */
  variant?: 'auto' | 'artwork' | 'svg';
}

function normalizeMoodCategory(mood: KasukuMood):
  | 'celebrate'
  | 'welcome'
  | 'think'
  | 'encourage'
  | 'sleep'
  | 'levelup'
  | 'happy' {
  switch (mood) {
    case 'celebrating':
    case 'cheering':
    case 'excited':
    case 'surprised':
      return 'celebrate';
    case 'leveling_up':
      return 'levelup';
    case 'waving':
    case 'welcoming':
      return 'welcome';
    case 'thinking':
    case 'curious':
    case 'teaching':
      return 'think';
    case 'oops':
    case 'sad':
    case 'disappointed':
    case 'encouraging':
      return 'encourage';
    case 'sleepy':
    case 'sleeping':
      return 'sleep';
    case 'idle':
    case 'happy':
    default:
      return 'happy';
  }
}

/**
 * Kasuku the Parrot — Official Jifuno Visual Universe Mascot (Grades 1–9).
 *
 * Uses approved Visual Universe artwork (`GLOBAL_K00` Master Kasuku and
 * `G1_POS_01` Grade 1 Welcome Pose) framed with each Grade World's identity,
 * mood-reactive animations, and automatic fallback to Jifuno's original SVG
 * illustration if artwork cannot load.
 */
export const Kasuku: React.FC<KasukuProps> = ({
  mood = 'happy',
  grade = '1',
  size = 120,
  className = '',
  speechText,
  speechPosition = 'top',
  peeking = false,
  variant = 'auto'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 120;
  const normalizedGrade = normalizeGrade(grade == null ? undefined : String(grade));
  const world = getGradeWorld(normalizedGrade);
  const moodCategory = normalizeMoodCategory(mood);

  const [imgFailed, setImgFailed] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);

  const useArtwork = variant !== 'svg' && !imgFailed && !peeking;
  const portraitVariant =
    normalizedGrade === '1' && (moodCategory === 'welcome' || moodCategory === 'happy' || moodCategory === 'celebrate')
      ? 'welcome'
      : 'master';
  const portraitAsset = getApprovedKasukuPortrait(normalizedGrade, portraitVariant);

  useEffect(() => {
    setImgFailed(false);
  }, [portraitAsset.path]);

  useEffect(() => {
    if (reducedMotion || moodCategory === 'sleep' || useArtwork) return;

    let blinkTimer: ReturnType<typeof setTimeout>;
    let openTimer: ReturnType<typeof setTimeout>;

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
  }, [reducedMotion, moodCategory, useArtwork]);

  // Mood-reactive motion (disabled when user prefers reduced motion)
  const floatAnim = reducedMotion
    ? {}
    : moodCategory === 'celebrate' || moodCategory === 'levelup'
    ? {
        y: [0, -7, 0],
        scale: [1, 1.05, 1],
        rotate: [-2, 2, -2],
        transition: { duration: 1.15, repeat: Infinity, ease: 'easeInOut' as const }
      }
    : moodCategory === 'welcome'
    ? {
        y: [0, -4, 0],
        rotate: [-2, 3, -2],
        transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' as const }
      }
    : moodCategory === 'encourage'
    ? {
        y: [0, -2, 0],
        rotate: [-2, 1, -2],
        transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const }
      }
    : moodCategory === 'sleep'
    ? {
        y: [0, 2, 0],
        transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const }
      }
    : {
        y: peeking ? [0, -3, 0] : [0, -5, 0],
        transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const }
      };

  // Limit speech bubble to 10 words max for clean readability
  const formattedSpeech = speechText
    ? speechText.split(/\s+/).slice(0, 10).join(' ')
    : '';

  const renderMoodBadge = () => {
    if (moodCategory === 'happy') return null;

    let Icon = Sparkles;
    let bg: string = JIFUNO_BRAND_COLORS.sunshineYellow;
    let fg: string = JIFUNO_BRAND_COLORS.forestGreen;

    if (moodCategory === 'levelup') {
      Icon = Trophy;
      bg = JIFUNO_BRAND_COLORS.sunshineYellow;
      fg = JIFUNO_BRAND_COLORS.forestGreen;
    } else if (moodCategory === 'celebrate') {
      Icon = Flame;
      bg = '#2FBF71';
      fg = '#FFFFFF';
    } else if (moodCategory === 'think') {
      Icon = HelpCircle;
      bg = '#E0F2FE';
      fg = '#0369A1';
    } else if (moodCategory === 'encourage') {
      Icon = HeartHandshake;
      bg = '#FFF3E0';
      fg = '#9A3412';
    } else if (moodCategory === 'sleep') {
      Icon = Moon;
      bg = '#E0E7FF';
      fg = '#3730A3';
    } else if (moodCategory === 'welcome') {
      Icon = Sparkles;
      bg = JIFUNO_BRAND_COLORS.sunshineYellow;
      fg = JIFUNO_BRAND_COLORS.forestGreen;
    }

    const badgePx = Math.max(20, Math.round(numSize * 0.26));

    return (
      <span
        style={{
          width: badgePx,
          height: badgePx,
          backgroundColor: bg,
          color: fg
        }}
        className="absolute -bottom-1 -right-1 rounded-full border-2 border-white flex items-center justify-center shadow-sm pointer-events-none"
        aria-hidden="true"
      >
        <Icon style={{ width: Math.round(badgePx * 0.56), height: Math.round(badgePx * 0.56) }} className="stroke-[2.5]" />
      </span>
    );
  };

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      data-mascot="kasuku"
      data-kasuku-mood={mood}
      data-kasuku-grade={normalizedGrade}
      style={{
        minWidth: numSize,
        minHeight: peeking ? Math.round(numSize * 0.72) : numSize,
        overflow: 'visible'
      }}
    >
      {/* Speech Bubble (Spring Pop-In) */}
      {formattedSpeech && (
        <motion.div
          initial={reducedMotion ? {} : { opacity: 0, scale: 0.85, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', damping: 16, stiffness: 240 }}
          className={`z-30 px-3.5 py-1.5 rounded-2xl bg-[#FFFDF2] border-2 border-[#14532D]/25 shadow-md text-[#14532D] text-xs font-extrabold text-center relative ${
            speechPosition === 'top' ? 'mb-2' : ''
          }`}
          style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
        >
          {formattedSpeech}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#FFFDF2] border-r-2 border-b-2 border-[#14532D]/25 rotate-45" />
        </motion.div>
      )}

      {useArtwork ? (
        <motion.div
          animate={floatAnim}
          style={{
            width: numSize,
            height: numSize,
            borderColor: world.accentColor,
            background: JIFUNO_BRAND_COLORS.warmCream
          }}
          className="relative rounded-full border-[3px] shadow-md overflow-visible flex items-center justify-center shrink-0"
        >
          <img
            src={portraitAsset.path}
            alt={`Kasuku (${world.worldName}, ${mood})`}
            width={numSize}
            height={numSize}
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover rounded-full select-none pointer-events-none"
            draggable={false}
          />
          {renderMoodBadge()}
        </motion.div>
      ) : (
        /* Fallback 100% Original Kasuku SVG Artwork */
        <motion.svg
          animate={floatAnim}
          width={numSize}
          height={peeking ? Math.round(numSize * 0.75) : numSize}
          viewBox={peeking ? '0 10 160 115' : '0 0 160 160'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-md select-none"
          role="img"
          aria-label={`Kasuku the parrot mascot in ${mood} mood`}
          style={{ overflow: 'visible' }}
        >
          {!peeking && (
            <ellipse cx="80" cy="148" rx="36" ry="8" fill="#1A1A2E" fillOpacity="0.14" />
          )}

          {(moodCategory === 'celebrate' || moodCategory === 'levelup') && (
            <g opacity="0.9">
              <line x1="80" y1="10" x2="80" y2="0" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
              <line x1="50" y1="20" x2="42" y2="12" stroke="#FF8A1F" strokeWidth="3" strokeLinecap="round" />
              <line x1="110" y1="20" x2="118" y2="12" stroke="#0D9488" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}

          {!peeking && (
            <g>
              <path d="M58 124 C44 138 34 148 42 152 C48 154 62 138 72 130 Z" fill="#14532D" />
              <path d="M50 126 C36 142 26 154 34 156 C42 157 56 142 64 132 Z" fill="#FACC15" />
              <path d="M66 125 C54 140 46 152 54 154 C60 154 72 138 78 128 Z" fill="#0D9488" />
            </g>
          )}

          <ellipse cx="82" cy="94" rx="42" ry="46" fill="#16A34A" />
          <ellipse cx="88" cy="100" rx="26" ry="32" fill="#FFFDF2" />

          {moodCategory === 'celebrate' || moodCategory === 'levelup' ? (
            <path d="M42 85 C22 58 12 44 20 40 C28 36 42 62 52 78 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          ) : moodCategory === 'think' ? (
            <path d="M42 92 C30 98 34 116 46 114 C54 112 60 100 52 88 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          ) : moodCategory === 'welcome' ? (
            <path d="M42 85 C18 52 10 38 18 32 C26 28 38 56 48 76 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          ) : (
            <path d="M44 88 C32 94 30 114 42 120 C52 124 58 108 52 92 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          )}

          {moodCategory === 'celebrate' || moodCategory === 'levelup' ? (
            <path d="M122 85 C142 58 152 44 144 40 C136 36 122 62 112 78 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          ) : moodCategory === 'encourage' ? (
            <path d="M118 90 C124 82 118 70 106 74 C98 78 102 96 114 96 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          ) : (
            <path d="M120 88 C132 94 134 114 122 120 C112 124 106 108 112 92 Z" fill="#14532D" stroke="#0D9488" strokeWidth="2" />
          )}

          <circle cx="86" cy="54" r="32" fill="#16A34A" />

          <path d="M84 24 C82 12 74 6 70 10 C68 14 76 22 80 26 Z" fill="#FACC15" />
          <path d="M88 23 C90 10 100 4 104 8 C106 12 96 20 92 26 Z" fill="#0D9488" />
          <path d="M86 24 C86 8 88 4 92 6 C94 10 90 20 88 26 Z" fill="#14532D" />

          <ellipse cx="76" cy="50" rx="10" ry="12" fill="#FFFFFF" />
          <ellipse cx="98" cy="50" rx="10" ry="12" fill="#FFFFFF" />

          {isBlinking || moodCategory === 'sleep' ? (
            <>
              <path d="M70 51 Q76 56 82 51" stroke="#1A1A2E" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M92 51 Q98 56 104 51" stroke="#1A1A2E" strokeWidth="3" strokeLinecap="round" fill="none" />
              {moodCategory === 'sleep' && (
                <text x="114" y="36" fill="#14532D" fontSize="14" fontWeight="bold" fontFamily="sans-serif">zZ</text>
              )}
            </>
          ) : moodCategory === 'think' ? (
            <>
              <circle cx="78" cy="46" r="5" fill="#1A1A2E" />
              <circle cx="100" cy="46" r="5" fill="#1A1A2E" />
              <circle cx="79" cy="45" r="1.5" fill="#FFFFFF" />
              <circle cx="101" cy="45" r="1.5" fill="#FFFFFF" />
            </>
          ) : moodCategory === 'encourage' ? (
            <>
              <ellipse cx="76" cy="51" rx="5" ry="4" fill="#1A1A2E" />
              <ellipse cx="98" cy="51" rx="5" ry="4" fill="#1A1A2E" />
              <path d="M71 42 Q76 45 81 42" stroke="#1A1A2E" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M93 42 Q98 45 103 42" stroke="#1A1A2E" strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="77" cy="50" r="5" fill="#1A1A2E" />
              <circle cx="99" cy="50" r="5" fill="#1A1A2E" />
              <circle cx="75" cy="48" r="1.8" fill="#FFFFFF" />
              <circle cx="97" cy="48" r="1.8" fill="#FFFFFF" />
            </>
          )}

          <circle cx="68" cy="58" r="5.5" fill="#FF6B8A" fillOpacity="0.8" />
          <circle cx="106" cy="58" r="5.5" fill="#FF6B8A" fillOpacity="0.8" />

          <path
            d="M84 54 C84 48 92 48 92 54 C94 66 88 74 86 76 C85 74 82 66 84 54 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1.5"
          />
          <path d="M85 62 C86 64 88 64 89 62" stroke="#854D0E" strokeWidth="1" strokeLinecap="round" />

          {!peeking && (
            <>
              <ellipse cx="74" cy="140" rx="7" ry="4" fill="#FACC15" />
              <ellipse cx="94" cy="140" rx="7" ry="4" fill="#FACC15" />
            </>
          )}

          {(moodCategory === 'celebrate' || moodCategory === 'levelup') && (
            <>
              <path d="M26 30 L29 22 L32 30 L40 33 L32 36 L29 44 L26 36 L18 33 Z" fill="#FACC15" />
              <path d="M136 28 L138 22 L140 28 L146 30 L140 32 L138 38 L136 32 L130 30 Z" fill="#FACC15" />
            </>
          )}
        </motion.svg>
      )}
    </div>
  );
};
