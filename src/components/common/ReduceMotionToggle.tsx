import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useReducedMotionPreference, setReducedMotionPreference } from '../../utils/motion.js';

interface Props {
  className?: string;
  showLabel?: boolean;
}

/**
 * In-app "Reduce animations" toggle component
 * Allows users and parents to toggle animations directly without needing OS-level setting change.
 */
export const ReduceMotionToggle: React.FC<Props> = ({ className = '', showLabel = true }) => {
  const isReduced = useReducedMotionPreference();

  const handleToggle = () => {
    setReducedMotionPreference(!isReduced);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
        isReduced
          ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200'
          : 'bg-card text-foreground/80 border-border hover:bg-surface'
      } ${className}`}
      title={isReduced ? 'Animations are reduced (simple fades)' : 'Animations are active'}
      aria-label="Toggle reduced motion animations"
      aria-pressed={isReduced}
    >
      {isReduced ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-primary" />}
      {showLabel && (
        <span>{isReduced ? 'Reduced Motion: ON' : 'Animations: Normal'}</span>
      )}
    </button>
  );
};
