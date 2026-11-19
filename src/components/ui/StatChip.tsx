import React from 'react';
import { Flame, Zap, Heart } from 'lucide-react';
import { CoinIcon } from '../common/CoinIcon.js';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export type StatChipType = 'streak' | 'xp' | 'coins' | 'hearts';

export interface StatChipProps {
  type: StatChipType;
  value: number | string;
  grade?: GradeTheme | string | null;
  label?: string;
  className?: string;
}

const STAT_META: Record<StatChipType, { defaultLabel: string; iconColor: string; fillIcon: boolean }> = {
  streak: { defaultLabel: 'Day streak', iconColor: '#FF6A00', fillIcon: true },
  xp: { defaultLabel: 'XP', iconColor: '#2563EB', fillIcon: true },
  coins: { defaultLabel: 'Shilingi', iconColor: '#FFB800', fillIcon: false },
  hearts: { defaultLabel: 'Sparks', iconColor: '#D61F3A', fillIcon: true }
};

/**
 * Duolingo-style flat stat chip (Stage 7A).
 * - Displays icon + tabular number for streak, XP, coins, or hearts.
 * - Uses lucide-react icons and CoinIcon SVG (zero Unicode 13+ emoji).
 */
export const StatChip: React.FC<StatChipProps> = ({
  type,
  value,
  grade = '3',
  label,
  className = ''
}) => {
  const tokens = getGradeUiTokens(grade);
  const meta = STAT_META[type];
  const accessibleLabel = label || `${meta.defaultLabel}: ${value}`;

  // On dark chip backgrounds (Grades 4 & 5), brighten XP lightning icon for legibility
  const isDarkChip = tokens.grade === '4' || tokens.grade === '5';
  const iconColor = type === 'xp' && isDarkChip ? '#60A5FA' : meta.iconColor;

  return (
    <div
      aria-label={accessibleLabel}
      style={{
        backgroundColor: tokens.chipBg,
        borderColor: tokens.chipBorder,
        color: tokens.chipText,
        fontFamily: "'Nunito', sans-serif"
      }}
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full',
        'border-2 font-extrabold text-[15px] leading-none tabular-nums select-none',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {type === 'streak' && (
        <Flame
          className="w-[18px] h-[18px] shrink-0"
          style={{ color: iconColor, fill: iconColor }}
          aria-hidden="true"
        />
      )}
      {type === 'xp' && (
        <Zap
          className="w-[18px] h-[18px] shrink-0"
          style={{ color: iconColor, fill: iconColor }}
          aria-hidden="true"
        />
      )}
      {type === 'coins' && <CoinIcon size={18} aria-hidden="true" />}
      {type === 'hearts' && (
        <Heart
          className="w-[18px] h-[18px] shrink-0"
          style={{ color: iconColor, fill: iconColor }}
          aria-hidden="true"
        />
      )}
      <span>{value}</span>
    </div>
  );
};

export default StatChip;
