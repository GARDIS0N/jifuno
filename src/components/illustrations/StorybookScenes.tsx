import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

export type StorySceneId = 'savannah' | 'mtkenya' | 'lake' | 'market' | 'classroom';

interface Props {
  sceneId: StorySceneId;
  className?: string;
  height?: number | string;
  parallax?: boolean;
  waveColor?: string;
  showWave?: boolean;
}

/**
 * 5 Original Illustrated Storybook Kenyan Scenes for Grade 4
 * Gentle, warm, storybook aesthetic with 3 visual parallax layers:
 * - Far: Sky & distant horizons / mountains / background walls
 * - Mid: Main landscape / acacia / lake / market stalls / classroom chalkboard
 * - Near: Foreground reeds / grass / baskets / desks & curved bottom wave
 */
export const StorybookScene: React.FC<Props> = ({
  sceneId,
  className = '',
  height = 180,
  parallax = false,
  waveColor = 'var(--card, #FFFFFF)',
  showWave = true
}) => {
  const reducedMotion = useReducedMotionPreference();
  const enableDrift = parallax && !reducedMotion;

  // Parallax layer drift animations (transform only)
  const farDrift = enableDrift ? {
    x: [0, 4, 0],
    transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' as const }
  } : {};

  const midDrift = enableDrift ? {
    x: [0, -6, 0],
    transition: { duration: 5, repeat: Infinity, ease: 'easeInOut' as const }
  } : {};

  const nearDrift = enableDrift ? {
    x: [0, 8, 0],
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' as const }
  } : {};

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ height }}
      role="img"
      aria-label={`Kenyan storybook illustrated scene: ${sceneId}`}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {sceneId === 'mtkenya' ? (
          /* Mount Kenya Peaks at Dusk with Tea Terraces */
          <>
            <defs>
              <linearGradient id="mkDuskSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E1480" />
                <stop offset="60%" stopColor="#4429C7" />
                <stop offset="100%" stopColor="#5B3FE0" />
              </linearGradient>
            </defs>
            {/* Layer 1: Far Sky & Distant Mountain Ridges */}
            <motion.g animate={farDrift}>
              <rect width="400" height="200" fill="url(#mkDuskSky)" />
              {/* Soft Evening Star & Moon */}
              <circle cx="320" cy="40" r="14" fill="#FFC400" fillOpacity="0.4" />
              <circle cx="320" cy="40" r="8" fill="#FFFFFF" />
              <circle cx="90" cy="35" r="1.5" fill="#FFFFFF" fillOpacity="0.8" />
              <circle cx="160" cy="25" r="1.2" fill="#FFFFFF" fillOpacity="0.8" />
              {/* Distant Mountain Ridge */}
              <path d="M20 140 L110 65 L180 135 L250 50 L330 140 L420 145 L-20 145 Z" fill="#35238F" fillOpacity="0.6" />
            </motion.g>

            {/* Layer 2: Midground Peaks with Snow & Tea Terraces */}
            <motion.g animate={midDrift}>
              {/* Batian / Nelion Snow Peaks */}
              <path d="M110 65 L100 85 L120 85 Z" fill="#FFFFFF" />
              <path d="M250 50 L238 72 L262 72 Z" fill="#FFFFFF" />
              {/* Lush Tea Terraces on Foothills */}
              <path d="M-20 155 Q100 125 220 148 T420 142 L420 200 L-20 200 Z" fill="#0E9F8E" />
              <path d="M-20 170 Q120 142 260 165 T420 160 L420 200 L-20 200 Z" fill="#14A98A" />
            </motion.g>

            {/* Layer 3: Near Forest Border */}
            <motion.g animate={nearDrift}>
              <path d="M-10 185 Q90 172 190 186 T410 180 L410 200 L-10 200 Z" fill="#1E9E52" />
            </motion.g>
          </>
        ) : sceneId === 'lake' ? (
          /* Lake Naivasha / Nakuru with Teal Waters & Flamingos */
          <>
            <defs>
              <linearGradient id="lakeTealSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#006E78" />
                <stop offset="60%" stopColor="#00B89C" />
                <stop offset="100%" stopColor="#00C2A0" />
              </linearGradient>
              <linearGradient id="lakeWaterDeep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00C2A0" />
                <stop offset="100%" stopColor="#006E78" />
              </linearGradient>
            </defs>
            {/* Layer 1: Far Sky & Escarpment Silhouette */}
            <motion.g animate={farDrift}>
              <rect width="400" height="200" fill="url(#lakeTealSky)" />
              {/* Distant Rift Valley Escarpment */}
              <path d="M-20 120 Q120 92 260 112 T420 102 L420 140 L-20 140 Z" fill="#0E9F8E" fillOpacity="0.45" />
            </motion.g>

            {/* Layer 2: Midground Shimmering Water & Flamingos */}
            <motion.g animate={midDrift}>
              <rect y="122" width="400" height="78" fill="url(#lakeWaterDeep)" />
              {/* Pink Flamingos Flock */}
              <circle cx="150" cy="140" r="3.5" fill="#E8707A" />
              <path d="M150 143 Q153 135 156 139" stroke="#E8707A" strokeWidth="1.6" />
              <line x1="150" y1="143" x2="150" y2="152" stroke="#E8707A" strokeWidth="1" />

              <circle cx="170" cy="142" r="3.5" fill="#E8707A" />
              <path d="M170 145 Q173 137 176 141" stroke="#E8707A" strokeWidth="1.6" />
              <line x1="170" y1="145" x2="170" y2="154" stroke="#E8707A" strokeWidth="1" />

              <circle cx="190" cy="139" r="3" fill="#E8707A" />
              <path d="M190 142 Q193 135 195 139" stroke="#E8707A" strokeWidth="1.5" />
            </motion.g>

            {/* Layer 3: Near Papyrus Reeds */}
            <motion.g animate={nearDrift}>
              <path d="M10 200 L15 148 M18 200 L23 142 M27 200 L31 152 M375 200 L370 145 M384 200 L380 138 M392 200 L389 146" stroke="#0E9F8E" strokeWidth="2.5" strokeLinecap="round" />
            </motion.g>
          </>
        ) : sceneId === 'market' ? (
          /* Vibrant Kenyan Open-Air Market with Kiondo Baskets */
          <>
            <defs>
              <linearGradient id="marketDuskSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E1480" />
                <stop offset="50%" stopColor="#6A4DFF" />
                <stop offset="100%" stopColor="#5B3FE0" />
              </linearGradient>
            </defs>
            {/* Layer 1: Far Sky & Distant Trees */}
            <motion.g animate={farDrift}>
              <rect width="400" height="200" fill="url(#marketDuskSky)" />
              <ellipse cx="200" cy="50" rx="30" ry="30" fill="#F2A900" fillOpacity="0.3" />
              <path d="M-10 135 Q100 115 200 130 T410 125 L410 200 L-10 200 Z" fill="#DCC9AC" fillOpacity="0.4" />
            </motion.g>

            {/* Layer 2: Midground Stalls with Striped Canopies */}
            <motion.g animate={midDrift}>
              {/* Stall 1 (Rose / White Stripes) */}
              <path d="M25 65 L165 65 L155 95 L15 95 Z" fill="#E8707A" />
              <path d="M45 65 L70 65 L60 95 L35 95 Z" fill="#FFFFFF" fillOpacity="0.9" />
              <path d="M95 65 L120 65 L110 95 L85 95 Z" fill="#FFFFFF" fillOpacity="0.9" />

              {/* Stall 2 (Teal / Amber Stripes) */}
              <path d="M225 60 L365 60 L355 90 L215 90 Z" fill="#14A98A" />
              <path d="M250 60 L275 60 L265 90 L240 90 Z" fill="#F28C28" />
              <path d="M300 60 L325 60 L315 90 L290 90 Z" fill="#F28C28" />

              {/* Wooden Stall Frame Legs */}
              <line x1="25" y1="95" x2="25" y2="170" stroke="#4A4A6A" strokeWidth="2.5" />
              <line x1="155" y1="95" x2="155" y2="170" stroke="#4A4A6A" strokeWidth="2.5" />
              <line x1="225" y1="90" x2="225" y2="170" stroke="#4A4A6A" strokeWidth="2.5" />
              <line x1="355" y1="90" x2="355" y2="170" stroke="#4A4A6A" strokeWidth="2.5" />
            </motion.g>

            {/* Layer 3: Near Baskets of Fruit & Vegetables */}
            <motion.g animate={nearDrift}>
              {/* Woven Kiondo Baskets */}
              <ellipse cx="90" cy="155" rx="22" ry="14" fill="#F28C28" />
              <circle cx="85" cy="148" r="6" fill="#F2A900" />
              <circle cx="97" cy="148" r="6" fill="#E04860" />

              <ellipse cx="290" cy="155" rx="24" ry="14" fill="#DCC9AC" stroke="#4A4A6A" strokeWidth="1" />
              <ellipse cx="290" cy="148" rx="16" ry="6" fill="#1E9E52" />
            </motion.g>
          </>
        ) : sceneId === 'classroom' ? (
          /* Kenyan Classroom with Chalkboard & CBC Learning Desks */
          <>
            <defs>
              <linearGradient id="classroomWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E1480" />
                <stop offset="50%" stopColor="#4429C7" />
                <stop offset="100%" stopColor="#5B3FE0" />
              </linearGradient>
            </defs>
            {/* Layer 1: Far Classroom Wall & Chalkboard */}
            <motion.g animate={farDrift}>
              <rect width="400" height="200" fill="url(#classroomWall)" />
              {/* Large Green Classroom Chalkboard */}
              <rect x="70" y="30" width="260" height="95" rx="6" fill="#006E78" stroke="#FFC400" strokeWidth="3" />
              {/* Chalk Notes on Board */}
              <text x="200" y="55" fill="#FFFFFF" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="'Nunito', sans-serif">
                JIFUNO CBC • GRADE 4
              </text>
              <text x="200" y="74" fill="#FFFFFF" fontSize="9" textAnchor="middle" fontFamily="'Nunito', sans-serif">
                Hekima, Ujuzi na Ubunifu
              </text>
              <line x1="120" y1="84" x2="280" y2="84" stroke="#FFC400" strokeWidth="1" strokeDasharray="3,3" />
              <text x="200" y="105" fill="#FFC400" fontSize="10" fontWeight="bold" textAnchor="middle">
                ⭐ Level Up Today! ⭐
              </text>
            </motion.g>

            {/* Layer 2: Midground Bookshelf & Window */}
            <motion.g animate={midDrift}>
              {/* Window to Sunlit Savanna on Left */}
              <rect x="15" y="35" width="40" height="70" rx="3" fill="#4F3CD0" stroke="#6A4DFF" strokeWidth="2" />
              <line x1="35" y1="35" x2="35" y2="105" stroke="#DCC9AC" strokeWidth="1.5" />
              <line x1="15" y1="70" x2="55" y2="70" stroke="#DCC9AC" strokeWidth="1.5" />
              {/* Globe on Teacher's Table on Right */}
              <circle cx="360" cy="80" r="12" fill="#14A98A" stroke="#4F35C2" strokeWidth="1.5" />
              <path d="M352 80 Q360 74 368 80" stroke="#FFFFFF" strokeWidth="1" fill="none" />
              <line x1="360" y1="92" x2="360" y2="105" stroke="#4A4A6A" strokeWidth="2" />
              <line x1="352" y1="105" x2="368" y2="105" stroke="#4A4A6A" strokeWidth="2" />
            </motion.g>

            {/* Layer 3: Near Wooden Learning Desk Edge & Books */}
            <motion.g animate={nearDrift}>
              <rect x="50" y="145" width="300" height="35" rx="4" fill="#DCC9AC" stroke="#4A4A6A" strokeWidth="1.5" />
              {/* Stack of Exercise Books with Pen */}
              <rect x="80" y="136" width="38" height="12" rx="2" fill="#4F35C2" />
              <rect x="82" y="132" width="34" height="6" rx="1.5" fill="#F28C28" />
              <line x1="126" y1="133" x2="142" y2="141" stroke="#E04860" strokeWidth="2" strokeLinecap="round" />
            </motion.g>
          </>
        ) : (
          /* Savannah Acacia Sunset Landscape (Default) */
          <>
            <defs>
              <linearGradient id="savSunset" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E8501A" />
                <stop offset="45%" stopColor="#FF8A00" />
                <stop offset="100%" stopColor="#FFB300" />
              </linearGradient>
            </defs>
            {/* Layer 1: Far Sky & Sunset Horizon */}
            <motion.g animate={farDrift}>
              <rect width="400" height="200" fill="url(#savSunset)" />
              {/* Giant Warm Setting Sun */}
              <circle cx="270" cy="65" r="32" fill="#FFC400" fillOpacity="0.6" />
              <circle cx="270" cy="65" r="20" fill="#FFFFFF" />
              {/* Distant Hills Silhouette */}
              <path d="M50 142 Q160 108 260 134 T420 122 L420 200 L-20 200 Z" fill="#C2410C" fillOpacity="0.35" />
            </motion.g>

            {/* Layer 2: Midground Flat-Topped Umbrella Acacia Tree */}
            <motion.g animate={midDrift}>
              {/* Trunk */}
              <path d="M112 180 Q110 140 104 110 Q100 90 94 80 L98 80 Q108 95 112 115 Q117 145 120 180 Z" fill="#35238F" />
              <path d="M106 110 Q122 95 140 90 L138 94 Q120 100 110 116 Z" fill="#35238F" />
              {/* Broad Canopy Silhouettes */}
              <ellipse cx="94" cy="74" rx="38" ry="11" fill="#2A1B6E" />
              <ellipse cx="140" cy="88" rx="26" ry="8" fill="#2A1B6E" />
              <ellipse cx="80" cy="70" rx="20" ry="7" fill="#35238F" />
            </motion.g>

            {/* Layer 3: Near Savannah Grass Tufts */}
            <motion.g animate={nearDrift}>
              <path d="M30 185 L33 168 M35 185 L40 165 M42 185 L45 170 M340 185 L337 166 M345 185 L350 162 M353 185 L356 169" stroke="#0E9F8E" strokeWidth="2.5" strokeLinecap="round" />
            </motion.g>
          </>
        )}

        {/* Curved Storybook Bottom Wave transitioning into content cards */}
        {showWave && (
          <path
            d="M0 176 Q100 160 200 176 T400 176 L400 200 L0 200 Z"
            fill={waveColor}
          />
        )}
      </svg>
    </div>
  );
};

