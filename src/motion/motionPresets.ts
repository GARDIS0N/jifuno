/**
 * Jifuno Motion System & Animation Presets
 *
 * Lightweight, 60fps GPU-accelerated motion presets using motion/react and canvas-confetti.
 * Strictly respects prefers-reduced-motion and in-app toggle: collapses to fades or static transforms.
 * Only animates transform and opacity for smooth performance on entry-level Android devices.
 */

import confetti from 'canvas-confetti';
import { GradeTheme } from '../utils/themeManager.js';

export interface MotionPersonality {
  grade: GradeTheme;
  multiplier: number;
  tapScale: number;
  tapWobble: boolean;
  ease: string | number[];
  stiffness: number;
  damping: number;
  useConfetti: boolean;
}

export const GRADE_MOTION_PERSONALITIES: Record<GradeTheme, MotionPersonality> = {
  '1': {
    grade: '1',
    multiplier: 1.25,
    tapScale: 0.91,
    tapWobble: true,
    ease: [0.34, 1.56, 0.64, 1],
    stiffness: 430,
    damping: 20,
    useConfetti: true,
  },
  '2': {
    grade: '2',
    multiplier: 1.2,
    tapScale: 0.92,
    tapWobble: true,
    ease: [0.34, 1.56, 0.64, 1],
    stiffness: 420,
    damping: 20,
    useConfetti: true,
  },
  '3': {
    grade: '3',
    multiplier: 1.2,
    tapScale: 0.92,
    tapWobble: true,
    ease: [0.34, 1.56, 0.64, 1], // Bouncy spring overshoot
    stiffness: 420,
    damping: 20,
    useConfetti: true,
  },
  '4': {
    grade: '4',
    multiplier: 1.0,
    tapScale: 0.96,
    tapWobble: false,
    ease: [0.16, 1, 0.3, 1], // Smooth gentle float
    stiffness: 300,
    damping: 26,
    useConfetti: false, // Storybook constraint: gentle ease-out, no loud confetti
  },
  '5': {
    grade: '5',
    multiplier: 0.85,
    tapScale: 0.94,
    tapWobble: false,
    ease: [0.2, 0, 0, 1], // Snappy hard-stop arcade
    stiffness: 500,
    damping: 32,
    useConfetti: true,
  },
  '6': {
    grade: '6',
    multiplier: 0.75,
    tapScale: 0.98,
    tapWobble: false,
    ease: [0.4, 0, 0.2, 1], // Subtle, crisp, restrained
    stiffness: 350,
    damping: 30,
    useConfetti: false, // Strict: no confetti in Grade 6
  },
  '7': {
    grade: '7',
    multiplier: 0.75,
    tapScale: 0.98,
    tapWobble: false,
    ease: [0.4, 0, 0.2, 1],
    stiffness: 360,
    damping: 32,
    useConfetti: false,
  },
  '8': {
    grade: '8',
    multiplier: 0.75,
    tapScale: 0.98,
    tapWobble: false,
    ease: [0.4, 0, 0.2, 1],
    stiffness: 360,
    damping: 32,
    useConfetti: false,
  },
  '9': {
    grade: '9',
    multiplier: 0.7,
    tapScale: 0.98,
    tapWobble: false,
    ease: [0.4, 0, 0.2, 1],
    stiffness: 380,
    damping: 34,
    useConfetti: false,
  },
};

/**
 * Returns tap animation properties tailored to the grade and reduced-motion mode.
 */
export function getTapAnimation(grade: GradeTheme = '3', reducedMotion = false) {
  if (reducedMotion) {
    return {
      whileTap: { opacity: 0.85 },
      transition: { duration: 0.08 }
    };
  }

  const p = GRADE_MOTION_PERSONALITIES[grade] || GRADE_MOTION_PERSONALITIES['3'];
  return {
    whileTap: {
      scale: p.tapScale,
      rotate: p.tapWobble ? [-1.5, 1.5, 0] : 0,
    },
    whileHover: {
      scale: 1.02,
      transition: { duration: 0.15 }
    },
    transition: {
      type: 'spring' as const,
      stiffness: p.stiffness,
      damping: p.damping
    }
  };
}

