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
      'md:rounded-[24px] md:bg-[#FFF4D6] md:border-4 md:border-[#FFD23F] md:shadow-2xl',
    heading: 'text-[#2B1A00]',
    pageText: 'text-[#2B1A00]',
    mutedText: 'text-[#5C3D14]',
    card: 'rounded-[24px] bg-white border-2 border-[#E6CFA0] text-[#2B1A00] hover:border-[#FF7A1A] shadow-sm',
    selectedCard:
      'rounded-[24px] bg-[#FFD23F] border-2 border-[#FF7A1A] text-[#2B1A00] ring-4 ring-[#FF7A1A]/25 shadow-md',
    primaryButton:
      'rounded-[16px] bg-[#FF7A1A] hover:bg-[#FF8C2E] text-[#2B1A00] border-2 border-b-[6px] border-[#CC5500]',
    disabledButton:
      'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1] disabled:shadow-none',
    optionButton: {
      base: 'rounded-[16px]',
      default: 'bg-white border-[#E6CFA0] text-[#2B1A00] hover:border-[#FF7A1A] shadow-sm',
      selected: 'bg-[#E6FAF8] border-[#12B5A5] text-[#084A44] ring-4 ring-[#12B5A5]/20 font-bold shadow-md',
      correct: 'bg-[#E6FAEE] border-[#2FBF71] text-[#094D28] font-black',
      wrong: 'bg-[#FFF3E0] border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#5C3D14] hover:text-[#2B1A00]',
    footerBorder: 'border-[#2B1A00]/20',
    footerText: 'text-[#2B1A00]',
    footerLinkHover: 'hover:text-[#CC5500]'
  },
  '4': {
    shellCard:
      'md:rounded-[22px] md:bg-[#3A28AE] md:border-2 md:border-[#4F3CD0] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#E9E5FF]',
    card: 'rounded-[22px] bg-white border-2 border-[#4F3CD0] text-[#1B1245] hover:border-[#FFC400] shadow-sm',
    selectedCard:
      'rounded-[22px] bg-[#4F3CD0] border-2 border-[#FFC400] text-white ring-4 ring-[#FFC400]/25 shadow-md',
    primaryButton:
      'rounded-[16px] bg-[#FFC400] hover:bg-[#FFD033] text-[#1B1245] border-2 border-b-[6px] border-[#C29300]',
    disabledButton:
      'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1] disabled:shadow-none',
    optionButton: {
      base: 'rounded-[16px]',
      default: 'bg-white border-[#4F3CD0] text-[#1B1245] hover:border-[#FFC400] shadow-sm',
      selected: 'bg-[#E6FAF8] border-[#14B8A6] text-[#084A44] ring-4 ring-[#14B8A6]/20 font-bold shadow-md',
      correct: 'bg-[#E6FAEE] border-[#2FBF71] text-[#094D28] font-black',
      wrong: 'bg-[#FFF3E0] border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black text-lg'
    },
    secondaryTextButton: 'text-[#E9E5FF] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#E9E5FF]',
    footerLinkHover: 'hover:text-[#FFC400]'
  },
  '5': {
    shellCard:
      'md:rounded-[20px] md:bg-[#0F5C4D] md:border-2 md:border-[#17806B] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#D5F5EC]',
    card: 'rounded-[20px] bg-white border-2 border-[#17806B] text-[#102A24] hover:border-[#FFC84A]',
    selectedCard:
      'rounded-[20px] bg-[#17806B] border-2 border-[#FFC84A] text-white ring-4 ring-[#FFC84A]/25',
    primaryButton:
      'rounded-[16px] bg-[#FF6B5A] hover:bg-[#FF8070] text-[#2B0A06] border-2 border-b-[6px] border-[#D14334]',
    disabledButton:
      'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1]',
    optionButton: {
      base: 'rounded-[16px] border-2',
      default: 'bg-white border-[#17806B] text-[#102A24] hover:border-[#FFC84A]',
      selected: 'bg-[#E6FAF8] border-[#17806B] text-[#084A44] ring-4 ring-[#7ED6C4]/30 font-black',
      correct: 'bg-[#E6FAEE] border-[#2FBF71] text-[#094D28] font-black',
      wrong: 'bg-[#FFF3E0] border-[#FF9F43] text-[#6B3200] font-black',
      tick: 'text-[#094D28] font-black text-lg'
    },
    secondaryTextButton: 'text-[#D5F5EC] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#D5F5EC]',
    footerLinkHover: 'hover:text-[#FFC84A]'
  },
  '6': {
    shellCard:
      'md:rounded-[20px] md:bg-[#0B1F4B] md:border-2 md:border-[#153172] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#DCE8FF]',
    card: 'rounded-[20px] bg-white border-2 border-[#284A96] text-[#0B1F4B] hover:border-[#2EC4F1]',
    selectedCard:
      'rounded-[20px] bg-[#153172] border-2 border-[#B8F23A] text-white',
    primaryButton:
      'rounded-[16px] bg-[#B8F23A] hover:bg-[#C6F65E] text-[#0B1F4B] border-2 border-b-[6px] border-[#85B81A] font-bold',
    disabledButton:
      'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1]',
    optionButton: {
      base: 'rounded-[16px]',
      default: 'bg-white border-2 border-[#284A96] text-[#0B1F4B] hover:border-[#2EC4F1]',
      selected: 'bg-[#E4F7FE] border-2 border-[#2EC4F1] text-[#0B1F4B] font-bold',
      correct: 'bg-[#E6FAEE] border-2 border-[#2FBF71] text-[#094D28] font-bold',
      wrong: 'bg-[#FFF3E0] border-2 border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#DCE8FF] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#DCE8FF]',
    footerLinkHover: 'hover:text-[#B8F23A]'
  }
};

