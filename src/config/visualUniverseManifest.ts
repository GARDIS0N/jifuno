import { GradeTheme, normalizeGrade } from '../utils/themeManager.js';
import { VisualAssetStatus } from './gradeWorlds.js';

export interface VisualAssetEntry {
  id: string;
  path: string;
  alt: string;
  status: VisualAssetStatus;
  grade: 'global' | GradeTheme;
  category: 'kasuku' | 'world' | 'location' | 'subject' | 'reward' | 'video';
}

export type RewardAssetKey =
  | 'bronze_star'
  | 'silver_star'
  | 'gold_star'
  | 'achievement_medal'
  | 'small_trophy'
  | 'treasure_chest'
  | 'mastery_badge'
  | 'completion_crown';

export type SubjectAssetKey =
  | 'mathematics'
  | 'english'
  | 'kiswahili'
  | 'environmental'
  | 'creative_arts'
  | 'science'
  | 'religious_education'
  | 'general';

/**
 * Central Visual Universe Asset Manifest.
 * Contains ONLY APPROVED production assets downloaded from the official
 * Jifuno Visual Universe Google Drive library and hosted locally in
 * `public/assets/visual-universe/`.
 *
 * Grades 2–9 assets are currently `UNDER_REVIEW` in the Master Asset Manifest
 * (270 assets awaiting QC approval) and therefore intentionally fall back to
 * Global Approved Kasuku + Grade World CSS/SVG themes until approved.
 */
