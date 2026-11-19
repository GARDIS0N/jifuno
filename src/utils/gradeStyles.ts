import { GradeTheme, normalizeGrade } from './themeManager.js';

export interface GradeStyleSet {
  /** Outer centered card container on tablet/desktop (>768px) */
  shellCard: string;
  /** Primary page heading text */
  heading: string;
  /** Standard page body text */
  pageText: string;
  /** Muted helper/subtitle text */
  mutedText: string;
  /** Standard unselected card surface */
  card: string;
  /** Selected/active card surface */
  selectedCard: string;
  /** Primary action button (enabled) */
  primaryButton: string;
  /** Primary action button (disabled) */
  disabledButton: string;
  /** Option button states for Quick Level Check & quizzes */
  optionButton: {
    base: string;
    default: string;
    selected: string;
    correct: string;
    wrong: string;
    tick: string;
  };
  /** Secondary/skip text button */
  secondaryTextButton: string;
  /** Footer border and text */
  footerBorder: string;
  footerText: string;
  footerLinkHover: string;
}

export const GRADE_STYLES: Record<GradeTheme, GradeStyleSet> = {
  '3': {
    shellCard:
      'md:rounded-[32px] md:bg-[#FFD84D] md:border-4 md:border-[#FFC21A] md:shadow-2xl',
    heading: 'text-[#1A1A2E]',
    pageText: 'text-[#1A1A2E]',
    mutedText: 'text-[#3D3D5C]',
    card: 'rounded-[28px] bg-white border-2 border-[#FFC21A] text-[#1A1A2E] hover:border-[#5B2EFF] shadow-sm',
    selectedCard:
      'rounded-[28px] bg-[#FFC21A] border-2 border-[#5B2EFF] text-[#1A1A2E] ring-4 ring-[#5B2EFF]/25 shadow-md',
    primaryButton:
      'rounded-full bg-[#5B2EFF] hover:bg-[#3A14C9] text-white shadow-lg shadow-[#5B2EFF]/30',
    disabledButton:
      'disabled:bg-[#E2CFAE] disabled:text-[#3D3D5C] disabled:shadow-none',
    optionButton: {
      base: 'rounded-full',
      default: 'bg-white border-[#FFC21A] text-[#1A1A2E] hover:border-[#5B2EFF] shadow-sm',
      selected: 'bg-[#FFC21A] border-[#5B2EFF] text-[#1A1A2E] ring-4 ring-[#5B2EFF]/20 font-bold shadow-md',
      correct: 'bg-[#00A84F]/15 border-[#00A84F] text-[#1A1A2E] font-black',
      wrong: 'bg-[#FFC21A] border-[#FF6A00] text-[#1A1A2E]',
      tick: 'text-[#1FA85A] font-black'
    },
    secondaryTextButton: 'text-[#3F3F5C] hover:text-[#161622]',
    footerBorder: 'border-[#1A1A2E]/20',
    footerText: 'text-[#1A1A2E]',
    footerLinkHover: 'hover:text-[#5B2EFF]'
  },
  '4': {
    shellCard:
      'md:rounded-[28px] md:bg-[#3A27B0] md:border-2 md:border-[#6A4DFF] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-white/90',
    card: 'rounded-[22px] bg-white border-2 border-[#4F3CD0] text-[#1A1A2E] hover:border-[#6A4DFF] shadow-sm',
    selectedCard:
      'rounded-[22px] bg-[#4F3CD0] border-2 border-[#FFC400] text-white ring-4 ring-[#FFC400]/25 shadow-md',
    primaryButton:
      'rounded-[18px] bg-[#FFC400] hover:bg-[#FFA500] text-[#1A1A2E] shadow-[0_5px_0_#C29300]',
    disabledButton:
      'disabled:bg-[#4F3CD0] disabled:text-white/85 disabled:shadow-none',
    optionButton: {
      base: 'rounded-[18px]',
      default: 'bg-white border-[#4F3CD0] text-[#1A1A2E] hover:border-[#6A4DFF] shadow-sm',
      selected: 'bg-[#4F3CD0] border-[#FFC400] text-white ring-4 ring-[#FFC400]/20 font-bold shadow-md',
      correct: 'bg-[#00A84F] border-[#00A84F] text-white font-black',
      wrong: 'bg-[#E0143C] border-[#E0143C] text-white',
      tick: 'text-white font-black text-lg'
    },
    secondaryTextButton: 'text-white/90 hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-white/90',
    footerLinkHover: 'hover:text-white'
  },
  '5': {
    shellCard:
      'md:rounded-[20px] md:bg-[#14123A] md:border-[3px] md:border-[#0D0D0D] md:shadow-[8px_8px_0_#0D0D0D]',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-white/90',
    card: 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] hover:bg-[#26225E]/20 shadow-[4px_4px_0_#0D0D0D]',
    selectedCard:
      'rounded-[16px] bg-[#FFD60A] border-[3px] border-[#0D0D0D] text-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D]',
    primaryButton:
      'rounded-[14px] bg-[#FFD60A] hover:bg-[#E5C008] text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]',
    disabledButton:
      'disabled:bg-[#26225E] disabled:text-white/85',
    optionButton: {
      base: 'rounded-[14px] border-[3px] border-[#0D0D0D]',
      default: 'bg-white border-[#0D0D0D] text-[#1A1A1A] hover:bg-[#26225E]/20 shadow-[3px_3px_0_#0D0D0D]',
      selected: 'bg-[#FFD60A] border-[#0D0D0D] text-[#0D0D0D] ring-4 ring-[#0D0D0D]/20 font-black shadow-[3px_3px_0_#0D0D0D]',
      correct: 'bg-[#00B24C] border-[#0D0D0D] text-white font-black shadow-[3px_3px_0_#0D0D0D]',
      wrong: 'bg-[#FF3B1F] border-[#0D0D0D] text-white font-black shadow-[3px_3px_0_#0D0D0D]',
      tick: 'text-white font-black text-lg'
    },
    secondaryTextButton: 'text-white/90 hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-white/90',
    footerLinkHover: 'hover:text-white'
  },
  '6': {
    shellCard:
      'md:rounded-[24px] md:bg-[#E3DEFF] md:border md:border-[#D6D6E2] md:shadow-xl',
    heading: 'text-[#161622]',
    pageText: 'text-[#161622]',
    mutedText: 'text-[#3F3F5C]',
    card: 'rounded-[18px] bg-white border border-[#D6D6E2] text-[#161622] hover:border-[#4A34E0] shadow-xs',
    selectedCard:
      'rounded-[18px] bg-[#CFC7FF] border-2 border-[#4A34E0] text-[#161622] shadow-xs',
    primaryButton:
      'rounded-[14px] bg-[#4A34E0] hover:bg-[#2F1FB0] text-white shadow-sm font-bold',
    disabledButton:
      'disabled:bg-[#CFC7FF] disabled:text-[#3F3F5C]',
    optionButton: {
      base: 'rounded-[14px]',
      default: 'bg-white border border-[#D6D6E2] text-[#161622] hover:border-[#4A34E0] shadow-xs',
      selected: 'bg-[#CFC7FF] border-2 border-[#4A34E0] text-[#161622] font-bold shadow-xs',
      correct: 'bg-[#0E9F4F]/15 border-2 border-[#0E9F4F] text-[#161622] font-bold shadow-xs',
      wrong: 'bg-[#D61F3A]/15 border-2 border-[#D61F3A] text-[#161622] font-medium shadow-xs',
      tick: 'text-[#178F45] font-black'
    },
    secondaryTextButton: 'text-[#3F3F5C] hover:text-[#161622]',
    footerBorder: 'border-[#1A1A2E]/20',
    footerText: 'text-[#1A1A2E]',
    footerLinkHover: 'hover:text-[#5B2EFF]'
  }
};

