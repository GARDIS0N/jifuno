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
  '1': {
    shellCard: 'md:rounded-[24px] md:bg-[#FFF8E7] md:border-4 md:border-[#FFE08A] md:shadow-2xl',
    heading: 'text-[#2A1600]',
    pageText: 'text-[#2A1600]',
    mutedText: 'text-[#5C3812]',
    card: 'rounded-[24px] bg-white border-2 border-[#E6CFA0] text-[#2A1600] hover:border-[#E85D26] shadow-sm',
    selectedCard: 'rounded-[24px] bg-[#FFE08A] border-2 border-[#E85D26] text-[#2A1600] ring-4 ring-[#E85D26]/25 shadow-md',
    primaryButton: 'rounded-[16px] bg-[#C94816] hover:bg-[#B84214] text-white border-2 border-b-[6px] border-[#8F310E]',
    disabledButton: 'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1] disabled:shadow-none',
    optionButton: {
      base: 'rounded-[16px]',
      default: 'bg-white border-[#E6CFA0] text-[#2A1600] hover:border-[#C94816] shadow-sm',
      selected: 'bg-[#E4F7FE] border-[#12B5A5] text-[#0B1F4B] ring-4 ring-[#12B5A5]/20 font-bold shadow-md',
      correct: 'bg-[#E6FAEE] border-[#2FBF71] text-[#094D28] font-black',
      wrong: 'bg-[#FFF3E0] border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#5C3812] hover:text-[#2A1600]',
    footerBorder: 'border-[#2A1600]/20',
    footerText: 'text-[#2A1600]',
    footerLinkHover: 'hover:text-[#C94816]'
  },
  '2': {
    shellCard: 'md:rounded-[24px] md:bg-[#F4FBF9] md:border-4 md:border-[#CBEFE6] md:shadow-2xl',
    heading: 'text-[#0B2B28]',
    pageText: 'text-[#0B2B28]',
    mutedText: 'text-[#26534E]',
    card: 'rounded-[24px] bg-white border-2 border-[#A7DDD2] text-[#0B2B28] hover:border-[#0F766E] shadow-sm',
    selectedCard: 'rounded-[24px] bg-[#CBEFE6] border-2 border-[#0F766E] text-[#0B2B28] ring-4 ring-[#0F766E]/20 shadow-md',
    primaryButton: 'rounded-[16px] bg-[#0F766E] hover:bg-[#0D655E] text-white border-2 border-b-[6px] border-[#0A4E49]',
    disabledButton: 'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1] disabled:shadow-none',
    optionButton: {
      base: 'rounded-[16px]',
      default: 'bg-white border-[#A7DDD2] text-[#0B2B28] hover:border-[#0F766E] shadow-sm',
      selected: 'bg-[#E4F7FE] border-[#12B5A5] text-[#0B1F4B] ring-4 ring-[#12B5A5]/20 font-bold shadow-md',
      correct: 'bg-[#E6FAEE] border-[#2FBF71] text-[#094D28] font-black',
      wrong: 'bg-[#FFF3E0] border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#26534E] hover:text-[#0B2B28]',
    footerBorder: 'border-[#0B2B28]/20',
    footerText: 'text-[#0B2B28]',
    footerLinkHover: 'hover:text-[#0F766E]'
  },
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
  },
  '7': {
    shellCard: 'md:rounded-[20px] md:bg-[#172554] md:border-2 md:border-[#1E3A8A] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#DBEAFE]',
    card: 'rounded-[18px] bg-white border-2 border-[#3B82F6] text-[#0F172A] hover:border-[#38BDF8]',
    selectedCard: 'rounded-[18px] bg-[#1E3A8A] border-2 border-[#38BDF8] text-white',
    primaryButton: 'rounded-[14px] bg-[#38BDF8] hover:bg-[#60CCF9] text-[#0B1633] border-2 border-b-[5px] border-[#0284C7] font-bold',
    disabledButton: 'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1]',
    optionButton: {
      base: 'rounded-[14px]',
      default: 'bg-white border-2 border-[#93C5FD] text-[#0F172A] hover:border-[#38BDF8]',
      selected: 'bg-[#E4F7FE] border-2 border-[#0284C7] text-[#0B1F4B] font-bold',
      correct: 'bg-[#E6FAEE] border-2 border-[#2FBF71] text-[#094D28] font-bold',
      wrong: 'bg-[#FFF3E0] border-2 border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#DBEAFE] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#DBEAFE]',
    footerLinkHover: 'hover:text-[#38BDF8]'
  },
  '8': {
    shellCard: 'md:rounded-[20px] md:bg-[#0D3B3E] md:border-2 md:border-[#155459] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#D6F3F0]',
    card: 'rounded-[18px] bg-white border-2 border-[#2A7C82] text-[#0B2628] hover:border-[#F5B700]',
    selectedCard: 'rounded-[18px] bg-[#155459] border-2 border-[#F5B700] text-white',
    primaryButton: 'rounded-[14px] bg-[#F5B700] hover:bg-[#FFC726] text-[#0B2628] border-2 border-b-[5px] border-[#B88700] font-bold',
    disabledButton: 'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1]',
    optionButton: {
      base: 'rounded-[14px]',
      default: 'bg-white border-2 border-[#6CB2B8] text-[#0B2628] hover:border-[#F5B700]',
      selected: 'bg-[#E4F7FE] border-2 border-[#12B5A5] text-[#0B1F4B] font-bold',
      correct: 'bg-[#E6FAEE] border-2 border-[#2FBF71] text-[#094D28] font-bold',
      wrong: 'bg-[#FFF3E0] border-2 border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#D6F3F0] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#D6F3F0]',
    footerLinkHover: 'hover:text-[#F5B700]'
  },
  '9': {
    shellCard: 'md:rounded-[20px] md:bg-[#141B41] md:border-2 md:border-[#232E66] md:shadow-2xl',
    heading: 'text-white',
    pageText: 'text-white',
    mutedText: 'text-[#E0E7FF]',
    card: 'rounded-[18px] bg-white border-2 border-[#4F5D99] text-[#111827] hover:border-[#2DD4BF]',
    selectedCard: 'rounded-[18px] bg-[#232E66] border-2 border-[#2DD4BF] text-white',
    primaryButton: 'rounded-[14px] bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#071B26] border-2 border-b-[5px] border-[#0D9488] font-bold',
    disabledButton: 'disabled:bg-[#E5E7EB] disabled:text-[#475569] disabled:border-[#CBD5E1]',
    optionButton: {
      base: 'rounded-[14px]',
      default: 'bg-white border-2 border-[#818CF8] text-[#111827] hover:border-[#2DD4BF]',
      selected: 'bg-[#E4F7FE] border-2 border-[#0D9488] text-[#0B1F4B] font-bold',
      correct: 'bg-[#E6FAEE] border-2 border-[#2FBF71] text-[#094D28] font-bold',
      wrong: 'bg-[#FFF3E0] border-2 border-[#FF9F43] text-[#6B3200] font-bold',
      tick: 'text-[#094D28] font-black'
    },
    secondaryTextButton: 'text-[#E0E7FF] hover:text-white',
    footerBorder: 'border-white/20',
    footerText: 'text-[#E0E7FF]',
    footerLinkHover: 'hover:text-[#2DD4BF]'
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
  '1': {
    grade: '1',
    name: 'Grade 1 · Sunbeam Meadow',
    themeName: 'Sunbeam Meadow',
    buddyId: 'duma',
    buddyName: 'Kasuku',
    pageBg: '#FFF8E7',
    surfaceBg: '#FFE08A',
    primary: '#C94816',
    primaryEdge: '#8F310E',
    primaryText: '#FFFFFF',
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
    neutralText: '#2A1600',
    mutedText: '#5C3812',
    cardMutedText: '#5C3812',
    headingText: '#2A1600',
    cardHeadingText: '#2A1600',
    progressTrack: '#E6CFA0',
    chipBg: '#FFFFFF',
    chipBorder: '#E6CFA0',
    chipText: '#2A1600'
  },
  '2': {
    grade: '2',
    name: 'Grade 2 · Acacia Breeze',
    themeName: 'Acacia Breeze',
    buddyId: 'duma',
    buddyName: 'Kasuku',
    pageBg: '#F4FBF9',
    surfaceBg: '#CBEFE6',
    primary: '#0F766E',
    primaryEdge: '#0A4E49',
    primaryText: '#FFFFFF',
    accent1: '#FF7A1A',
    accent2: '#7A5CFF',
    cardRadius: 24,
    buttonRadius: 16,
    pressEdgePx: 4,
    minTouchTarget: 64,
    fontDisplay: "'Fredoka', sans-serif",
    fontBody: "'Andika', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#A7DDD2',
    neutralEdge: '#72BDB0',
    neutralText: '#0B2B28',
    mutedText: '#26534E',
    cardMutedText: '#26534E',
    headingText: '#0B2B28',
    cardHeadingText: '#0B2B28',
    progressTrack: '#A7DDD2',
    chipBg: '#FFFFFF',
    chipBorder: '#A7DDD2',
    chipText: '#0B2B28'
  },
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
  },
  '7': {
    grade: '7',
    name: 'Grade 7 · Highland Slate',
    themeName: 'Highland Slate',
    buddyId: 'tai',
    buddyName: 'Tai',
    pageBg: '#172554',
    surfaceBg: '#1E3A8A',
    primary: '#38BDF8',
    primaryEdge: '#0284C7',
    primaryText: '#0B1633',
    accent1: '#F5B700',
    accent2: '#2DD4BF',
    cardRadius: 18,
    buttonRadius: 14,
    pressEdgePx: 4,
    minTouchTarget: 48,
    fontDisplay: "'Poppins', sans-serif",
    fontBody: "'Nunito Sans', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#3B82F6',
    neutralEdge: '#1E40AF',
    neutralText: '#0F172A',
    mutedText: '#DBEAFE',
    cardMutedText: '#334155',
    headingText: '#FFFFFF',
    cardHeadingText: '#0F172A',
    progressTrack: '#1E3A8A',
    chipBg: '#1E3A8A',
    chipBorder: '#60A5FA',
    chipText: '#FFFFFF'
  },
  '8': {
    grade: '8',
    name: 'Grade 8 · Kilimanjaro Dusk',
    themeName: 'Kilimanjaro Dusk',
    buddyId: 'tai',
    buddyName: 'Tai',
    pageBg: '#0D3B3E',
    surfaceBg: '#155459',
    primary: '#F5B700',
    primaryEdge: '#B88700',
    primaryText: '#0B2628',
    accent1: '#2DD4BF',
    accent2: '#FF8A3D',
    cardRadius: 18,
    buttonRadius: 14,
    pressEdgePx: 4,
    minTouchTarget: 48,
    fontDisplay: "'Poppins', sans-serif",
    fontBody: "'Nunito Sans', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#2A7C82',
    neutralEdge: '#134E4A',
    neutralText: '#0B2628',
    mutedText: '#D6F3F0',
    cardMutedText: '#2A4E52',
    headingText: '#FFFFFF',
    cardHeadingText: '#0B2628',
    progressTrack: '#155459',
    chipBg: '#155459',
    chipBorder: '#5EEAD4',
    chipText: '#FFFFFF'
  },
  '9': {
    grade: '9',
    name: 'Grade 9 · Savannah Horizon',
    themeName: 'Savannah Horizon',
    buddyId: 'tai',
    buddyName: 'Tai',
    pageBg: '#141B41',
    surfaceBg: '#232E66',
    primary: '#2DD4BF',
    primaryEdge: '#0D9488',
    primaryText: '#071B26',
    accent1: '#F5B700',
    accent2: '#818CF8',
    cardRadius: 18,
    buttonRadius: 14,
    pressEdgePx: 4,
    minTouchTarget: 48,
    fontDisplay: "'Poppins', sans-serif",
    fontBody: "'Nunito Sans', sans-serif",
    ...SHARED_SEMANTIC_UI_TOKENS,
    neutralBg: '#FFFFFF',
    neutralBorder: '#4F5D99',
    neutralEdge: '#232E66',
    neutralText: '#111827',
    mutedText: '#E0E7FF',
    cardMutedText: '#374151',
    headingText: '#FFFFFF',
    cardHeadingText: '#111827',
    progressTrack: '#232E66',
    chipBg: '#232E66',
    chipBorder: '#818CF8',
    chipText: '#FFFFFF'
  }
};

export function getGradeUiTokens(grade: GradeTheme | string | null | undefined): GradeUiTokens {
  const normalized = normalizeGrade(grade);
  return GRADE_UI_TOKENS[normalized];
}