/**
 * Staggered tile entrance presets for grids and lists.
 */
export function getTileEntrance(index = 0, grade: GradeTheme = '3', reducedMotion = false) {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { duration: 0.15, delay: Math.min(index * 0.04, 0.2) }
    };
  }

  const p = GRADE_MOTION_PERSONALITIES[grade] || GRADE_MOTION_PERSONALITIES['3'];
  const delay = Math.min(index * 0.05 * p.multiplier, 0.35);

  if (grade === '5') {
    // Grade 5: Arcade block-slide pop
    return {
      initial: { opacity: 0, y: 24, scale: 0.92 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.22, delay, ease: [0.2, 0, 0, 1] }
    };
  }

  if (grade === '6') {
    // Grade 6: Clean hairline fade-up
    return {
      initial: { opacity: 0, y: 12 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.2, delay, ease: [0.4, 0, 0.2, 1] }
    };
  }

  // Grade 3 & 4: Spring float
  return {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: {
      type: 'spring' as const,
      stiffness: p.stiffness,
      damping: p.damping,
      delay
    }
  };
}

/**
 * Card slide-up modal / sheet entrance
 */
export function getCardSlideUp(grade: GradeTheme = '3', reducedMotion = false) {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.15 }
    };
  }

  const p = GRADE_MOTION_PERSONALITIES[grade] || GRADE_MOTION_PERSONALITIES['3'];

  return {
    initial: { opacity: 0, y: 40, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 30, scale: 0.96 },
    transition: {
      type: 'spring' as const,
      stiffness: p.stiffness,
      damping: p.damping
    }
  };
}

/**
 * Wrong answer shake animation (kind, non-punitive, GPU-bound).
 */
export function getShakeAnimation(reducedMotion = false) {
  if (reducedMotion) {
    return {
      animate: { opacity: [1, 0.7, 1] },
      transition: { duration: 0.25 }
    };
  }

  return {
    animate: {
      x: [0, -8, 8, -6, 6, -2, 2, 0]
    },
    transition: {
      duration: 0.4,
      ease: 'easeInOut'
    }
  };
}

/**
 * Hint pulse animation
 */
export function getPulseAnimation(reducedMotion = false) {
  if (reducedMotion) {
    return {
      animate: { opacity: [1, 0.7, 1] },
      transition: { duration: 0.8, repeat: Infinity }
    };
  }

  return {
    animate: {
      scale: [1, 1.05, 1],
      opacity: [1, 0.9, 1]
    },
    transition: {
      duration: 1.2,
      repeat: Infinity,
      ease: 'easeInOut'
    }
  };
}

/**
 * Grade 5 Arcade Motion Presets (Transform & Opacity only, Snappy & Punchy)
 */