export function getGradeStyles(grade: GradeTheme | string | null | undefined): GradeStyleSet {
  const normalized = normalizeGrade(grade);
  return GRADE_STYLES[normalized];
}

/**
 * Duolingo-style tactile UI colour tokens per grade (Stage 7A).
 * All colour values are derived from the grade themes in src/index.css and
 * verified to meet WCAG AA (>= 4.5:1) for every text/background pair.
 */
export interface GradeUiTokens {
  grade: GradeTheme;
  name: string;
  pageBg: string;
  surfaceBg: string;
  primary: string;
  primaryEdge: string;
  primaryText: string;
  selectedBg: string;
  selectedBorder: string;
  selectedEdge: string;
  selectedText: string;
  correctBg: string;
  correctBorder: string;
  correctEdge: string;
  correctText: string;
  wrongBg: string;
  wrongBorder: string;
  wrongEdge: string;
  wrongText: string;
  dangerBg: string;
  dangerEdge: string;
  dangerText: string;
  successBg: string;
  successEdge: string;
  successText: string;
  neutralBg: string;
  neutralBorder: string;
  neutralEdge: string;
  neutralText: string;
  mutedText: string;
  cardMutedText: string;
  headingText: string;
  cardHeadingText: string;
  disabledBg: string;
  disabledBorder: string;
  disabledText: string;
  progressTrack: string;
  progressFill: string;
  progressHighlight: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
}

