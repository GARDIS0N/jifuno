import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme, useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { getTapAnimation } from '../../motion/motionPresets.js';

export type SurfaceCardVariant = 'elevated' | 'tinted' | 'highlight' | 'subtle';

export interface SurfaceCardProps {
  variant?: SurfaceCardVariant;
  grade?: GradeTheme | string;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  ariaLabel?: string;
}

/**
 * Tactile, grade-token-driven card surface with chunky rounded geometry,
 * WCAG AA contrast, and optional reduced-motion-safe tap feedback.
 */
export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  variant = 'elevated',
  grade,
  interactive = false,
  onClick,
  className = '',
  style,
  children,
  ariaLabel
}) => {
  const gradeUI = useGradeUI();
  const activeGrade = (grade ? String(grade).replace('grade-', '') : gradeUI.grade) as GradeTheme;
  const tokens = getGradeUiTokens(activeGrade);
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = interactive ? getTapAnimation(activeGrade, reducedMotion) : {};

  let bg = tokens.neutralBg;
  let text = tokens.neutralText;
  let border = tokens.neutralBorder;
  let edge = tokens.neutralEdge;

  if (variant === 'tinted') {
    bg = tokens.selectedBg;
    text = tokens.selectedText;
    border = tokens.selectedBorder;
    edge = tokens.selectedEdge;
  } else if (variant === 'highlight') {
    bg = tokens.primary;
    text = tokens.primaryText;
    border = tokens.primaryEdge;
    edge = tokens.primaryEdge;
  } else if (variant === 'subtle') {
    bg = tokens.chipBg;
    text = tokens.chipText;
    border = tokens.chipBorder;
    edge = tokens.chipBorder;
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: text,
    borderTopColor: border,
    borderLeftColor: border,
    borderRightColor: border,
    borderBottomColor: edge,
    borderRadius: tokens.cardRadius,
    ...style
  };

  if (interactive || onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        style={cardStyle}
        {...tapAnim}
        className={`w-full text-left border-2 border-b-[5px] p-4 sm:p-5 shadow-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${className}`}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <div
      style={cardStyle}
      aria-label={ariaLabel}
      className={`border-2 border-b-[4px] p-4 sm:p-5 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
};

export default SurfaceCard;