export function getGradeStyles(grade: GradeTheme | string | null | undefined): GradeStyleSet {
  const normalized = normalizeGrade(grade);
  return GRADE_STYLES[normalized];
}

/**
 * Jifuno CBC Tactile UI Colour, Spacing & Touch Tokens (Prompts 3 & 4).
 *
 * Themes:
 * - Grade 3: Savannah Sunrise (#FFF4D6 / #FFD23F / #FF7A1A, Duma)
 * - Grade 4: Twilight Market (#3A28AE / #4F3CD0 / #FFC400, Sungura)
 * - Grade 5: Rift Valley Explorers (#0F5C4D / #17806B / #FF6B5A, Twiga)
 * - Grade 6: Coast to Sky (#0B1F4B / #153172 / #B8F23A, Tai)
 *
 * Wrong answers ALWAYS use soft warm orange (#FF9F43) — never harsh red.
 * All text/background pairs verified >= 4.5:1 WCAG AA contrast.
 */
export interface GradeUiTokens {
  grade: GradeTheme;
  name: string;
  themeName: string;
  buddyId: 'duma' | 'sungura' | 'twiga' | 'tai';
  buddyName: string;
  pageBg: string;
  surfaceBg: string;
  primary: string;
  primaryEdge: string;
  primaryText: string;
  accent1: string;
  accent2: string;
  cardRadius: number;
  buttonRadius: number;
  pressEdgePx: number;
  minTouchTarget: number;
  fontDisplay: string;
  fontBody: string;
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
  selectedBg: '#E4F7FE',
  selectedBorder: '#12B5A5',
  selectedEdge: '#0D8A7E',
  selectedText: '#0B1F4B',
  correctBg: '#E6FAEE',
  correctBorder: '#2FBF71',
  correctEdge: '#1E9454',
  correctText: '#094D28',
  wrongBg: '#FFF3E0',
  wrongBorder: '#FF9F43',
  wrongEdge: '#CC7420',
  wrongText: '#6B3200',
  dangerBg: '#FF9F43',
  dangerEdge: '#CC7420',
  dangerText: '#4A2200',
  successBg: '#2FBF71',
  successEdge: '#1E9454',
  successText: '#0A2E1A',
  disabledBg: '#E5E7EB',
  disabledBorder: '#CBD5E1',
  disabledText: '#475569',
  progressFill: '#2FBF71',
  progressHighlight: '#8CE8B2'
} as const;

