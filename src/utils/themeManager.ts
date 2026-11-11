/**
 * Jifuno Grade-Based UI Colour Theme System
 *
 * Single Source of Truth for Grade-Based Theme Application
 * Supports Grades 3, 4, 5, and 6 with automatic detection,
 * persistence, anti-flash restoration, and developer preview mode.
 *
 * Default theme: Grade 3 (Bright and Playful)
 */

export type GradeTheme = '3' | '4' | '5' | '6';

export const DEFAULT_GRADE_THEME: GradeTheme = '3';

export const GRADE_THEME_STORAGE_KEY = 'jifuno_active_grade';

/**
 * Normalizes any grade string, ID, or code to a canonical GradeTheme ('3' | '4' | '5' | '6').
 * Fallback is strictly Grade 3 whenever the value is missing, invalid, or undefined.
 */
export function normalizeGrade(gradeInput: unknown): GradeTheme {
  if (gradeInput === null || gradeInput === undefined) {
    return DEFAULT_GRADE_THEME;
  }

  const str = String(gradeInput).trim().toLowerCase();

  // Direct numeric matches
  if (str === '3' || str === 'grade-3' || str === 'g3' || str === 'grade 3') return '3';
  if (str === '4' || str === 'grade-4' || str === 'g4' || str === 'grade 4') return '4';
  if (str === '5' || str === 'grade-5' || str === 'g5' || str === 'grade 5') return '5';
  if (str === '6' || str === 'grade-6' || str === 'g6' || str === 'grade 6') return '6';

  // Regex extraction for any string containing a grade number 3-6
  const match = str.match(/\b([3-6])\b/);
  if (match && (match[1] === '3' || match[1] === '4' || match[1] === '5' || match[1] === '6')) {
    return match[1] as GradeTheme;
  }

  // Fallback to Grade 3
  return DEFAULT_GRADE_THEME;
}

/**
 * Retrieves the currently active grade theme from the document root or localStorage.
 */
export function getCurrentGradeTheme(): GradeTheme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-grade');
    if (attr === '3' || attr === '4' || attr === '5' || attr === '6') {
      return attr as GradeTheme;
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(GRADE_THEME_STORAGE_KEY);
      if (saved) return normalizeGrade(saved);
    } catch {
      // Ignore localStorage access errors (e.g. private browsing)
    }
  }

  return DEFAULT_GRADE_THEME;
}

/**
 * Primary theme meta-colors for mobile address bar (PWA / Chrome)
 */
const GRADE_THEME_COLORS: Record<GradeTheme, string> = {
  '3': '#07835C',
  '4': '#6A4DFF',
  '5': '#6B4DFF',
  '6': '#4A34E0',
};

/**
 * Applies a grade theme to the application root HTML element.
 * Respects developer preview locks so previewing does not get stomped by background renders.
 */
export function applyGradeTheme(gradeInput: unknown, isPreview = false): GradeTheme {
  const grade = normalizeGrade(gradeInput);

  if (typeof document !== 'undefined') {
    // If developer preview is active and this is not a preview call, keep the preview intact
    if (!isPreview && (window as unknown as { __jifunoPreviewActive?: boolean }).__jifunoPreviewActive) {
      return getCurrentGradeTheme();
    }

    document.documentElement.setAttribute('data-grade', grade);

    // Update <meta name="theme-color"> if present
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', GRADE_THEME_COLORS[grade] || '#6C5CE7');
    }
  }

  if (!isPreview && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(GRADE_THEME_STORAGE_KEY, grade);
    } catch {
      // Ignore localStorage access errors
    }
  }

  return grade;
}

/**
 * Resets the application theme back to the default Grade 3.
 * Used on user logout to prevent theme leakage between learners.
 */
