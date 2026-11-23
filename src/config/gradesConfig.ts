/**
 * Configurable Education Stages & Grades Registry (Grades 1-9 & Future Grades)
 *
 * Single source of truth for stage grouping, grade metadata, and feature flags.
 * Supports adding Grade 10+ or a new curriculum framework purely via data
 * records (registerGrades / registerStages) — zero hardcoded upper grade cap.
 */

export type EducationStageKey = 'lower_primary' | 'upper_primary' | 'junior_school' | string;

export interface EducationStageConfig {
  id: string;
  key: EducationStageKey;
  name: string;
  nameSw: string;
  displayOrder: number;
  active: boolean;
}

export interface GradeFeatureFlags {
  weeklyChallenges: boolean;
  classLeague: boolean;
  sbaProjects: boolean;
  focusMode: boolean;
  stageTransitionReport: boolean;
}

export interface GradeConfig {
  id: string;
  frameworkId: string;
  stageId: string;
  stageKey: EducationStageKey;
  gradeNumber: number;
  label: string;
  labelSw: string;
  displayOrder: number;
  active: boolean;
  minAgeHint?: number;
  maxAgeHint?: number;
  themeKey: string;
  mascotKey: 'kasuku' | 'duma' | 'sungura' | 'twiga' | 'tai';
  isTerminalOfStage: boolean;
  questionsPerLesson: number;
  featureFlags: GradeFeatureFlags;
}

export const DEFAULT_EDUCATION_STAGES: EducationStageConfig[] = [
  {
    id: 'stage-lower-primary',
    key: 'lower_primary',
    name: 'Lower Primary',
    nameSw: 'Msingi wa Chini',
    displayOrder: 1,
    active: true
  },
  {
    id: 'stage-upper-primary',
    key: 'upper_primary',
    name: 'Upper Primary',
    nameSw: 'Msingi wa Juu',
    displayOrder: 2,
    active: true
  },
  {
    id: 'stage-junior-school',
    key: 'junior_school',
    name: 'Junior School',
    nameSw: 'Shule ya Sekondari ya Msingi',
    displayOrder: 3,
    active: true
  }
];

