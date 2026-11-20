import React from 'react';
import { GradeTheme } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';

export interface PathMapSkeletonProps {
  grade?: GradeTheme | string | null;
}

/**
 * Lightweight theme-aware skeleton shown while the learning path loads (Prompt 9).
 */
export const PathMapSkeleton: React.FC<PathMapSkeletonProps> = ({ grade = '3' }) => {
  const tokens = getGradeUiTokens(grade);
  const reducedMotion = useReducedMotionPreference();
  const pulseClass = reducedMotion ? '' : 'animate-pulse';

  return (
    <div
      className={`w-full max-w-2xl mx-auto space-y-5 py-3 px-3 sm:px-0 ${pulseClass}`}
      aria-busy="true"
      aria-label="Loading learning path"
    >
      {/* Subject switcher chips placeholder */}
      <div className="flex items-center gap-3 overflow-hidden">
        {[0, 1, 2, 3, 4].map(idx => (
          <div key={idx} className="flex flex-col items-center gap-1.5 shrink-0">
            <div
              className="w-13 h-13 rounded-full border-2"
              style={{ backgroundColor: tokens.surfaceBg, borderColor: tokens.neutralBorder }}
            />
            <div
              className="w-14 h-2.5 rounded-full"
              style={{ backgroundColor: tokens.surfaceBg }}
            />
          </div>
        ))}
      </div>

      {/* Unit banner placeholder */}
      <div
        className="h-24 w-full rounded-[20px] border-2"
        style={{ backgroundColor: tokens.surfaceBg, borderColor: tokens.neutralBorder }}
      />

      {/* Winding node placeholders */}
      <div className="flex flex-col items-center gap-6 py-4">
        {[0, -32, 32, -16].map((offset, idx) => (
          <div
            key={idx}
            className="w-[72px] h-[72px] rounded-full border-2"
            style={{
              transform: `translateX(${offset}px)`,
              backgroundColor: tokens.surfaceBg,
              borderColor: tokens.neutralBorder
            }}
          />
        ))}
      </div>
    </div>
  );
};
