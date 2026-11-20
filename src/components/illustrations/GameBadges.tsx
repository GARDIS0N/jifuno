import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';

export interface BadgeInfo {
  id: string;
  nameEn: string;
  nameSw: string;
  descriptionEn: string;
  iconBg: string;
  unlocked?: boolean;
}

export const JIFUNO_BADGES: BadgeInfo[] = [
  { id: 'math-wizard', nameEn: 'Math Wizard', nameSw: 'Bingwa wa Hisabati', descriptionEn: 'Completed 5 math quests', iconBg: '#FFA24D' },
  { id: 'kiswahili-champ', nameEn: 'Kiswahili Champ', nameSw: 'Hodari wa Kiswahili', descriptionEn: 'Mastered 3 Kiswahili strands', iconBg: 'var(--subject-kiswahili, #00C2A0)' },
  { id: 'star-reader', nameEn: 'Star Reader', nameSw: 'Msomaji Mahiri', descriptionEn: 'Read 10 daily story lessons', iconBg: '#6C5CE7' },
  { id: 'nature-explorer', nameEn: 'Nature Explorer', nameSw: 'Mgunduzi wa Mazingira', descriptionEn: 'Ace Science and Agriculture tasks', iconBg: '#2DBE6C' },
  { id: 'streak-master', nameEn: 'Streak Master', nameSw: 'Bingwa wa Mwendelezo', descriptionEn: '7-day learning streak', iconBg: '#FF5A6E' },
  { id: 'cbc-pioneer', nameEn: 'CBC Pioneer', nameSw: 'Mwanzilishi wa CBC', descriptionEn: 'Completed Grade placement check', iconBg: '#FFC93C' },
];

interface BadgeProps {
  badgeId: string;
  size?: number | string;
  className?: string;
  unlocked?: boolean;
}

export const GameBadge: React.FC<BadgeProps> = ({
  badgeId,
  size = 48,
  className = '',
  unlocked = true
}) => {
  const badge = JIFUNO_BADGES.find(b => b.id === badgeId) || JIFUNO_BADGES[0];

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl p-1.5 transition-transform hover:scale-105 ${
        unlocked ? 'opacity-100' : 'opacity-40 grayscale'
      } ${className}`}
      style={{ width: size, height: size }}
      title={`${badge.nameEn} (${badge.nameSw})`}
    >
      <svg width="100%" height="100%" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="18" fill={badge.iconBg} />
        <circle cx="20" cy="20" r="15" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 2" fillOpacity="0" />
        <circle cx="20" cy="20" r="10" fill="#FFFFFF" fillOpacity="0.3" />
        <path d="M20 12 L22 17 L27 18 L23 22 L24 27 L20 24 L16 27 L17 22 L13 18 L18 17 Z" fill="#FFFFFF" />
      </svg>
    </div>
  );
};

interface HUDIconProps {
  size?: number | string;
  className?: string;
  grade?: GradeTheme;
}

/**
 * Pixel Heart for Grade 5 Arcade Game skin, smooth vector heart for other grades
 */
export const HUDHeart: React.FC<HUDIconProps & { filled?: boolean }> = ({
  size = 22,
  className = '',
  grade = '3',
  filled = true
}) => {
  const isPixel = grade === '5';

  if (isPixel) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        {/* Retro 8-Bit Pixel Heart */}
        <path
          d="M2 4 H6 V6 H10 V4 H14 V8 H12 V10 H10 V12 H8 V14 H6 V12 H4 V10 H2 V8 Z"
          fill={filled ? '#FF5A6E' : '#4D4D4D'}
          stroke="#0D0D0D"
          strokeWidth="1"
        />
        {filled && <rect x="4" y="6" width="2" height="2" fill="#FFFFFF" />}
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M12 21.35 L10.55 20.03 C5.4 15.36 2 12.28 2 8.5 C2 5.42 4.42 3 7.5 3 C9.24 3 10.91 3.81 12 5.09 C13.09 3.81 14.76 3 16.5 3 C19.58 3 22 5.42 22 8.5 C22 12.28 18.6 15.36 13.45 20.04 L12 21.35 Z"
        fill={filled ? '#FF5A6E' : 'none'}
        stroke="#FF5A6E"
        strokeWidth="2"
      />
    </svg>
  );
};

export const HUDStar: React.FC<HUDIconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path
      d="M12 2 L15.09 8.26 L22 9.27 L17 14.14 L18.18 21.02 L12 17.77 L5.82 21.02 L7 14.14 L2 9.27 L8.91 8.26 L12 2 Z"
      fill="#FFC93C"
      stroke="#D97706"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const HUDCoin: React.FC<HUDIconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="12" cy="12" r="10" fill="#FFC93C" stroke="#D97706" strokeWidth="2" />
    <circle cx="12" cy="12" r="7" stroke="#D97706" strokeWidth="1" strokeDasharray="3 2" />
    <text x="12" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#92400E" fontFamily="'Fredoka', 'Baloo 2', 'Nunito', sans-serif">
      J
    </text>
  </svg>
);