const SHARED_SEMANTIC_UI_TOKENS = {
  selectedBg: '#DDF4FF',
  selectedBorder: '#1CB0F6',
  selectedEdge: '#1488C4',
  selectedText: '#0B4A6F',
  correctBg: '#E8F8F0',
  correctBorder: '#00A84F',
  correctEdge: '#007A39',
  correctText: '#0B5E2E',
  wrongBg: '#FFECEF',
  wrongBorder: '#D61F3A',
  wrongEdge: '#9E1429',
  wrongText: '#9B112B',
  dangerBg: '#D61F3A',
  dangerEdge: '#9E1429',
  dangerText: '#FFFFFF',
  successBg: '#0C7F3E',
  successEdge: '#085A2C',
  successText: '#FFFFFF',
  disabledBg: '#E5E7EB',
  disabledBorder: '#D1D5DB',
  disabledText: '#4B5563',
  progressFill: '#22A854',
  progressHighlight: '#6EE79A'
} as const;

export const GRADE_UI_TOKENS: Record<GradeTheme, GradeUiTokens> = {
  '3': {
    grade: '3',
    name: 'Grade 3 · Sunshine Playground',
    pageBg: '#FFD84D',
    surfaceBg: '#FFC21A',
    primary: '#5B2EFF',
    primaryEdge: '#3A14C9',
    primaryText: '#FFFFFF',
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#E2CFAE',
    neutralEdge: '#D1B88C',
    neutralText: '#1A1A2E',
    mutedText: '#3D3D5C',
    cardMutedText: '#3D3D5C',
    headingText: '#1A1A2E',
    cardHeadingText: '#1A1A2E',
    progressTrack: '#E6BD33',
    chipBg: '#FFFFFF',
    chipBorder: '#E2CFAE',
    chipText: '#1A1A2E'
  },
  '4': {
    grade: '4',
    name: 'Grade 4 · Storybook Dusk',
    pageBg: '#3A27B0',
    surfaceBg: '#4F3CD0',
    primary: '#FFC400',
    primaryEdge: '#C29300',
    primaryText: '#1A1A2E',
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#C7C2EC',
    neutralEdge: '#A69EDB',
    neutralText: '#1A1A2E',
    mutedText: '#E8E4FF',
    cardMutedText: '#3D3D5C',
    headingText: '#FFFFFF',
    cardHeadingText: '#1A1A2E',
    progressTrack: '#2A1B82',
    chipBg: '#4F3CD0',
    chipBorder: '#7B69F0',
    chipText: '#FFFFFF'
  },
  '5': {
    grade: '5',
    name: 'Grade 5 · Arcade Night',
    pageBg: '#14123A',
    surfaceBg: '#26225E',
    primary: '#FFD60A',
    primaryEdge: '#B89800',
    primaryText: '#0D0D0D',
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#0D0D0D',
    neutralEdge: '#0D0D0D',
    neutralText: '#1A1A1A',
    mutedText: '#E2E0FF',
    cardMutedText: '#3A3A3A',
    headingText: '#FFFFFF',
    cardHeadingText: '#1A1A1A',
    progressTrack: '#26225E',
    chipBg: '#26225E',
    chipBorder: '#4B4596',
    chipText: '#FFFFFF'
  },
  '6': {
    grade: '6',
    name: 'Grade 6 · Clean & Modern',
    pageBg: '#E3DEFF',
    surfaceBg: '#CFC7FF',
    primary: '#4A34E0',
    primaryEdge: '#2F1FB0',
    primaryText: '#FFFFFF',
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#D6D6E2',
    neutralEdge: '#BEBECD',
    neutralText: '#161622',
    mutedText: '#3F3F5C',
    cardMutedText: '#3F3F5C',
    headingText: '#161622',
    cardHeadingText: '#161622',
    progressTrack: '#CFC7FF',
    chipBg: '#FFFFFF',
    chipBorder: '#D6D6E2',
    chipText: '#161622'
  }
};

export function getGradeUiTokens(grade: GradeTheme | string | null | undefined): GradeUiTokens {
  const normalized = normalizeGrade(grade);
  return GRADE_UI_TOKENS[normalized];
}