export const DEFAULT_GRADES: GradeConfig[] = [
  {
    id: 'grade-1',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-lower-primary',
    stageKey: 'lower_primary',
    gradeNumber: 1,
    label: 'Grade 1',
    labelSw: 'Gredi ya 1',
    displayOrder: 1,
    active: true,
    minAgeHint: 6,
    maxAgeHint: 7,
    themeKey: '1',
    mascotKey: 'kasuku',
    isTerminalOfStage: false,
    questionsPerLesson: 5,
    featureFlags: {
      weeklyChallenges: false,
      classLeague: false,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-2',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-lower-primary',
    stageKey: 'lower_primary',
    gradeNumber: 2,
    label: 'Grade 2',
    labelSw: 'Gredi ya 2',
    displayOrder: 2,
    active: true,
    minAgeHint: 7,
    maxAgeHint: 8,
    themeKey: '2',
    mascotKey: 'kasuku',
    isTerminalOfStage: false,
    questionsPerLesson: 5,
    featureFlags: {
      weeklyChallenges: false,
      classLeague: false,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-3',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-lower-primary',
    stageKey: 'lower_primary',
    gradeNumber: 3,
    label: 'Grade 3',
    labelSw: 'Gredi ya 3',
    displayOrder: 3,
    active: true,
    minAgeHint: 8,
    maxAgeHint: 9,
    themeKey: '3',
    mascotKey: 'duma',
    isTerminalOfStage: true,
    questionsPerLesson: 5,
    featureFlags: {
      weeklyChallenges: false,
      classLeague: false,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-4',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-upper-primary',
    stageKey: 'upper_primary',
    gradeNumber: 4,
    label: 'Grade 4',
    labelSw: 'Gredi ya 4',
    displayOrder: 4,
    active: true,
    minAgeHint: 9,
    maxAgeHint: 10,
    themeKey: '4',
    mascotKey: 'sungura',
    isTerminalOfStage: false,
    questionsPerLesson: 6,
    featureFlags: {
      weeklyChallenges: false,
      classLeague: false,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-5',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-upper-primary',
    stageKey: 'upper_primary',
    gradeNumber: 5,
    label: 'Grade 5',
    labelSw: 'Gredi ya 5',
    displayOrder: 5,
    active: true,
    minAgeHint: 10,
    maxAgeHint: 11,
    themeKey: '5',
    mascotKey: 'twiga',
    isTerminalOfStage: false,
    questionsPerLesson: 8,
    featureFlags: {
      weeklyChallenges: true,
      classLeague: true,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-6',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-upper-primary',
    stageKey: 'upper_primary',
    gradeNumber: 6,
    label: 'Grade 6',
    labelSw: 'Gredi ya 6',
    displayOrder: 6,
    active: true,
    minAgeHint: 11,
    maxAgeHint: 12,
    themeKey: '6',
    mascotKey: 'tai',
    isTerminalOfStage: true,
    questionsPerLesson: 10,
    featureFlags: {
      weeklyChallenges: true,
      classLeague: true,
      sbaProjects: false,
      focusMode: false,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-7',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-junior-school',
    stageKey: 'junior_school',
    gradeNumber: 7,
    label: 'Grade 7',
    labelSw: 'Gredi ya 7',
    displayOrder: 7,
    active: true,
    minAgeHint: 12,
    maxAgeHint: 13,
    themeKey: '7',
    mascotKey: 'tai',
    isTerminalOfStage: false,
    questionsPerLesson: 10,
    featureFlags: {
      weeklyChallenges: true,
      classLeague: true,
      sbaProjects: true,
      focusMode: true,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-8',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-junior-school',
    stageKey: 'junior_school',
    gradeNumber: 8,
    label: 'Grade 8',
    labelSw: 'Gredi ya 8',
    displayOrder: 8,
    active: true,
    minAgeHint: 13,
    maxAgeHint: 14,
    themeKey: '8',
    mascotKey: 'tai',
    isTerminalOfStage: false,
    questionsPerLesson: 10,
    featureFlags: {
      weeklyChallenges: true,
      classLeague: true,
      sbaProjects: true,
      focusMode: true,
      stageTransitionReport: false
    }
  },
  {
    id: 'grade-9',
    frameworkId: 'fw-kicd-cbc',
    stageId: 'stage-junior-school',
    stageKey: 'junior_school',
    gradeNumber: 9,
    label: 'Grade 9',
    labelSw: 'Gredi ya 9',
    displayOrder: 9,
    active: true,
    minAgeHint: 14,
    maxAgeHint: 15,
    themeKey: '9',
    mascotKey: 'tai',
    isTerminalOfStage: true,
    questionsPerLesson: 12,
    featureFlags: {
      weeklyChallenges: true,
      classLeague: true,
      sbaProjects: true,
      focusMode: true,
      stageTransitionReport: true
    }
  }
];

let activeStages: EducationStageConfig[] = [...DEFAULT_EDUCATION_STAGES];
let activeGrades: GradeConfig[] = [...DEFAULT_GRADES];

/**
 * Allows hydrating stages and grades dynamically from Supabase without code changes
 * (including Grade 10+ or future frameworks).
 */
export function registerCurriculumConfig(params: {
  stages?: EducationStageConfig[];
  grades?: GradeConfig[];
}): void {
  if (params.stages && params.stages.length > 0) {
    activeStages = [...params.stages].sort((a, b) => a.displayOrder - b.displayOrder);
  }
  if (params.grades && params.grades.length > 0) {
    activeGrades = [...params.grades].sort((a, b) => a.displayOrder - b.displayOrder);
  }
}

export function resetCurriculumConfig(): void {
  activeStages = [...DEFAULT_EDUCATION_STAGES];
  activeGrades = [...DEFAULT_GRADES];
}

export function getActiveStages(): EducationStageConfig[] {
  return activeStages.filter(s => s.active).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getActiveGrades(): GradeConfig[] {
  return activeGrades.filter(g => g.active).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function parseGradeNumber(input: unknown): number | null {
  if (typeof input === 'number' && Number.isInteger(input) && input >= 1) {
    return input;
  }
  const str = String(input ?? '').trim().toLowerCase();
  const match = str.match(/^(?:grade[-\s]?|g)?([1-9]\d*)$/);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  return Number.isInteger(num) && num >= 1 ? num : null;
}

export function isValidGradeId(gradeId: unknown): boolean {
  if (typeof gradeId !== 'string') return false;
  const normalized = gradeId.trim().toLowerCase();
  if (activeGrades.some(g => g.active && g.id === normalized)) return true;
  // Also accept valid canonical format grade-<N> (N >= 1) for forward compatibility
  return /^grade-[1-9]\d*$/.test(normalized);
}

export function getGradeById(gradeIdOrNum: string | number | null | undefined): GradeConfig | undefined {
  if (gradeIdOrNum === null || gradeIdOrNum === undefined) return undefined;
  const num = parseGradeNumber(gradeIdOrNum);
  if (num === null) return undefined;
  return activeGrades.find(g => g.gradeNumber === num || g.id === `grade-${num}`);
}

export function getGradesGroupedByStage(): { stage: EducationStageConfig; grades: GradeConfig[] }[] {
  const stages = getActiveStages();
  const grades = getActiveGrades();
  return stages.map(stage => ({
    stage,
    grades: grades.filter(g => g.stageId === stage.id || g.stageKey === stage.key)
  }));
}

export function getQuestionsPerLessonForGrade(gradeIdOrNum: string | number | null | undefined): number {
  const cfg = getGradeById(gradeIdOrNum);
  if (cfg) return cfg.questionsPerLesson;
  const num = parseGradeNumber(gradeIdOrNum);
  if (num && num >= 7) return 10;
  return 6;
}

export function gradeHasFeature(
  gradeIdOrNum: string | number | null | undefined,
  flag: keyof GradeFeatureFlags
): boolean {
  const cfg = getGradeById(gradeIdOrNum);
  return Boolean(cfg?.featureFlags?.[flag]);
}
