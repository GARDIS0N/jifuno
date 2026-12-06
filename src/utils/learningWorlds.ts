import { CurriculumSubject, CurriculumQuest } from '../data/curriculum/index.js';
import { StudentProfile } from '../types/cbe.js';
import { BadgeIconKind } from '../components/ui/AchievementBadgePill.js';

export interface LearningWorldSummary {
  subjectId: string;
  worldName: string;
  subjectTitle: string;
  subtitle: string;
  iconName: string;
  accentColor: string;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  nextQuest: CurriculumQuest | null;
}

export interface LearnerLevelProgress {
  level: number;
  xp: number;
  xpIntoLevel: number;
  xpPerLevel: number;
  xpToNextLevel: number;
  percentToNext: number;
  rankTitle: string;
}

export interface LearnerAchievement {
  id: string;
  title: string;
  subtitle: string;
  unlocked: boolean;
  icon: BadgeIconKind;
}

function getLocalizedText(val: any, language: 'en' | 'sw'): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return language === 'sw' ? val.sw || val.en || '' : val.en || val.sw || '';
}

/**
 * Maps an existing CBC curriculum subject into a themed Interactive Learning World
 * without introducing any subjects outside the real curriculum.
 */
export function mapSubjectToLearningWorld(
  subject: CurriculumSubject,
  completedMissionIds: string[] = [],
  language: 'en' | 'sw' = 'en'
): LearningWorldSummary {
  const idLower = (subject.id || '').toLowerCase();
  const titleEnLower = (subject.title?.en || '').toLowerCase();
  const subjectTitle = getLocalizedText(subject.title, language);

  let worldName = subjectTitle;
  let subtitle = language === 'sw' ? 'Safari ya CBC' : 'CBC Adventure';

  if (idLower.includes('math') || titleEnLower.includes('math')) {
    worldName = language === 'sw' ? 'Ulimwengu wa Hisabati' : 'Mathematics World';
    subtitle = language === 'sw' ? 'Nambari na Mafumbo' : 'Numbers & Puzzles';
  } else if (idLower.includes('sci') || idLower.includes('env') || titleEnLower.includes('science') || titleEnLower.includes('environment')) {
    worldName = language === 'sw' ? 'Mchunguzi wa Sayansi' : 'Science Explorer';
    subtitle = language === 'sw' ? 'Mazingira na Ugunduzi' : 'Nature & Discovery';
  } else if (idLower.includes('eng') || titleEnLower.includes('english')) {
    worldName = language === 'sw' ? 'Safari ya Lugha' : 'Language Adventure';
    subtitle = language === 'sw' ? 'Hadithi na Kusoma' : 'Stories & Reading';
  } else if (idLower.includes('kisw') || titleEnLower.includes('kiswahili')) {
    worldName = language === 'sw' ? 'Safari ya Kiswahili' : 'Kiswahili Safari';
    subtitle = language === 'sw' ? 'Lugha na Utamaduni' : 'Stories & Culture';
  } else if (idLower.includes('art') || idLower.includes('creative') || titleEnLower.includes('creative')) {
    worldName = language === 'sw' ? 'Ulimwengu wa Sanaa' : 'Creative Learning World';
    subtitle = language === 'sw' ? 'Sanaa na Muziki' : 'Art & Expression';
  } else if (idLower.includes('agri') || titleEnLower.includes('agricult')) {
    worldName = language === 'sw' ? 'Ulimwengu wa Kilimo' : 'Green Harvest World';
    subtitle = language === 'sw' ? 'Mimea na Lishe' : 'Farms & Nutrition';
  } else if (idLower.includes('soc') || titleEnLower.includes('social')) {
    worldName = language === 'sw' ? 'Urithi wa Kenya' : 'Kenya Heritage World';
    subtitle = language === 'sw' ? 'Jamii na Ramani' : 'Maps & Community';
  } else if (idLower.includes('re') || titleEnLower.includes('religious')) {
    worldName = language === 'sw' ? 'Maadili na Hekima' : 'Values & Wisdom World';
    subtitle = language === 'sw' ? 'Wema na Tabia Njema' : 'Kindness & Character';
  }

  let totalLessons = 0;
  let completedLessons = 0;
  let nextQuest: CurriculumQuest | null = null;

  for (const strand of subject.strands || []) {
    for (const subStrand of strand.subStrands || []) {
      for (const quest of subStrand.quests || []) {
        totalLessons++;
        const done = completedMissionIds.includes(quest.id);
        if (done) {
          completedLessons++;
        } else if (!nextQuest) {
          nextQuest = quest;
        }
      }
    }
  }

  if (!nextQuest && subject.strands?.[0]?.subStrands?.[0]?.quests?.[0]) {
    nextQuest = subject.strands[0].subStrands[0].quests[0];
  }

  const progressPercent =
    totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

  return {
    subjectId: subject.id,
    worldName,
    subjectTitle,
    subtitle,
    iconName: subject.icon || 'Sparkles',
    accentColor: subject.color || '#12B5A5',
    completedLessons,
    totalLessons,
    progressPercent,
    nextQuest
  };
}