export function resetGradeTheme(): void {
  if (typeof window !== 'undefined') {
    (window as unknown as { __jifunoPreviewActive?: boolean }).__jifunoPreviewActive = false;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(GRADE_THEME_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-grade', DEFAULT_GRADE_THEME);
  }
}

import { useState, useEffect } from 'react';

/**
 * Initializes the grade theme on application startup.
 * Called before or during React hydration to guarantee zero theme flash.
 * Also checks for URL query ?grade=3|4|5|6 for dev previews.
 */
export function initGradeTheme(persistedGrade?: unknown): GradeTheme {
  // Check URL query parameter first for developer preview (?grade=3|4|5|6)
  if (typeof window !== 'undefined') {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const queryGrade = urlParams.get('grade');
      if (queryGrade && ['3', '4', '5', '6'].includes(queryGrade)) {
        (window as unknown as { __jifunoPreviewActive?: boolean }).__jifunoPreviewActive = true;
        return applyGradeTheme(queryGrade, true);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }

  const grade = persistedGrade ? normalizeGrade(persistedGrade) : getCurrentGradeTheme();
  return applyGradeTheme(grade);
}

export type GradeSkin = 'mascot-playground' | 'illustrated-story' | 'arcade-game' | 'clean-dashboard';

export interface GradeUITokens {
  grade: GradeTheme;
  skin: GradeSkin;
  isGrade3: boolean;
  isGrade4: boolean;
  isGrade5: boolean;
  isGrade6: boolean;
  mascotName?: string;
  hasMascot: boolean;
  fontDisplay: string;
  fontBody: string;
  radiusCard: string;
  radiusTile: string;
  radiusButton: string;
  borderWidth: string;
  borderLine: string;
  shadowCard: string;
  shadowTile: string;
  motionSpeed: number;
  motionEase: string;
  onBackground: string;
  cta: string;
  onCta: string;
}

export function getGradeUITokens(grade: GradeTheme): GradeUITokens {
  switch (grade) {
    case '4':
      return {
        grade: '4',
        skin: 'illustrated-story',
        isGrade3: false,
        isGrade4: true,
        isGrade5: false,
        isGrade6: false,
        mascotName: 'Mbweha the Fox',
        hasMascot: true,
        fontDisplay: "'Nunito', 'Quicksand', sans-serif",
        fontBody: "'Nunito', sans-serif",
        radiusCard: '22px',
        radiusTile: '24px',
        radiusButton: '18px',
        borderWidth: '0px',
        borderLine: 'transparent',
        shadowCard: '0 10px 24px rgba(79, 53, 194, 0.18)',
        shadowTile: '0 10px 24px rgba(79, 53, 194, 0.18)',
        motionSpeed: 1.0,
        motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
        onBackground: '#FFFFFF',
        cta: '#FFC400',
        onCta: '#1A1A2E',
      };
    case '5':
      return {
        grade: '5',
        skin: 'arcade-game',
        isGrade3: false,
        isGrade4: false,
        isGrade5: true,
        isGrade6: false,
        mascotName: undefined,
        hasMascot: false,
        fontDisplay: "'Lilita One', 'Rubik', cursive, sans-serif",
        fontBody: "'Rubik', sans-serif",
        radiusCard: '16px',
        radiusTile: '14px',
        radiusButton: '14px',
        borderWidth: '3px',
        borderLine: '#0D0D0D',
        shadowCard: '5px 5px 0 #0D0D0D',
        shadowTile: '5px 5px 0 #0D0D0D',
        motionSpeed: 0.85,
        motionEase: 'cubic-bezier(0.2, 0, 0, 1)',
        onBackground: '#FFFFFF',
        cta: '#FFD60A',
        onCta: '#0D0D0D',
      };
    case '6':
      return {
        grade: '6',
        skin: 'clean-dashboard',
        isGrade3: false,
        isGrade4: false,
        isGrade5: false,
        isGrade6: true,
        mascotName: undefined,
        hasMascot: false,
        fontDisplay: "'Plus Jakarta Sans', sans-serif",
        fontBody: "'Inter', 'Plus Jakarta Sans', sans-serif",
        radiusCard: '18px',
        radiusTile: '16px',
        radiusButton: '14px',
        borderWidth: '1px',
        borderLine: '#D6D6E2',
        shadowCard: '0 4px 16px rgba(22, 22, 34, 0.10)',
        shadowTile: '0 4px 16px rgba(22, 22, 34, 0.10)',
        motionSpeed: 0.8,
        motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
        onBackground: '#161622',
        cta: '#4A34E0',
        onCta: '#FFFFFF',
      };
    case '3':
    default:
      return {
        grade: '3',
        skin: 'mascot-playground',
        isGrade3: true,
        isGrade4: false,
        isGrade5: false,
        isGrade6: false,
        mascotName: 'Kasuku the Parrot',
        hasMascot: true,
        fontDisplay: "'Fredoka', cursive, sans-serif",
        fontBody: "'Nunito', sans-serif",
        radiusCard: '28px',
        radiusTile: '32px',
        radiusButton: '9999px',
        borderWidth: '0px',
        borderLine: 'transparent',
        shadowCard: '0 5px 0 rgba(0, 0, 0, 0.28)',
        shadowTile: '0 5px 0 rgba(0, 0, 0, 0.28)',
        motionSpeed: 1.2,
        motionEase: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        onBackground: '#F4F8E8',
        cta: '#FFD34F',
        onCta: '#17352C',
      };
  }
}

/**
 * React hook that subscribes to the active grade theme on document.documentElement.
 * Updates immediately whenever the grade changes, providing full grade tokens and helpers.
 */
export function useGradeUI(): GradeUITokens {
  const [activeGrade, setActiveGrade] = useState<GradeTheme>(getCurrentGradeTheme);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    // Check initial
    const current = getCurrentGradeTheme();
    if (current !== activeGrade) {
      setActiveGrade(current);
    }

    // Observe changes to data-grade on <html>
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-grade') {
          const newGrade = getCurrentGradeTheme();
          setActiveGrade(newGrade);
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-grade']
    });

    return () => observer.disconnect();
  }, [activeGrade]);

  return getGradeUITokens(activeGrade);
}

