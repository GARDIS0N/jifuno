import { setReducedMotionPreference } from './motion.js';
import { getGradeUiTokens } from './gradeStyles.js';
import { normalizeGrade } from './themeManager.js';

export type ReadingFontChoice = 'default' | 'lexend' | 'atkinson';
export type TextScaleOption = 100 | 115 | 130;

export interface AccessibilityPreferences {
  reduceMotion: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  readingFont: ReadingFontChoice;
  textScale: TextScaleOption;
  grade6ReadAloudEnabled: boolean;
}

const A11Y_STORAGE_KEY = 'jifuno_accessibility_prefs';

const DEFAULT_PREFS: AccessibilityPreferences = {
  reduceMotion: false,
  soundEnabled: true,
  hapticsEnabled: true,
  readingFont: 'default',
  textScale: 100,
  grade6ReadAloudEnabled: false
};

const memFallback = new Map<string, AccessibilityPreferences>();

export function getAccessibilityPreferences(): AccessibilityPreferences {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(A11Y_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<AccessibilityPreferences>) };
      }
    }
  } catch {
    // use memory fallback
  }
  return memFallback.get(A11Y_STORAGE_KEY) || { ...DEFAULT_PREFS };
}

export function applyAccessibilityPreferences(
  prefs: AccessibilityPreferences,
  currentGrade: string | null = null
): void {
  setReducedMotionPreference(prefs.reduceMotion);
  if (typeof document === 'undefined' || !document.documentElement) return;

  const root = document.documentElement;
  root.style.fontSize = `${prefs.textScale}%`;
  root.dataset.readingFont = prefs.readingFont;

  if (prefs.readingFont === 'lexend') {
    root.style.setProperty('--font-body', "'Lexend', sans-serif");
  } else if (prefs.readingFont === 'atkinson') {
    root.style.setProperty('--font-body', "'Atkinson Hyperlegible', sans-serif");
  } else {
    const tokens = getGradeUiTokens(normalizeGrade(currentGrade));
    root.style.setProperty('--font-body', tokens.fontBody);
  }
}

export function saveAccessibilityPreferences(
  partial: Partial<AccessibilityPreferences>,
  currentGrade: string | null = null
): AccessibilityPreferences {
  const next: AccessibilityPreferences = {
    ...getAccessibilityPreferences(),
    ...partial
  };
  memFallback.set(A11Y_STORAGE_KEY, next);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // non-blocking
  }
  applyAccessibilityPreferences(next, currentGrade);
  return next;
}
