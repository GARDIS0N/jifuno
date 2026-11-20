import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  GradeTheme,
  GradeUITokens,
  applyGradeTheme,
  getCurrentGradeTheme,
  getGradeUITokens,
  initGradeTheme,
  normalizeGrade
} from '../utils/themeManager.js';
import { GradeUiTokens, getGradeUiTokens } from '../utils/gradeStyles.js';

export type ReadingFontOption = 'default' | 'lexend' | 'atkinson';

const READING_FONT_STORAGE_KEY = 'jifuno_reading_font';

export function getSavedReadingFont(): ReadingFontOption {
  if (typeof localStorage === 'undefined') return 'default';
  try {
    const val = localStorage.getItem(READING_FONT_STORAGE_KEY);
    if (val === 'lexend' || val === 'atkinson' || val === 'default') return val;
  } catch {
    // ignore storage errors
  }
  return 'default';
}

export function applyReadingFont(font: ReadingFontOption): void {
  if (typeof document !== 'undefined') {
    if (font === 'default') {
      document.documentElement.removeAttribute('data-reading-font');
    } else {
      document.documentElement.setAttribute('data-reading-font', font);
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(READING_FONT_STORAGE_KEY, font);
    } catch {
      // ignore storage errors
    }
  }
}

export interface ThemeContextValue {
  grade: GradeTheme;
  setGrade: (grade: GradeTheme | string, isPreview?: boolean) => void;
  tokens: GradeUITokens;
  uiTokens: GradeUiTokens;
  readingFont: ReadingFontOption;
  setReadingFont: (font: ReadingFontOption) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [grade, setGradeState] = useState<GradeTheme>(() => {
    if (typeof window !== 'undefined') {
      return initGradeTheme();
    }
    return '3';
  });

  const [readingFont, setReadingFontState] = useState<ReadingFontOption>(() => getSavedReadingFont());

  useEffect(() => {
    applyReadingFont(readingFont);
  }, [readingFont]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const current = getCurrentGradeTheme();
    if (current !== grade) {
      setGradeState(current);
    }

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-grade') {
          setGradeState(getCurrentGradeTheme());
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-grade']
    });
    return () => observer.disconnect();
  }, [grade]);

  const setGrade = useCallback((nextGrade: GradeTheme | string, isPreview = false) => {
    const normalized = applyGradeTheme(normalizeGrade(nextGrade), isPreview);
    setGradeState(normalized);
  }, []);

  const setReadingFont = useCallback((font: ReadingFontOption) => {
    applyReadingFont(font);
    setReadingFontState(font);
  }, []);

  const value: ThemeContextValue = {
    grade,
    setGrade,
    tokens: getGradeUITokens(grade),
    uiTokens: getGradeUiTokens(grade),
    readingFont,
    setReadingFont
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (ctx) return ctx;
  const fallbackGrade = getCurrentGradeTheme();
  return {
    grade: fallbackGrade,
    setGrade: (nextGrade, isPreview = false) => {
      applyGradeTheme(nextGrade, isPreview);
    },
    tokens: getGradeUITokens(fallbackGrade),
    uiTokens: getGradeUiTokens(fallbackGrade),
    readingFont: getSavedReadingFont(),
    setReadingFont: applyReadingFont
  };
}

export default ThemeProvider;