// ============================================================================
// PHASE 9: DEVELOPER PREVIEW TOOLS (Safe, isolated, non-persistent)
// ============================================================================

export interface JifunoDevThemeTools {
  previewGrade: (grade: '3' | '4' | '5' | '6') => void;
  resetGradeTheme: () => void;
  getCurrentGrade: () => GradeTheme;
}

if (typeof window !== 'undefined') {
  // Developer Console Helper: window.__jifunoPreviewGrade('3' | '4' | '5' | '6')
  (window as unknown as { __jifunoPreviewGrade: (grade: unknown) => void }).__jifunoPreviewGrade = (grade: unknown) => {
    (window as unknown as { __jifunoPreviewActive: boolean }).__jifunoPreviewActive = true;
    const applied = applyGradeTheme(grade, true);
    console.info(
      `%c[Jifuno Theme Preview]%c Active theme temporarily set to Grade ${applied}.\n%cℹ️ Developer mode: Learner profile and Supabase are UNCHANGED.\nCall window.__jifunoResetGradeTheme() or document.documentElement.setAttribute('data-grade', '...') to switch.`,
      'color: #6C5CE7; font-weight: bold;',
      'color: inherit; font-weight: bold;',
      'color: #888;'
    );
  };

  // Developer Console Helper: window.__jifunoResetGradeTheme()
  (window as unknown as { __jifunoResetGradeTheme: () => void }).__jifunoResetGradeTheme = () => {
    (window as unknown as { __jifunoPreviewActive: boolean }).__jifunoPreviewActive = false;
    const restored = getCurrentGradeTheme();
    applyGradeTheme(restored, false);
    console.info(`%c[Jifuno Theme Preview]%c Developer preview exited. Restored active learner grade (${restored}).`, 'color: #10B981; font-weight: bold;', 'color: inherit;');
  };
}