export const GRADE_UI_TOKENS: Record<GradeTheme, GradeUiTokens> = {
  '3': {
    grade: '3',
    name: 'Grade 3 · Savannah Sunrise',
    themeName: 'Savannah Sunrise',
    buddyId: 'duma',
    buddyName: 'Duma',
    pageBg: '#FFF4D6',
    surfaceBg: '#FFD23F',
    primary: '#FF7A1A',
    primaryEdge: '#CC5500',
    primaryText: '#2B1A00',
    accent1: '#12B5A5',
    accent2: '#7A5CFF',
    cardRadius: 24,
    buttonRadius: 16,
    pressEdgePx: 4,
    minTouchTarget: 64,
    fontDisplay: "'Fredoka', sans-serif",
    fontBody: "'Andika', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#E6CFA0',
    neutralEdge: '#CBB07A',
    neutralText: '#2B1A00',
    mutedText: '#5C3D14',
    cardMutedText: '#5C3D14',
    headingText: '#2B1A00',
    cardHeadingText: '#2B1A00',
    progressTrack: '#E6CFA0',
    chipBg: '#FFFFFF',
    chipBorder: '#E6CFA0',
    chipText: '#2B1A00'
  },
  '4': {
    grade: '4',
    name: 'Grade 4 · Twilight Market',
    themeName: 'Twilight Market',
    buddyId: 'sungura',
    buddyName: 'Sungura',
    pageBg: '#3A28AE',
    surfaceBg: '#4F3CD0',
    primary: '#FFC400',
    primaryEdge: '#C29300',
    primaryText: '#1B1245',
    accent1: '#FF5A7A',
    accent2: '#14B8A6',
    cardRadius: 22,
    buttonRadius: 16,
    pressEdgePx: 4,
    minTouchTarget: 56,
    fontDisplay: "'Baloo 2', sans-serif",
    fontBody: "'Nunito', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#C7C2EC',
    neutralEdge: '#9E96D8',
    neutralText: '#1B1245',
    mutedText: '#E9E5FF',
    cardMutedText: '#463A7A',
    headingText: '#FFFFFF',
    cardHeadingText: '#1B1245',
    progressTrack: '#2A1B82',
    chipBg: '#4F3CD0',
    chipBorder: '#7B69F0',
    chipText: '#FFFFFF'
  },
  '5': {
    grade: '5',
    name: 'Grade 5 · Rift Valley Explorers',
    themeName: 'Rift Valley Explorers',
    buddyId: 'twiga',
    buddyName: 'Twiga',
    pageBg: '#0F5C4D',
    surfaceBg: '#17806B',
    primary: '#FF6B5A',
    primaryEdge: '#D14334',
    primaryText: '#2B0A06',
    accent1: '#FFC84A',
    accent2: '#7ED6C4',
    cardRadius: 20,
    buttonRadius: 16,
    pressEdgePx: 4,
    minTouchTarget: 48,
    fontDisplay: "'Baloo 2', sans-serif",
    fontBody: "'Nunito', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#1E917A',
    neutralEdge: '#0D5E4E',
    neutralText: '#102A24',
    mutedText: '#D5F5EC',
    cardMutedText: '#355950',
    headingText: '#FFFFFF',
    cardHeadingText: '#102A24',
    progressTrack: '#093D33',
    chipBg: '#17806B',
    chipBorder: '#7ED6C4',
    chipText: '#FFFFFF'
  },
  '6': {
    grade: '6',
    name: 'Grade 6 · Coast to Sky',
    themeName: 'Coast to Sky',
    buddyId: 'tai',
    buddyName: 'Tai',
    pageBg: '#0B1F4B',
    surfaceBg: '#153172',
    primary: '#B8F23A',
    primaryEdge: '#85B81A',
    primaryText: '#0B1F4B',
    accent1: '#2EC4F1',
    accent2: '#FF8A3D',
    cardRadius: 20,
    buttonRadius: 16,
    pressEdgePx: 4,
    minTouchTarget: 48,
    fontDisplay: "'Poppins', sans-serif",
    fontBody: "'Nunito Sans', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#284A96',
    neutralEdge: '#153172',
    neutralText: '#0B1F4B',
    mutedText: '#DCE8FF',
    cardMutedText: '#3A4D7A',
    headingText: '#FFFFFF',
    cardHeadingText: '#0B1F4B',
    progressTrack: '#153172',
    chipBg: '#153172',
    chipBorder: '#2EC4F1',
    chipText: '#FFFFFF'
  }
};

export function getGradeUiTokens(grade: GradeTheme | string | null | undefined): GradeUiTokens {
  const normalized = normalizeGrade(grade);
  return GRADE_UI_TOKENS[normalized];
}
