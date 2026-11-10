import React from 'react';
import { useReducedMotionPreference, setReducedMotionPreference } from '../../utils/motion';
import { useGradeUI } from '../../utils/themeManager';
import { sound } from '../../utils/soundEffects.js';

interface ReduceMotionToggleProps {
  className?: string;
}

export const ReduceMotionToggle: React.FC<ReduceMotionToggleProps> = ({ className = '' }) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();

  const handleToggle = () => {
    sound.playClick();
    setReducedMotionPreference(!reducedMotion);
  };

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div>
        <span className="font-bold text-sm block">
          Reduced Motion
        </span>
        <span className="text-xs text-muted block">
          Minimizes animations and transitions
        </span>
      </div>
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={reducedMotion}
        className={`px-3.5 py-1.5 border font-bold text-xs cursor-pointer transition-all min-h-[44px] ${
          gradeUI.isGrade6
            ? reducedMotion
              ? 'rounded-[14px] bg-[#00B894] border border-[#00B894] text-[#161622] font-bold shadow-xs'
              : 'rounded-[14px] bg-card border border-line text-[#161622] hover:bg-surface'
            : gradeUI.isGrade5
            ? reducedMotion
              ? 'rounded-[12px] bg-[#00D1A0] border-2 border-[#0D0D0D] text-[#0D0D0D] font-black shadow-[2px_2px_0_#0D0D0D]'
              : 'rounded-[12px] bg-card border-2 border-[#0D0D0D] text-[#0D0D0D] hover:bg-surface shadow-[2px_2px_0_#0D0D0D]'
            : gradeUI.isGrade3
            ? reducedMotion
              ? 'rounded-full bg-[#00C2A0] border-2 border-[#00C2A0] text-[#1A1A2E] font-black'
              : 'rounded-full bg-card border-2 border-line text-[#1A1A2E] hover:bg-surface'
            : gradeUI.isGrade4
            ? reducedMotion
              ? 'rounded-[16px] bg-[#00B89C] border-2 border-[#00B89C] text-[#1A1A2E] font-bold'
              : 'rounded-[16px] bg-card border-2 border-line text-[#1A1A2E] hover:bg-surface'
            : reducedMotion
            ? 'rounded-xl bg-cta text-on-cta'
            : 'rounded-xl bg-card border border-line text-foreground'
        }`}
      >
        {reducedMotion ? 'Motion: Reduced' : 'Motion: Normal'}
      </button>
    </div>
  );
};

export default ReduceMotionToggle;
