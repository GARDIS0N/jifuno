import React from 'react';
import { motion } from 'motion/react';
import { useReducedMotionPreference } from '../../utils/motion.js';

interface WipeProps {
  active: boolean;
  x: number;
  y: number;
  color: string;
  onComplete?: () => void;
}

/**
 * Circular Color Wipe Transition
 * Gives children an immersive visual transition when choosing a grade,
 * radiating from the exact click coordinates over 600ms.
 * Collapses to a quick gentle fade when prefers-reduced-motion is active.
 */
export const CircularColorWipe: React.FC<WipeProps> = ({
  active,
  x,
  y,
  color,
  onComplete
}) => {
  const reducedMotion = useReducedMotionPreference();

  if (!active) return null;

  if (reducedMotion) {
    return (
      <motion.div
        className="fixed inset-0 pointer-events-none z-50"
        style={{ backgroundColor: color }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.35, 0] }}
        transition={{ duration: 0.35 }}
        onAnimationComplete={onComplete}
      />
    );
  }

  const maxDimension = typeof window !== 'undefined'
    ? Math.max(window.innerWidth, window.innerHeight) * 2.8
    : 1600;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      <motion.div
        className="absolute rounded-full"
        style={{
          left: x,
          top: y,
          backgroundColor: color,
          transform: 'translate(-50%, -50%)',
          willChange: 'width, height, opacity'
        }}
        initial={{ width: 0, height: 0, opacity: 0.9 }}
        animate={{
          width: maxDimension,
          height: maxDimension,
          opacity: [0.9, 0.85, 0]
        }}
        transition={{
          duration: 0.6,
          ease: [0.22, 1, 0.36, 1],
          times: [0, 0.7, 1]
        }}
        onAnimationComplete={onComplete}
      />
    </div>
  );
};
