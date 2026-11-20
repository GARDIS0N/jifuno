import { GradeTheme, normalizeGrade } from '../utils/themeManager.js';
import { getNairobiDateKey } from './rewardsEngine.js';
import { BuddyCharacter } from '../components/mascot/Buddy.js';

export type DailyQuestKind =
  | 'ANSWER_10'
  | 'FINISH_KISWAHILI'
  | 'PERFECT_LESSON'
  | 'NO_HINTS_LESSON'
  | 'TWO_LESSONS';

export interface DailyQuestItem {
  id: string;
  kind: DailyQuestKind;
  titleEn: string;
  titleSw: string;
  target: number;
  progress: number;
  shilingiReward: number;
  completed: boolean;
}

export type DailyChestReward =
  | { kind: 'shilingi'; amount: number; labelEn: string; labelSw: string }
  | { kind: 'stickerId'; stickerId: string; labelEn: string; labelSw: string }
  | { kind: 'accessoryId'; accessoryId: 'scarf' | 'cap' | 'sunglasses'; labelEn: string; labelSw: string };

export interface DailyQuestsState {
  studentId: string;
  nairobiDateKey: string;
  quests: DailyQuestItem[];
  chestOpened: boolean;
  chestReward: DailyChestReward | null;
}

export interface WeeklyChallengeItem {
  id: string;
  titleEn: string;
  titleSw: string;
  target: number;
  progress: number;
  shilingiReward: number;
  weekKey: string;
}

export interface ClassLeagueEntry {
  rank: number;
  nickname: string;
  avatarCharacter: BuddyCharacter;
  weeklyXp: number;
  isCurrentLearner: boolean;
}

export interface ClassLeagueState {
  classCode: string;
  weekLabel: string;
  entries: ClassLeagueEntry[];
}

interface QuestTemplate {
  id: string;
  kind: DailyQuestKind;
  titleEn: string;
  titleSw: string;
  target: number;
  shilingiReward: number;
}

const DAILY_QUEST_TEMPLATES: QuestTemplate[] = [
  {
    id: 'dq-answer-10',
    kind: 'ANSWER_10',
    titleEn: 'Answer 10 questions',
    titleSw: 'Jibu maswali 10',
    target: 10,
    shilingiReward: 8
  },
  {
    id: 'dq-kiswahili-1',
    kind: 'FINISH_KISWAHILI',
    titleEn: 'Finish 1 Kiswahili lesson',
    titleSw: 'Maliza somo 1 la Kiswahili',
    target: 1,
    shilingiReward: 10
  },
  {
    id: 'dq-perfect-1',
    kind: 'PERFECT_LESSON',
    titleEn: 'Get a perfect lesson',
    titleSw: 'Pata ushindi wa 100%',
    target: 1,
    shilingiReward: 12
  },
  {
    id: 'dq-no-hints-1',
    kind: 'NO_HINTS_LESSON',
    titleEn: 'Finish a lesson with no hints',
    titleSw: 'Maliza somo bila kutumia dokezo',
    target: 1,
    shilingiReward: 10
  },
  {
    id: 'dq-two-lessons',
    kind: 'TWO_LESSONS',
    titleEn: 'Complete 2 lessons today',
    titleSw: 'Kamilisha masomo 2 leo',
    target: 2,
    shilingiReward: 15
  }
];

const CHEST_REWARDS: DailyChestReward[] = [
  {
    kind: 'shilingi',
    amount: 15,
    labelEn: '+15 Bonus Shilingi',
    labelSw: 'Shilingi +15 za Zawadi'
  },
  {
    kind: 'stickerId',
    stickerId: 'sticker-flamingos',
    labelEn: 'Lake Nakuru Flamingos Sticker',
    labelSw: 'Stika ya Flamingo wa Nakuru'
  },
  {
    kind: 'accessoryId',
    accessoryId: 'sunglasses',
    labelEn: 'Cool Sunglasses for your Buddy',
    labelSw: 'Miwani ya Jua ya Rafiki'
  }
];

const CLASSMATE_NICKNAMES = [
  'Amani', 'Baraka', 'Chebet', 'Daktari', 'Eshe',
  'Furaha', 'Gathoni', 'Hassan', 'Imani', 'Juma',
  'Kendi', 'Lulu', 'Mosi', 'Nia', 'Ochieng',
  'Pendo', 'Rehema', 'Sifa', 'Tatu', 'Zawadi'
];