/**
 * Computes real XP level progression from the learner's XP (100 XP per level).
 */
export function computeLearnerLevel(
  xp: number = 0,
  language: 'en' | 'sw' = 'en'
): LearnerLevelProgress {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const xpPerLevel = 100;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const xpIntoLevel = safeXp % xpPerLevel;
  const xpToNextLevel = xpPerLevel - xpIntoLevel;
  const percentToNext = Math.round((xpIntoLevel / xpPerLevel) * 100);

  const ranksEn = [
    'Curious Seed',
    'Savannah Scout',
    'Trail Explorer',
    'Star Solver',
    'CBC Champion',
    'Grand Scholar'
  ];
  const ranksSw = [
    'Mwanzo Mwema',
    'Mtafiti Mdogo',
    'Msafiri Hodari',
    'Nyota wa Masomo',
    'Bingwa wa CBC',
    'Msomi Mkuu'
  ];

  const rankIndex = Math.min(ranksEn.length - 1, Math.floor((level - 1) / 2));
  const rankTitle = language === 'sw' ? ranksSw[rankIndex] : ranksEn[rankIndex];

  return {
    level,
    xp: safeXp,
    xpIntoLevel,
    xpPerLevel,
    xpToNextLevel,
    percentToNext,
    rankTitle
  };
}

/**
 * Computes honest achievement milestones strictly from real StudentProfile stats.
 */
export function computeLearnerAchievements(
  student: StudentProfile,
  language: 'en' | 'sw' = 'en'
): LearnerAchievement[] {
  const completedCount = (student.completedMissionIds || []).length;
  const streakDays = student.streakDays || 0;
  const xp = student.xp || 0;
  const shilingi = student.coins || 0;

  return [
    {
      id: 'first-quest',
      title: language === 'sw' ? 'Hatua ya Kwanza' : 'First Quest',
      subtitle:
        completedCount >= 1
          ? language === 'sw'
            ? 'Umekamilisha!'
            : 'Unlocked'
          : language === 'sw'
          ? 'Maliza somo 1'
          : 'Finish 1 lesson',
      unlocked: completedCount >= 1,
      icon: 'star'
    },
    {
      id: 'streak-3',
      title: language === 'sw' ? 'Moto wa Siku 3' : '3-Day Streak',
      subtitle:
        streakDays >= 3
          ? `${streakDays} ${language === 'sw' ? 'siku' : 'days'}`
          : `${streakDays}/3 ${language === 'sw' ? 'siku' : 'days'}`,
      unlocked: streakDays >= 3,
      icon: 'flame'
    },
    {
      id: 'xp-100',
      title: language === 'sw' ? 'Nyota 100 XP' : '100 XP Scholar',
      subtitle: `${Math.min(xp, 100)}/100 XP`,
      unlocked: xp >= 100,
      icon: 'award'
    },
    {
      id: 'world-explorer',
      title: language === 'sw' ? 'Msafiri wa Masomo' : 'World Explorer',
      subtitle:
        completedCount >= 5
          ? `${completedCount} ${language === 'sw' ? 'masomo' : 'quests'}`
          : `${completedCount}/5 ${language === 'sw' ? 'masomo' : 'quests'}`,
      unlocked: completedCount >= 5,
      icon: 'compass'
    },
    {
      id: 'shilingi-saver',
      title: language === 'sw' ? 'Akiba ya Shilingi' : 'Shilingi Saver',
      subtitle: `${Math.min(shilingi, 50)}/50 Shilingi`,
      unlocked: shilingi >= 50,
      icon: 'star'
    }
  ];
}
