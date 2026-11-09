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
  '3': '#6C5CE7',
  '4': '#6C5CE7',
  '5': '#6C5CE7',
  '6': '#5B4FD1',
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

/**
 * Initializes the grade theme on application startup.
 * Called before or during React hydration to guarantee zero theme flash.
 */
export function initGradeTheme(persistedGrade?: unknown): GradeTheme {
  const grade = persistedGrade ? normalizeGrade(persistedGrade) : getCurrentGradeTheme();
  return applyGradeTheme(grade);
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
