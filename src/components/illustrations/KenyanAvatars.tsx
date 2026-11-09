import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';

export interface KenyanAvatarInfo {
  id: string;
  name: string;
  location: string;
  region?: string;
  hobby: string;
  description?: string;
  primaryColor: string;
}

export const KENYAN_AVATAR_LIST: KenyanAvatarInfo[] = [
  { id: 'amina', name: 'Amina', location: 'Nairobi', region: 'Nairobi', hobby: 'Maths & Puzzles', description: 'Maths & Puzzles', primaryColor: '#6C5CE7' },
  { id: 'kip', name: 'Kip', location: 'Eldoret', region: 'Rift Valley', hobby: 'Athletics & Science', description: 'Athletics & Science', primaryColor: '#2DBE6C' },
  { id: 'wanjiku', name: 'Wanjiku', location: 'Nyeri', region: 'Central Kenya', hobby: 'Storybooks & Poetry', description: 'Storybooks & Poetry', primaryColor: '#FFC93C' },
  { id: 'omondi', name: 'Omondi', location: 'Kisumu', region: 'Lake Region', hobby: 'Robotics & Invention', description: 'Robotics & Invention', primaryColor: '#0984E3' },
  { id: 'nekesa', name: 'Nekesa', location: 'Kakamega', region: 'Western Kenya', hobby: 'Nature & Farming', description: 'Nature & Farming', primaryColor: '#FFA24D' },
  { id: 'juma', name: 'Juma', location: 'Mombasa', region: 'Coast', hobby: 'Coding & Swimming', description: 'Coding & Swimming', primaryColor: '#0D9488' },
  { id: 'achieng', name: 'Achieng', location: 'Homa Bay', region: 'South Nyanza', hobby: 'Art & Craft', description: 'Art & Craft', primaryColor: '#E84393' },
  { id: 'mwangi', name: 'Mwangi', location: 'Nakuru', region: 'Rift Valley', hobby: 'Chess & Gaming', description: 'Chess & Gaming', primaryColor: '#5B4FD1' },
];

interface Props {
  avatarId?: string;
  characterId?: string;
  size?: number | string;
  className?: string;
  grade?: GradeTheme;
  level?: number;
}

/**
 * 8 Original Diverse Kenyan Kid Avatars
 * Hand-crafted vector SVG illustrations representing children across Kenya.
 * Themes gracefully with Grade 3-6 shape tokens (bubble circles, story rounded, arcade notched, clean geometric).
 */
