import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export interface LessonProgressBarProps {
  /** Percentage from 0 to 100 */
  progress: number;
  grade?: GradeTheme | string | null;
  /** Accessible label for screen readers */
  label?: string;
  className?: string;
}

/**
 * Duolingo-style thick rounded progress bar (Stage 7A).
 * - Green fill with a lighter top highlight stripe inside the fill.
 * - Smooth width transition on change (respects prefers-reduced-motion).
 */
export const LessonProgressBar: React.FC<LessonProgressBarProps> = ({
  progress,
  grade = '3',
  label = 'Lesson progress',
  className = ''
}) => {
  const tokens = getGradeUiTokens(grade);
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={`w-full h-4 rounded-full overflow-hidden ${className}`}
      style={{ backgroundColor: tokens.progressTrack }}
    >
      <div
        className="h-full rounded-full relative transition-[width] duration-300 ease-out motion-reduce:transition-none"
        style={{
          width: `${clamped}%`,
          minWidth: clamped > 0 ? '16px' : '0px',
          backgroundColor: tokens.progressFill
        }}
      >
        {clamped > 4 && (
          <div
            className="h-[5px] rounded-full mx-2 mt-[3px]"
            style={{ backgroundColor: tokens.progressHighlight, opacity: 0.7 }}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
};

export default LessonProgressBar;