export const APPROVED_VISUAL_ASSETS = {
  global: {
    kasukuMaster: {
      id: 'GLOBAL_K00',
      path: '/assets/visual-universe/kasuku/kasuku_master.webp',
      alt: 'Kasuku — Jifuno learning companion parrot',
      status: 'APPROVED' as const,
      grade: 'global' as const,
      category: 'kasuku' as const
    }
  },
  grade1: {
    worldMaster: {
      id: 'G1_WLD_01',
      path: '/assets/visual-universe/worlds/grade-1/world_jungle.webp',
      alt: 'Grade 1 Little Explorers — Magical Tropical Jungle',
      status: 'APPROVED' as const,
      grade: '1' as const,
      category: 'world' as const
    },
    kasukuWelcome: {
      id: 'G1_POS_01',
      path: '/assets/visual-universe/kasuku/g1_kasuku_welcome.webp',
      alt: 'Grade 1 Kasuku waving welcome with explorer backpack',
      status: 'APPROVED' as const,
      grade: '1' as const,
      category: 'kasuku' as const
    },
    locations: [
      {
        id: 'G1_LOC_01',
        path: '/assets/visual-universe/worlds/grade-1/loc_welcome_clearing.webp',
        alt: 'Welcome Clearing in Little Explorers Jungle',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'location' as const
      },
      {
        id: 'G1_LOC_02',
        path: '/assets/visual-universe/worlds/grade-1/loc_knowledge_tree.webp',
        alt: 'Knowledge Tree in Little Explorers Jungle',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'location' as const
      },
      {
        id: 'G1_LOC_03',
        path: '/assets/visual-universe/worlds/grade-1/loc_wonder_falls.webp',
        alt: 'Wonder Falls in Little Explorers Jungle',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'location' as const
      },
      {
        id: 'G1_LOC_04',
        path: '/assets/visual-universe/worlds/grade-1/loc_treasure_grove.webp',
        alt: 'Treasure Grove in Little Explorers Jungle',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'location' as const
      }
    ],
    subjects: {
      mathematics: {
        id: 'G1_SUB_01',
        path: '/assets/visual-universe/subjects/grade-1/mathematics.webp',
        alt: 'Mathematics subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      english: {
        id: 'G1_SUB_02',
        path: '/assets/visual-universe/subjects/grade-1/english.webp',
        alt: 'English subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      kiswahili: {
        id: 'G1_SUB_03',
        path: '/assets/visual-universe/subjects/grade-1/kiswahili.webp',
        alt: 'Kiswahili subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      environmental: {
        id: 'G1_SUB_04',
        path: '/assets/visual-universe/subjects/grade-1/environmental.webp',
        alt: 'Environmental Studies subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      creative_arts: {
        id: 'G1_SUB_05',
        path: '/assets/visual-universe/subjects/grade-1/creative_arts.webp',
        alt: 'Creative Arts subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      science: {
        id: 'G1_SUB_06',
        path: '/assets/visual-universe/subjects/grade-1/science.webp',
        alt: 'Science & Discovery subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      religious_education: {
        id: 'G1_SUB_07',
        path: '/assets/visual-universe/subjects/grade-1/religious_education.webp',
        alt: 'Religious Education subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      },
      general: {
        id: 'G1_SUB_08',
        path: '/assets/visual-universe/subjects/grade-1/general.webp',
        alt: 'General Learning subject emblem',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'subject' as const
      }
    } as Record<SubjectAssetKey, VisualAssetEntry>,
    rewards: {
      bronze_star: {
        id: 'G1_RWD_01',
        path: '/assets/visual-universe/rewards/grade-1/bronze_star.webp',
        alt: 'Bronze Star reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      silver_star: {
        id: 'G1_RWD_02',
        path: '/assets/visual-universe/rewards/grade-1/silver_star.webp',
        alt: 'Silver Star reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      gold_star: {
        id: 'G1_RWD_03',
        path: '/assets/visual-universe/rewards/grade-1/gold_star.webp',
        alt: 'Gold Star reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      achievement_medal: {
        id: 'G1_RWD_04',
        path: '/assets/visual-universe/rewards/grade-1/achievement_medal.webp',
        alt: 'Achievement Medal reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      small_trophy: {
        id: 'G1_RWD_05',
        path: '/assets/visual-universe/rewards/grade-1/small_trophy.webp',
        alt: 'Small Trophy reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      treasure_chest: {
        id: 'G1_RWD_06',
        path: '/assets/visual-universe/rewards/grade-1/treasure_chest.webp',
        alt: 'Treasure Chest reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      mastery_badge: {
        id: 'G1_RWD_07',
        path: '/assets/visual-universe/rewards/grade-1/mastery_badge.webp',
        alt: 'Mastery Badge reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      },
      completion_crown: {
        id: 'G1_RWD_08',
        path: '/assets/visual-universe/rewards/grade-1/completion_crown.webp',
        alt: 'Completion Crown reward',
        status: 'APPROVED' as const,
        grade: '1' as const,
        category: 'reward' as const
      }
    } as Record<RewardAssetKey, VisualAssetEntry>
  }
} as const;

export function normalizeSubjectAssetKey(subjectKeyOrTitle: string): SubjectAssetKey {
  const s = (subjectKeyOrTitle || '').toLowerCase();
  if (s.includes('math') || s.includes('hisabati')) return 'mathematics';
  if (s.includes('kisw')) return 'kiswahili';
  if (s.includes('eng') || s.includes('kiingereza')) return 'english';
  if (s.includes('env') || s.includes('mazingira') || s.includes('agri') || s.includes('social')) {
    return 'environmental';
  }
  if (s.includes('art') || s.includes('sport') || s.includes('sanaa') || s.includes('music')) {
    return 'creative_arts';
  }
  if (/\b(cre|ire|hre)\b/.test(s) || s.includes('relig') || s.includes('dini')) {
    return 'religious_education';
  }
  if (s.includes('sci') || s.includes('sayansi') || s.includes('tech') || s.includes('pre-tech')) {
    return 'science';
  }
  return 'general';
}

/**
 * Returns the approved world banner image for the given grade, or null when
 * that grade's dedicated artwork is still awaiting approval (use CSS/SVG world fallback).
 */
export function getApprovedWorldBanner(grade: GradeTheme | string | null | undefined): VisualAssetEntry | null {
  const g = normalizeGrade(grade);
  if (g === '1') return APPROVED_VISUAL_ASSETS.grade1.worldMaster;
  return null;
}

/**
 * Returns an approved location backdrop for the given grade & checkpoint index.
 */
export function getApprovedLocationBackdrop(
  grade: GradeTheme | string | null | undefined,
  index: number
): VisualAssetEntry | null {
  const g = normalizeGrade(grade);
  if (g === '1') {
    const locs = APPROVED_VISUAL_ASSETS.grade1.locations;
    return locs[Math.abs(index) % locs.length] || null;
  }
  return null;
}

/**
 * Returns the approved Kasuku portrait image for the given grade.
 * Grade 1 uses the approved Grade 1 Welcome Pose; all other grades use the
 * approved Global Master Kasuku portrait.
 */
export function getApprovedKasukuPortrait(
  grade: GradeTheme | string | null | undefined,
  variant: 'master' | 'welcome' = 'master'
): VisualAssetEntry {
  const g = normalizeGrade(grade);
  if (g === '1' && variant === 'welcome') {
    return APPROVED_VISUAL_ASSETS.grade1.kasukuWelcome;
  }
  return APPROVED_VISUAL_ASSETS.global.kasukuMaster;
}

/**
 * Returns an approved subject emblem image when available for the grade.
 */
export function getApprovedSubjectIcon(
  grade: GradeTheme | string | null | undefined,
  subjectKeyOrTitle: string
): VisualAssetEntry | null {
  const g = normalizeGrade(grade);
  if (g === '1') {
    const key = normalizeSubjectAssetKey(subjectKeyOrTitle);
    return APPROVED_VISUAL_ASSETS.grade1.subjects[key] || null;
  }
  return null;
}

/**
 * Returns an approved reward emblem image (currently Grade 1 approved set,
 * also safely reusable as Jifuno reward emblems where appropriate).
 */
export function getApprovedRewardAsset(
  rewardKey: RewardAssetKey,
  grade: GradeTheme | string | null | undefined = '1'
): VisualAssetEntry | null {
  const g = normalizeGrade(grade);
  if (g === '1') {
    return APPROVED_VISUAL_ASSETS.grade1.rewards[rewardKey] || null;
  }
  // Global reward fallback uses Grade 1 approved star/trophy emblems when requested explicitly
  return APPROVED_VISUAL_ASSETS.grade1.rewards[rewardKey] || null;
}
