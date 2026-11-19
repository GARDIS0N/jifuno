import { GradeTheme, normalizeGrade } from '../../../utils/themeManager.js';

export type BuddyCharacter = 'duma' | 'sungura' | 'twiga' | 'tai';
export type BuddyEmotion = 'happy' | 'cheering' | 'thinking' | 'oops' | 'sleepy' | 'celebrating';
export type BuddyAccessory = 'none' | 'scarf' | 'cap' | 'sunglasses';
export type BuddySize = 'sm' | 'md' | 'lg' | number;

export interface BuddySvgProps {
  emotion: BuddyEmotion;
  accessory: BuddyAccessory;
}

export interface BuddyMeta {
  id: BuddyCharacter;
  grade: GradeTheme;
  name: string;
  species: string;
  themeName: string;
  personality: string;
  signatureItem: string;
}

export const BUDDY_CHARACTERS: BuddyCharacter[] = ['duma', 'sungura', 'twiga', 'tai'];

export const BUDDY_EMOTIONS: BuddyEmotion[] = [
  'happy',
  'cheering',
  'thinking',
  'oops',
  'sleepy',
  'celebrating'
];

export const BUDDY_ACCESSORIES: BuddyAccessory[] = ['none', 'scarf', 'cap', 'sunglasses'];

export const BUDDY_META: Record<BuddyCharacter, BuddyMeta> = {
  duma: {
    id: 'duma',
    grade: '3',
    name: 'Duma',
    species: 'Cheetah cub',
    themeName: 'Savannah Sunrise',
    personality: 'Playful',
    signatureItem: 'Yellow scarf'
  },
  sungura: {
    id: 'sungura',
    grade: '4',
    name: 'Sungura',
    species: 'Kenyan hare',
    themeName: 'Twilight Market',
    personality: 'Warm & curious',
    signatureItem: 'Green market basket'
  },
  twiga: {
    id: 'twiga',
    grade: '5',
    name: 'Twiga',
    species: 'Giraffe',
    themeName: 'Rift Valley Explorers',
    personality: 'Curious explorer',
    signatureItem: 'Round glasses & explorer satchel'
  },
  tai: {
    id: 'tai',
    grade: '6',
    name: 'Tai',
    species: 'Eagle',
    themeName: 'Coast to Sky',
    personality: 'Calm & confident',
    signatureItem: 'Navy cap & backpack'
  }
};

export function getBuddyForGrade(grade: GradeTheme | string | null | undefined): BuddyCharacter {
  const g = normalizeGrade(grade);
  if (g === '4') return 'sungura';
  if (g === '5') return 'twiga';
  if (g === '6') return 'tai';
  return 'duma';
}

export function resolveBuddySizePx(size: BuddySize = 'md'): number {
  if (typeof size === 'number' && Number.isFinite(size)) return size;
  if (size === 'sm') return 64;
  if (size === 'lg') return 168;
  return 112;
}