export const arcadeMotion = {
  slamIn: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { opacity: 0, scale: 1.3, y: -16 },
          animate: { opacity: 1, scale: 1, y: 0 },
          transition: { duration: 0.22, ease: [0.2, 0, 0, 1] }
        },

  pressDown: {
    whileTap: { x: 3, y: 3 },
    transition: { duration: 0.05 }
  },

  xpPop: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : {
          initial: { scale: 0.6, opacity: 0, y: 10 },
          animate: { scale: [0.6, 1.25, 1], opacity: 1, y: -16 },
          transition: { duration: 0.32, ease: [0.2, 0, 0, 1] }
        },

  comboPunch: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: [0.7, 1] }, transition: { duration: 0.15 } }
      : {
          animate: { scale: [1, 1.35, 0.95, 1], rotate: [0, -6, 5, 0] },
          transition: { duration: 0.25, ease: [0.2, 0, 0, 1] }
        },

  shakeSmall: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: [1, 0.6, 1] }, transition: { duration: 0.25 } }
      : {
          animate: { x: [0, -6, 6, -4, 4, -2, 2, 0] },
          transition: { duration: 0.25, ease: 'easeInOut' }
        },

  heartCrack: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: [1, 0.4] }, transition: { duration: 0.25 } }
      : {
          animate: { scale: [1, 1.25, 0.85], rotate: [0, -8, 8, 0], opacity: [1, 0.9, 0.4] },
          transition: { duration: 0.3 }
        },

  blinkPrompt: {
    animate: { opacity: [1, 0.15, 1] },
    transition: { duration: 0.85, repeat: Infinity, ease: 'linear' }
  },

  blockSlide: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { x: -35, opacity: 0 },
          animate: { x: 0, opacity: 1 },
          transition: { duration: 0.22, ease: [0.2, 0, 0, 1] as const }
        },

  tileFlip: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { scale: 0.9, opacity: 0 },
          animate: { scale: 1, opacity: 1 },
          transition: { duration: 0.2, ease: [0.2, 0, 0, 1] as const }
        }
};

/**
 * Grade 6 Mature Scholar Motion Presets (Restraint, Subtle, 150-300ms, Ease-Out, No Confetti)
 * Presets: fadeSlide, sharedElement, countUp, barGrow, ringFill, tooltipPop, checkDraw, cardLift, skeletonShimmer, tabIndicatorSlide
 */
export const grade6Motion = {
  fadeSlide: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const }
        },

  sharedElement: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { opacity: 0, scale: 0.98 },
          animate: { opacity: 1, scale: 1 },
          transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const }
        },

  countUp: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.12 } }
      : {
          initial: { opacity: 0, y: 4 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.2, ease: 'easeOut' }
        },

  barGrow: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0.6 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { scaleY: 0, originY: 1 },
          animate: { scaleY: 1, originY: 1 },
          transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const }
        },

  ringFill: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { pathLength: 1 }, animate: { pathLength: 1 } }
      : {
          initial: { pathLength: 0 },
          animate: { pathLength: 1 },
          transition: { duration: 0.3, ease: 'easeOut' }
        },

  tooltipPop: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.1 } }
      : {
          initial: { opacity: 0, scale: 0.88, y: 4 },
          animate: { opacity: 1, scale: 1, y: 0 },
          transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const }
        },

  checkDraw: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } }
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.3, ease: 'easeOut' }
        },

  cardLift: {
    whileHover: { y: -2, transition: { duration: 0.18, ease: 'easeOut' } },
    whileTap: { y: 0, scale: 0.99, transition: { duration: 0.08 } }
  },

  skeletonShimmer: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: 0.7 } }
      : {
          animate: { opacity: [0.45, 0.85, 0.45] },
          transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
        },

  tabIndicatorSlide: (reducedMotion = false) =>
    reducedMotion
      ? { transition: { duration: 0 } }
      : {
          layout: true,
          transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const }
        }
};

/**
 * Triggers particle celebration (confetti) respecting grade personality:
 * - Grades 3, 5: colorful burst in Kenyan & grade palette (capped <= 80)
 * - Grade 4: gentle storybook (no loud confetti)
 * - Grade 6: STRICTLY ZERO CONFETTI (subtle clean progress checkmark only)
 */
export function triggerGradeCelebration(grade: GradeTheme = '3', reducedMotion = false) {
  if (reducedMotion || grade === '6' || grade === '4') {
    return; // Grade 4 uses gentle storybook sparkles, Grade 6 uses clean checkmark
  }

  try {
    const colors = grade === '5'
      ? ['#E9442F', '#F5C437', '#4AB3E6', '#7A70F0', '#17B890']
      : ['#6C5CE7', '#FFA24D', '#FFC93C', '#2DBE6C', '#FF5A6E', '#3CCFA4'];

    confetti({
      particleCount: grade === '3' ? 65 : 60, // strictly capped <= 80
      spread: 70,
      origin: { y: 0.65 },
      colors,
      ticks: 160,
      gravity: 1.15,
      scalar: grade === '3' ? 1.1 : 0.95,
      disableForReducedMotion: true
    });
  } catch {
    // Safe fallback if canvas not available
  }
}