export const KenyanAvatar: React.FC<Props> = ({
  avatarId = 'amina',
  characterId,
  size = 64,
  className = '',
  grade = '3',
  level
}) => {
  const normId = (characterId || avatarId).toLowerCase();

  // Container styling matching grade shape tokens (Grade 6 is circular, clean hairline border)
  const containerStyle = grade === '5'
    ? 'border-[3px] border-[#0D0D0D] rounded-[14px] bg-white shadow-[4px_4px_0_#0D0D0D]'
    : grade === '6'
    ? 'border border-[#D6D6E2] rounded-full bg-white shadow-xs'
    : grade === '4'
    ? 'rounded-2xl shadow-sm'
    : 'rounded-full shadow-md';

  const numericSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 64;
  const effectiveSize = grade === '5' && numericSize < 64 && numericSize > 40 ? 64 : size;

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden bg-card ${containerStyle} ${className}`}
      style={{ width: effectiveSize, height: effectiveSize, minWidth: effectiveSize, minHeight: effectiveSize }}
      role="img"
      aria-label={`Kenyan learner avatar ${avatarId}`}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Background Tone with solid non-transparent fallback */}
        <rect width="100" height="100" fill="#F4ECE1" />
        <circle cx="50" cy="50" r="48" fill="#F4ECE1" />

        {normId === 'kip' ? (
          /* Kip — Eldoret Runner */
          <>
            <circle cx="50" cy="50" r="48" fill="#E8F8F0" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#2DBE6C" />
            <path d="M42 75 L50 84 L58 75 Z" fill="#EAE0D5" />
            <ellipse cx="50" cy="48" rx="20" ry="22" fill="#8D5524" />
            {/* Short athletic fade */}
            <path d="M30 44 C30 26 70 26 70 44 C66 32 34 32 30 44 Z" fill="#1C140E" />
            {/* Eyes & Warm smile */}
            <circle cx="43" cy="46" r="2.8" fill="#1A1A2E" />
            <circle cx="57" cy="46" r="2.8" fill="#1A1A2E" />
            <circle cx="44" cy="45" r="1" fill="#FFFFFF" />
            <circle cx="58" cy="45" r="1" fill="#FFFFFF" />
            <path d="M44 56 Q50 62 56 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'wanjiku' ? (
          /* Wanjiku — Nyeri Reader with Twin Puffs */
          <>
            <circle cx="50" cy="50" r="48" fill="#FFF9E6" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#FFC93C" />
            <path d="M42 75 L50 84 L58 75 Z" fill="#F0E3D3" />
            <ellipse cx="50" cy="49" rx="19" ry="21" fill="#A86B38" />
            {/* Twin afro puffs */}
            <circle cx="28" cy="34" r="13" fill="#1C140E" />
            <circle cx="72" cy="34" r="13" fill="#1C140E" />
            <path d="M32 44 C34 32 66 32 68 44 Z" fill="#1C140E" />
            {/* Eyes & Rosy cheeks */}
            <circle cx="44" cy="48" r="2.6" fill="#1A1A2E" />
            <circle cx="56" cy="48" r="2.6" fill="#1A1A2E" />
            <circle cx="39" cy="53" r="3" fill="#FF5A6E" fillOpacity="0.4" />
            <circle cx="61" cy="53" r="3" fill="#FF5A6E" fillOpacity="0.4" />
            <path d="M45 56 Q50 61 55 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'omondi' ? (
          /* Omondi — Kisumu Science Enthusiast */
          <>
            <circle cx="50" cy="50" r="48" fill="#EBF5FB" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#0984E3" />
            <path d="M44 75 L50 82 L56 75 Z" fill="#D7C4B7" />
            <ellipse cx="50" cy="48" rx="20" ry="22" fill="#6A3B18" />
            {/* Curly top hair */}
            <path d="M30 42 C28 26 72 26 70 42 C64 30 36 30 30 42 Z" fill="#1C140E" />
            <circle cx="43" cy="46" r="2.8" fill="#1A1A2E" />
            <circle cx="57" cy="46" r="2.8" fill="#1A1A2E" />
            <path d="M44 56 Q50 61 56 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'nekesa' ? (
          /* Nekesa — Western Explorer with colorful headband */
          <>
            <circle cx="50" cy="50" r="48" fill="#FEF3EB" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#FFA24D" />
            <ellipse cx="50" cy="49" rx="19" ry="21" fill="#8D5524" />
            {/* Colorful headband */}
            <rect x="30" y="38" width="40" height="6" rx="3" fill="#3CCFA4" />
            <path d="M31 38 C32 26 68 26 69 38 Z" fill="#1C140E" />
            <circle cx="44" cy="48" r="2.6" fill="#1A1A2E" />
            <circle cx="56" cy="48" r="2.6" fill="#1A1A2E" />
            <path d="M45 56 Q50 61 55 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'juma' ? (
          /* Juma — Coastal Mombasa Coder */
          <>
            <circle cx="50" cy="50" r="48" fill="#E6F7F5" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#0D9488" />
            <ellipse cx="50" cy="48" rx="20" ry="22" fill="#78471D" />
            <path d="M31 43 C32 28 68 28 69 43 Z" fill="#1C140E" />
            <circle cx="43" cy="46" r="2.8" fill="#1A1A2E" />
            <circle cx="57" cy="46" r="2.8" fill="#1A1A2E" />
            <path d="M44 55 Q50 61 56 55" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'achieng' ? (
          /* Achieng — Creative Artist with beaded braids */
          <>
            <circle cx="50" cy="50" r="48" fill="#FDF2F8" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#E84393" />
            <ellipse cx="50" cy="49" rx="19" ry="21" fill="#8D5524" />
            {/* Braids with beads */}
            <path d="M30 42 C30 26 70 26 70 42 C64 32 36 32 30 42 Z" fill="#1C140E" />
            <rect x="28" y="44" width="4" height="24" rx="2" fill="#1C140E" />
            <rect x="68" y="44" width="4" height="24" rx="2" fill="#1C140E" />
            <circle cx="30" cy="66" r="2.5" fill="#FFC93C" />
            <circle cx="70" cy="66" r="2.5" fill="#3CCFA4" />
            <circle cx="44" cy="48" r="2.6" fill="#1A1A2E" />
            <circle cx="56" cy="48" r="2.6" fill="#1A1A2E" />
            <path d="M45 56 Q50 61 55 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : normId === 'mwangi' ? (
          /* Mwangi — Tech Builder with Glasses */
          <>
            <circle cx="50" cy="50" r="48" fill="#EDE9FE" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#5B4FD1" />
            <ellipse cx="50" cy="48" rx="20" ry="22" fill="#8D5524" />
            <path d="M32 42 C32 28 68 28 68 42 Z" fill="#1C140E" />
            {/* Modern round spectacles */}
            <circle cx="42" cy="47" r="6" stroke="#1A1A2E" strokeWidth="1.8" fill="none" />
            <circle cx="58" cy="47" r="6" stroke="#1A1A2E" strokeWidth="1.8" fill="none" />
            <line x1="48" y1="47" x2="52" y2="47" stroke="#1A1A2E" strokeWidth="1.8" />
            <circle cx="42" cy="47" r="2.5" fill="#1A1A2E" />
            <circle cx="58" cy="47" r="2.5" fill="#1A1A2E" />
            <path d="M44 57 Q50 62 56 57" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          /* Amina — Nairobi Learner (Default) */
          <>
            <circle cx="50" cy="50" r="48" fill="#F5F3FF" />
            <path d="M22 100 C22 75 78 75 78 100 Z" fill="#6C5CE7" />
            <path d="M42 75 L50 84 L58 75 Z" fill="#F0E3D3" />
            <ellipse cx="50" cy="48" rx="19" ry="21" fill="#8D5524" />
            {/* Neat cornrow braids */}
            <path d="M31 44 C31 28 69 28 69 44 C64 32 36 32 31 44 Z" fill="#1C140E" />
            <line x1="40" y1="30" x2="38" y2="44" stroke="#2B1D14" strokeWidth="1.2" />
            <line x1="50" y1="29" x2="50" y2="44" stroke="#2B1D14" strokeWidth="1.2" />
            <line x1="60" y1="30" x2="62" y2="44" stroke="#2B1D14" strokeWidth="1.2" />
            {/* Eyes & Warm smile */}
            <circle cx="43" cy="47" r="2.8" fill="#1A1A2E" />
            <circle cx="57" cy="47" r="2.8" fill="#1A1A2E" />
            <circle cx="44" cy="46" r="1" fill="#FFFFFF" />
            <circle cx="58" cy="46" r="1" fill="#FFFFFF" />
            <circle cx="38" cy="52" r="3" fill="#FF5A6E" fillOpacity="0.4" />
            <circle cx="62" cy="52" r="3" fill="#FF5A6E" fillOpacity="0.4" />
            <path d="M44 56 Q50 62 56 56" stroke="#1A1A2E" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </svg>

      {/* Grade 5 Arcade Level Pill */}
      {grade === '5' && level && (
        <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 bg-[#F5C437] text-[#1A1A1A] font-black text-[10px] rounded-[6px] border-2 border-[#0D0D0D] shadow-[1px_1px_0_#0D0D0D] tracking-tight leading-none z-10 select-none">
          LV {level}
        </div>
      )}
    </div>
  );
};
