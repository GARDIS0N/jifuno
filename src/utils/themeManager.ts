/**
 * Jifuno Grade-Based UI Colour Theme System
 *
 * Single Source of Truth for Grade-Based Theme Application
 * Supports Grades 3, 4, 5, and 6 with automatic detection,
 * persistence, anti-flash restoration, and developer preview mode.
 *
 * Default theme: Grade 3 (Bright and Playful)
 */

export type GradeTheme = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

export const DEFAULT_GRADE_THEME: GradeTheme = '3';

export const GRADE_THEME_STORAGE_KEY = 'jifuno_active_grade';

const VALID_THEME_KEYS = new Set<string>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

/**
 * Normalizes any grade string, ID, or code to a canonical GradeTheme ('1'..'9').
 * Fallback is strictly Grade 3 whenever the value is missing, invalid, or undefined.
 */
export function normalizeGrade(gradeInput: unknown): GradeTheme {
  if (gradeInput === null || gradeInput === undefined) {
    return DEFAULT_GRADE_THEME;
  }

  const str = String(gradeInput).trim().toLowerCase();

  // Direct numeric / canonical matches (e.g. '1'..'9', 'grade-1'..'grade-9', 'g1'..'g9')
  const directMatch = str.match(/^(?:grade[-\s]?|g)?([1-9])$/);
  if (directMatch && VALID_THEME_KEYS.has(directMatch[1])) {
    return directMatch[1] as GradeTheme;
  }

  // Regex extraction for any string containing a single grade number 1-9
  const match = str.match(/\b([1-9])\b/);
  if (match && VALID_THEME_KEYS.has(match[1])) {
    return match[1] as GradeTheme;
  }

  // Fallback to Grade 3
  return DEFAULT_GRADE_THEME;
}

export interface PreferredGradeSources {
  persistedProfileGradeId?: string | null;
  onboardingGradeId?: string | null;
  storedThemeGrade?: string | null;
}

/**
 * Resolves the canonical grade ID (`grade-1`..`grade-9`) that should govern
 * `<html data-grade>` on startup and route transitions, preventing guest
 * learners in dark-theme grades (Grades 6–9) from being reset to Grade 3 cream.
 */
export function resolvePreferredGradeId(sources: PreferredGradeSources): string {
  const candidate =
    sources.persistedProfileGradeId ||
    sources.onboardingGradeId ||
    sources.storedThemeGrade;
  if (!candidate) {
    return `grade-${DEFAULT_GRADE_THEME}`;
  }
  return `grade-${normalizeGrade(candidate)}`;
}

/**
 * Retrieves the currently active grade theme from the document root or localStorage.
 */
export function getCurrentGradeTheme(): GradeTheme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-grade');
    if (attr && VALID_THEME_KEYS.has(attr)) {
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
  '1': '#E85D26',
  '2': '#0F766E',
  '3': '#FF7A1A',
  '4': '#FFC400',
  '5': '#FF6B5A',
  '6': '#B8F23A',
  '7': '#38BDF8',
  '8': '#F5B700',
  '9': '#2DD4BF',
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
  themeName: string;
  skin: GradeSkin;
  isGrade3: boolean;
  isGrade4: boolean;
  isGrade5: boolean;
  isGrade6: boolean;
  mascotName: string;
  buddyId: 'duma' | 'sungura' | 'twiga' | 'tai';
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
  minTouchTarget: number;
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
        themeName: 'Twilight Market',
        skin: 'illustrated-story',
        isGrade3: false,
        isGrade4: true,
        isGrade5: false,
        isGrade6: false,
        mascotName: 'Sungura the Hare',
        buddyId: 'sungura',
        hasMascot: true,
        fontDisplay: "'Baloo 2', 'Nunito', sans-serif",
        fontBody: "'Nunito', sans-serif",
        radiusCard: '22px',
        radiusTile: '22px',
        radiusButton: '16px',
        borderWidth: '2px',
        borderLine: '#6A58E0',
        shadowCard: '0 6px 0 #261980',
        shadowTile: '0 6px 0 #261980',
        minTouchTarget: 56,
        motionSpeed: 1.0,
        motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
        onBackground: '#FFFFFF',
        cta: '#FFC400',
        onCta: '#1B1245',
      };
    case '5':
      return {
        grade: '5',
        themeName: 'Rift Valley Explorers',
        skin: 'arcade-game',
        isGrade3: false,
        isGrade4: false,
        isGrade5: true,
        isGrade6: false,
        mascotName: 'Twiga the Giraffe',
        buddyId: 'twiga',
        hasMascot: true,
        fontDisplay: "'Baloo 2', 'Nunito', sans-serif",
        fontBody: "'Nunito', sans-serif",
        radiusCard: '20px',
        radiusTile: '20px',
        radiusButton: '16px',
        borderWidth: '2px',
        borderLine: '#1E917A',
        shadowCard: '0 4px 0 #093D33',
        shadowTile: '0 4px 0 #093D33',
        minTouchTarget: 48,
        motionSpeed: 0.9,
        motionEase: 'cubic-bezier(0.2, 0, 0, 1)',
        onBackground: '#FFFFFF',
        cta: '#FF6B5A',
        onCta: '#2B0A06',
      };
    case '6':
      return {
        grade: '6',
        themeName: 'Coast to Sky',
        skin: 'clean-dashboard',
        isGrade3: false,
        isGrade4: false,
        isGrade5: false,
        isGrade6: true,
        mascotName: 'Tai the Eagle',
        buddyId: 'tai',
        hasMascot: true,
        fontDisplay: "'Poppins', 'Nunito Sans', sans-serif",
        fontBody: "'Nunito Sans', sans-serif",
        radiusCard: '20px',
        radiusTile: '20px',
        radiusButton: '16px',
        borderWidth: '1px',
        borderLine: '#284A96',
        shadowCard: '0 4px 12px rgba(5, 16, 40, 0.25)',
        shadowTile: '0 4px 12px rgba(5, 16, 40, 0.25)',
        minTouchTarget: 48,
        motionSpeed: 0.85,
        motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
        onBackground: '#FFFFFF',
        cta: '#B8F23A',
        onCta: '#0B1F4B',
      };
    case '3':
    default:
      return {
        grade: '3',
        themeName: 'Savannah Sunrise',
        skin: 'mascot-playground',
        isGrade3: true,
        isGrade4: false,
        isGrade5: false,
        isGrade6: false,
        mascotName: 'Duma the Cheetah Cub',
        buddyId: 'duma',
        hasMascot: true,
        fontDisplay: "'Fredoka', 'Baloo 2', cursive, sans-serif",
        fontBody: "'Andika', 'Nunito', sans-serif",
        radiusCard: '24px',
        radiusTile: '24px',
        radiusButton: '16px',
        borderWidth: '2px',
        borderLine: '#E6CFA0',
        shadowCard: '0 4px 0 #E6CFA0',
        shadowTile: '0 4px 0 #E6CFA0',
        minTouchTarget: 64,
        motionSpeed: 1.1,
        motionEase: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        onBackground: '#2B1A00',
        cta: '#FF7A1A',
        onCta: '#2B1A00',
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
