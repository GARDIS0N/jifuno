import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme, useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';

export interface ProgressRingProps {
  /** 0..100 percentage */
  percent: number;
  size?: number;
  strokeWidth?: number;
  grade?: GradeTheme | string;
  label?: string;
  sublabel?: string;
  ariaLabel?: string;
  useSuccessColor?: boolean;
  trackColorOverride?: string;
  fillColorOverride?: string;
  textColorOverride?: string;
  className?: string;
}

/**
 * Accessible animated circular progress ring for Daily Goal, World Mastery,
 * and Parent Consistency indicators.
 */
export const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  size = 76,
  strokeWidth = 7,
  grade,
  label,
  sublabel,
  ariaLabel,
  useSuccessColor = false,
  trackColorOverride,
  fillColorOverride,
  textColorOverride,
  className = ''
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(grade ?? gradeUI.grade);
  const reducedMotion = useReducedMotionPreference();

  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const trackColor = trackColorOverride || tokens.progressTrack;
  const fillColor = fillColorOverride || (useSuccessColor || clamped >= 100 ? tokens.progressFill : tokens.primary);
  const inkColor = textColorOverride || tokens.cardHeadingText;

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel || `${clamped}% progress`}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeOpacity={0.35}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={fillColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={reducedMotion ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.7, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none px-1">
        <span
          className="font-black tabular-nums"
          style={{
            color: inkColor,
            fontSize: size >= 72 ? '15px' : '12px',
            fontFamily: tokens.fontDisplay
          }}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className="text-[9px] font-extrabold uppercase tracking-wide mt-0.5 truncate max-w-[85%]"
            style={{ color: inkColor, opacity: 0.85 }}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export default ProgressRing;
