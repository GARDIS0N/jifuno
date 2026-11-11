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
 * Grade 3 Joyful Forest Playground Motion Presets
 * Personality: Playful, springy, tactile, friendly (420 stiffness, 20 damping).
 * Strictly collapses to opacity/static when reducedMotion is true.
 */
export const grade3Motion = {
  screenTransition: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
      : {
          initial: { opacity: 0, y: 24, scale: 0.94 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: -16, scale: 0.96 },
          transition: { type: 'spring' as const, stiffness: 420, damping: 20 }
        },

  buttonPress: (reducedMotion = false) =>
    reducedMotion
      ? { whileTap: { opacity: 0.85 }, transition: { duration: 0.08 } }
      : {
          whileTap: { scale: 0.92, rotate: [-1.5, 1.5, 0] },
          whileHover: { scale: 1.03, transition: { duration: 0.15 } },
          transition: { type: 'spring' as const, stiffness: 420, damping: 20 }
        },

  correctPop: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18 } }
      : {
          initial: { scale: 0.8, opacity: 0 },
          animate: { scale: [0.8, 1.25, 1], rotate: [-8, 8, 0], opacity: 1 },
          transition: { duration: 0.35, ease: [0.34, 1.56, 0.64, 1] as const }
        },

  wrongShake: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: [1, 0.6, 1] }, transition: { duration: 0.25 } }
      : {
          animate: { x: [0, -8, 8, -6, 6, -2, 2, 0] },
          transition: { duration: 0.38, ease: 'easeInOut' as const }
        },

  rewardBounce: (reducedMotion = false) =>
    reducedMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : {
          initial: { scale: 0.6, opacity: 0 },
          animate: { scale: [0.6, 1.3, 1], rotate: [-6, 6, 0], opacity: 1 },
          transition: { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] as const }
        },

  kasukuBob: (reducedMotion = false) =>
    reducedMotion
      ? { animate: { opacity: 1 } }
      : {
          animate: { y: [0, -6, 0], rotate: [0, 2, -2, 0] },
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const }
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
