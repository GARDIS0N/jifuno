import React from 'react';
import { Award, Flame, Star, Compass, Lock } from 'lucide-react';
import { GradeTheme, useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export type BadgeIconKind = 'star' | 'flame' | 'award' | 'compass';

export interface AchievementBadgePillProps {
  title: string;
  subtitle?: string;
  unlocked: boolean;
  icon?: BadgeIconKind;
  grade?: GradeTheme | string;
}

/**
 * Tactile achievement pill for Recent Achievements strips on both Learner
 * and Parent dashboards. Never relies on colour alone (uses icon + status label).
 */
export const AchievementBadgePill: React.FC<AchievementBadgePillProps> = ({
  title,
  subtitle,
  unlocked,
  icon = 'star',
  grade
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(grade ?? gradeUI.grade);

  const IconComponent = !unlocked
    ? Lock
    : icon === 'flame'
    ? Flame
    : icon === 'award'
    ? Award
    : icon === 'compass'
    ? Compass
    : Star;

  return (
    <div
      style={{
        backgroundColor: unlocked ? tokens.neutralBg : tokens.disabledBg,
        color: unlocked ? tokens.cardHeadingText : tokens.disabledText,
        borderTopColor: unlocked ? tokens.primaryEdge : tokens.disabledBorder,
        borderLeftColor: unlocked ? tokens.primaryEdge : tokens.disabledBorder,
        borderRightColor: unlocked ? tokens.primaryEdge : tokens.disabledBorder,
        borderBottomColor: unlocked ? tokens.primaryEdge : tokens.disabledBorder
      }}
      className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border-2 border-b-[4px] shrink-0 select-none"
    >
      <span
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{
          backgroundColor: unlocked ? tokens.primary : tokens.disabledBorder,
          color: unlocked ? tokens.primaryText : tokens.disabledText
        }}
        aria-hidden="true"
      >
        <IconComponent className="w-4 h-4 stroke-[2.5]" />
      </span>
      <div className="min-w-0 text-left">
        <div className="text-xs font-black leading-tight whitespace-nowrap">{title}</div>
        {subtitle && (
          <div
            className="text-[10px] font-bold leading-tight whitespace-nowrap"
            style={{ color: unlocked ? tokens.cardMutedText : tokens.disabledText }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};

export default AchievementBadgePill;