const STORAGE_PREFIX = 'jifuno_daily_quests_';
const memoryFallback = new Map<string, DailyQuestsState>();

function readStorage(key: string): DailyQuestsState | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as DailyQuestsState;
    }
  } catch {
    // fallback to memory store
  }
  return memoryFallback.get(key) || null;
}

function writeStorage(key: string, value: DailyQuestsState): void {
  memoryFallback.set(key, value);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // non-blocking
  }
}

function dateSeed(dateKey: string, gradeNum: GradeTheme): number {
  const combined = `${dateKey}-${gradeNum}`;
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash * 31 + combined.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function buildDailyQuests(nairobiDateKey: string, gradeNum: GradeTheme): DailyQuestItem[] {
  const start = dateSeed(nairobiDateKey, gradeNum) % DAILY_QUEST_TEMPLATES.length;
  const picked: DailyQuestItem[] = [];
  for (let offset = 0; offset < 3; offset++) {
    const tpl = DAILY_QUEST_TEMPLATES[(start + offset) % DAILY_QUEST_TEMPLATES.length];
    picked.push({
      id: `${nairobiDateKey}-${tpl.id}`,
      kind: tpl.kind,
      titleEn: tpl.titleEn,
      titleSw: tpl.titleSw,
      target: tpl.target,
      progress: 0,
      shilingiReward: tpl.shilingiReward,
      completed: false
    });
  }
  return picked;
}

/**
 * Loads (or resets at midnight Africa/Nairobi) the 3 daily quests for a learner.
 */
export function getDailyQuestsState(
  studentId: string,
  gradeNum: GradeTheme | string | null | undefined,
  nairobiDateKey: string = getNairobiDateKey()
): DailyQuestsState {
  const g = normalizeGrade(gradeNum);
  const key = `${STORAGE_PREFIX}${studentId}`;
  const existing = readStorage(key);
  if (existing && existing.nairobiDateKey === nairobiDateKey && existing.quests.length === 3) {
    return existing;
  }
  const fresh: DailyQuestsState = {
    studentId,
    nairobiDateKey,
    quests: buildDailyQuests(nairobiDateKey, g),
    chestOpened: false,
    chestReward: null
  };
  writeStorage(key, fresh);
  return fresh;
}

export function recordQuestProgress(
  studentId: string,
  event: {
    questionsAnswered?: number;
    subjectId?: string;
    isPerfect?: boolean;
    hintsUsed?: number;
    lessonsCompleted?: number;
  },
  gradeNum: GradeTheme | string | null | undefined,
  nairobiDateKey: string = getNairobiDateKey()
): { state: DailyQuestsState; newlyEarnedShilingi: number } {
  const state = getDailyQuestsState(studentId, gradeNum, nairobiDateKey);
  let newlyEarnedShilingi = 0;
  const isKiswSubject = Boolean(event.subjectId?.toLowerCase().includes('kisw'));

  const updatedQuests = state.quests.map(q => {
    let delta = 0;
    if (q.kind === 'ANSWER_10' && (event.questionsAnswered || 0) > 0) {
      delta = event.questionsAnswered || 0;
    } else if (q.kind === 'FINISH_KISWAHILI' && isKiswSubject && (event.lessonsCompleted || 0) > 0) {
      delta = event.lessonsCompleted || 0;
    } else if (q.kind === 'PERFECT_LESSON' && event.isPerfect) {
      delta = 1;
    } else if (q.kind === 'NO_HINTS_LESSON' && (event.lessonsCompleted || 0) > 0 && (event.hintsUsed ?? 0) === 0) {
      delta = 1;
    } else if (q.kind === 'TWO_LESSONS' && (event.lessonsCompleted || 0) > 0) {
      delta = event.lessonsCompleted || 0;
    }

    if (delta === 0) return q;

    const wasCompleted = q.completed;
    const nextProgress = Math.min(q.target, q.progress + delta);
    const nowCompleted = nextProgress >= q.target;
    if (!wasCompleted && nowCompleted) {
      newlyEarnedShilingi += q.shilingiReward;
    }
    return {
      ...q,
      progress: nextProgress,
      completed: nowCompleted
    };
  });

  const nextState: DailyQuestsState = {
    ...state,
    quests: updatedQuests
  };
  writeStorage(`${STORAGE_PREFIX}${studentId}`, nextState);
  return { state: nextState, newlyEarnedShilingi };
}

export function openDailyChest(
  studentId: string,
  gradeNum: GradeTheme | string | null | undefined,
  nairobiDateKey: string = getNairobiDateKey()
): { opened: boolean; state: DailyQuestsState; reward: DailyChestReward | null } {
  const g = normalizeGrade(gradeNum);
  const state = getDailyQuestsState(studentId, g, nairobiDateKey);
  const allCompleted = state.quests.every(q => q.completed);
  if (!allCompleted || state.chestOpened) {
    return { opened: false, state, reward: null };
  }

  const reward = CHEST_REWARDS[dateSeed(nairobiDateKey, g) % CHEST_REWARDS.length];
  const nextState: DailyQuestsState = {
    ...state,
    chestOpened: true,
    chestReward: reward
  };
  writeStorage(`${STORAGE_PREFIX}${studentId}`, nextState);
  return { opened: true, state: nextState, reward };
}

/**
 * Multi-day weekly challenges strictly for Grades 5 & 6.
 */
export function getWeeklyChallenges(
  gradeNum: GradeTheme | string | null | undefined,
  nairobiDateKey: string = getNairobiDateKey()
): WeeklyChallengeItem[] {
  const g = normalizeGrade(gradeNum);
  if (g !== '5' && g !== '6') {
    return [];
  }
  const weekKey = nairobiDateKey.slice(0, 7);
  return [
    {
      id: `wk-${g}-lessons`,
      titleEn: 'Complete 5 lessons across this week',
      titleSw: 'Kamilisha masomo 5 wiki hii',
      target: 5,
      progress: 1,
      shilingiReward: 25,
      weekKey
    },
    {
      id: `wk-${g}-xp`,
      titleEn: 'Earn 150 XP across 2 learning areas',
      titleSw: 'Pata XP 150 katika masomo 2',
      target: 150,
      progress: 45,
      shilingiReward: 30,
      weekKey
    }
  ];
}

/**
 * Opt-in weekly Class League strictly for Grades 5 & 6 when a parent enables it AND
 * the learner belongs to a classCode. Capped at 20 children; shows nicknames & avatars only.
 */
export function getClassLeagueState(input: {
  gradeNum: GradeTheme | string | null | undefined;
  classCode?: string | null;
  parentLeagueOptIn?: boolean;
  weeklyXp: number;
  studentNickname: string;
}): ClassLeagueState | null {
  const g = normalizeGrade(input.gradeNum);
  const code = input.classCode?.trim();
  if ((g !== '5' && g !== '6') || !code || !input.parentLeagueOptIn) {
    return null;
  }

  const avatarChar: BuddyCharacter = g === '5' ? 'twiga' : 'tai';
  const cleanNickname = input.studentNickname.trim() || 'Explorer';
  const rawPeers: Array<{ nickname: string; avatarCharacter: BuddyCharacter; weeklyXp: number; isCurrentLearner: boolean }> =
    CLASSMATE_NICKNAMES.slice(0, 19).map((nick, idx) => ({
      nickname: nick,
      avatarCharacter: idx % 2 === 0 ? 'twiga' : 'tai',
      weeklyXp: 40 + ((idx * 17 + dateSeed(code, g)) % 140),
      isCurrentLearner: false
    }));

  rawPeers.push({
    nickname: cleanNickname,
    avatarCharacter: avatarChar,
    weeklyXp: Math.max(0, input.weeklyXp),
    isCurrentLearner: true
  });

  rawPeers.sort((a, b) => b.weeklyXp - a.weeklyXp);
  const capped = rawPeers.slice(0, 20).map((entry, idx) => ({
    ...entry,
    rank: idx + 1
  }));

  return {
    classCode: code,
    weekLabel: g === '5' ? 'Grade 5 Weekly Class League' : 'Grade 6 Weekly Class League',
    entries: capped
  };
}