/**
 * Standard Page Transition Variants: Soft fade + slight slide-up (200-300ms)
 * Respects prefers-reduced-motion by collapsing to a simple fade.
 */
export const pageTransitionVariants = {
  initial: (reducedMotion = false) => ({
    opacity: 0,
    y: reducedMotion ? 0 : 12,
  }),
  animate: (reducedMotion = false) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: reducedMotion ? 0.15 : 0.25,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
  exit: (reducedMotion = false) => ({
    opacity: 0,
    y: reducedMotion ? 0 : -8,
    transition: {
      duration: reducedMotion ? 0.12 : 0.18,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
};

/**
 * Onboarding Slide Left / Right Variants (200-300ms)
 * Direction: +1 for next (enters from right, exits to left)
 *            -1 for back (enters from left, exits to right)
 */
export const onboardingSlideVariants = {
  enter: ({ direction = 1, reducedMotion = false }: { direction?: number; reducedMotion?: boolean } = {}) => ({
    x: reducedMotion ? 0 : direction > 0 ? 36 : -36,
    opacity: 0,
  }),
  center: (reducedMotion = false) => ({
    x: 0,
    opacity: 1,
    transition: {
      duration: reducedMotion ? 0.15 : 0.26,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
  exit: ({ direction = 1, reducedMotion = false }: { direction?: number; reducedMotion?: boolean } = {}) => ({
    x: reducedMotion ? 0 : direction < 0 ? 36 : -36,
    opacity: 0,
    transition: {
      duration: reducedMotion ? 0.12 : 0.18,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
};

/**
 * Staggered Entrance Presets for Cards, Subject Tiles, Lesson Lists & Leaderboard Rows (40-60ms stagger)
 */
export const staggerContainerVariants = {
  hidden: { opacity: 0 },
  show: (reducedMotion = false) => ({
    opacity: 1,
    transition: {
      staggerChildren: reducedMotion ? 0 : 0.05,
      delayChildren: reducedMotion ? 0 : 0.03,
    },
  }),
};

export const staggerItemVariants = {
  hidden: (reducedMotion = false) => ({
    opacity: 0,
    y: reducedMotion ? 0 : 12,
    scale: reducedMotion ? 1 : 0.98,
  }),
  show: (reducedMotion = false) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: reducedMotion ? 0.15 : 0.24,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
};

/**
 * Press Feedback: Every button and card scales down to ~0.96 on press and springs back
 */
export const tapSpringFeedback = (reducedMotion = false) => ({
  whileTap: reducedMotion ? { opacity: 0.85 } : { scale: 0.96 },
  transition: { type: 'spring' as const, stiffness: 450, damping: 25 },
});

/**
 * Kind heart shake animation when a heart is lost
 */
export const heartShakeVariants = (reducedMotion = false) =>
  reducedMotion
    ? {
        animate: { opacity: [1, 0.5, 1] },
        transition: { duration: 0.2 },
      }
    : {
        animate: { x: [0, -6, 6, -4, 4, -2, 2, 0] },
        transition: { duration: 0.35, ease: 'easeInOut' as const },
      };

/**
 * Pop animation with spring for streak, level-up and reward moments
 */
export const rewardPopVariants = (reducedMotion = false) =>
  reducedMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2 },
      }
    : {
        initial: { scale: 0.75, opacity: 0, y: 14 },
        animate: { scale: [0.75, 1.08, 1], opacity: 1, y: 0 },
        transition: { duration: 0.42, ease: [0.34, 1.56, 0.64, 1] as const },
      };
