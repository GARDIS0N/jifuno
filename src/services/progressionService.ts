/**
 * Phase 3: Configurable Grade Progression Engine (N -> N+1) &
 * Junior School Completion / Transition Report Generator
 *
 * Guarantees:
 * - Zero data loss: preserves XP, Shilingi coins, streak, completed missions, and archives completed grade
 * - Supports normal rollover (N -> N+1), repeat grade, skip grade, and mid-year joiners
 * - Explicit non-official government disclaimer on completion/transition reports
 * - Never invents Ministry of Education / KICD Senior School pathway rules from memory
 */

import { StudentProfile } from '../types/cbe.js';
import { getActiveGrades, getGradeById } from '../config/gradesConfig.js';

export type ProgressionAction = 'PROMOTE' | 'REPEAT' | 'SKIP' | 'MID_YEAR_JOIN';

export interface LearnerGradeHistoryRecord {
  learnerId: string;
  gradeId: string;
  academicYear: number;
  status: 'ACTIVE' | 'COMPLETED' | 'REPEATED' | 'SKIPPED' | 'TRANSFERRED';
  startedAt: string;
  completedAt?: string;
  confirmedBy?: string;
  summarySnapshot: {
    xpAtArchive: number;
    coinsAtArchive: number;
    streakDaysAtArchive: number;
    completedMissionCount: number;
  };
}

export interface ProgressionRolloverResult {
  updatedStudent: StudentProfile;
  archivedRecord: LearnerGradeHistoryRecord;
  newActiveRecord: LearnerGradeHistoryRecord;
  stageCompleted: boolean;
  completedStageKey?: string;
}

export interface LearningAreaSummaryInput {
  learningAreaName: string;
  masteryPercent: number;
  completedLessons: number;
  competencyBand?: string;
}

export interface ProjectSummaryInput {
  title: string;
  learningAreaName: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'REVIEWED' | 'COMPLETED';
}

export interface JuniorSchoolCompletionReport {
  reportVersion: string;
  generatedAt: string;
  learnerName: string;
  terminalGradeId: string;
  stageName: 'Junior School';
  isOfficialGovernmentRecord: false;
  disclaimer: string;
  totals: {
    xp: number;
    completedLessons: number;
    streakDays: number;
    projectsCompleted: number;
  };
  learningAreas: LearningAreaSummaryInput[];
  strengths: string[];
  areasToImprove: string[];
  projects: ProjectSummaryInput[];
  pathwayGuidanceStatus: 'UNVERIFIED_AWAITING_OFFICIAL_KICD_MOE_GUIDANCE';
  pathwayGuidanceNote: string;
}

/**
 * Resolves the next configured grade after `currentGradeId` by displayOrder
 * without hardcoding a maximum grade.
 */
export function getNextConfiguredGradeId(currentGradeId: string): string | null {
  const ordered = getActiveGrades();
  const idx = ordered.findIndex(g => g.id === currentGradeId);
  if (idx === -1 || idx + 1 >= ordered.length) return null;
  return ordered[idx + 1].id;
}

/**
 * Executes a non-destructive grade rollover (promote, repeat, skip, or mid-year join).
 * Never deletes XP, coins, streaks, or completedMissionIds.
 */
export function executeGradeRollover(params: {
  student: StudentProfile;
  action: ProgressionAction;
  targetGradeId?: string;
  academicYear: number;
  confirmedBy: string;
  now?: Date;
}): ProgressionRolloverResult {
  const nowIso = (params.now || new Date()).toISOString();
  const currentGradeCfg = getGradeById(params.student.gradeId);

  let nextGradeId = params.student.gradeId;
  let archivedStatus: LearnerGradeHistoryRecord['status'] = 'COMPLETED';

  if (params.action === 'PROMOTE') {
    const computedNext = params.targetGradeId || getNextConfiguredGradeId(params.student.gradeId);
    if (!computedNext) {
      throw new Error(`No next grade configured after '${params.student.gradeId}'.`);
    }
    nextGradeId = computedNext;
    archivedStatus = 'COMPLETED';
  } else if (params.action === 'REPEAT') {
    nextGradeId = params.student.gradeId;
    archivedStatus = 'REPEATED';
  } else if (params.action === 'SKIP') {
    if (!params.targetGradeId) {
      throw new Error('targetGradeId is required for SKIP progression.');
    }
    nextGradeId = params.targetGradeId;
    archivedStatus = 'SKIPPED';
  } else if (params.action === 'MID_YEAR_JOIN') {
    nextGradeId = params.targetGradeId || params.student.gradeId;
    archivedStatus = 'TRANSFERRED';
  }

  const snapshot = {
    xpAtArchive: params.student.xp || 0,
    coinsAtArchive: params.student.coins || 0,
    streakDaysAtArchive: params.student.streakDays || 0,
    completedMissionCount: (params.student.completedMissionIds || []).length
  };

  const archivedRecord: LearnerGradeHistoryRecord = {
    learnerId: params.student.id,
    gradeId: params.student.gradeId,
    academicYear: params.academicYear,
    status: archivedStatus,
    startedAt: nowIso,
    completedAt: nowIso,
    confirmedBy: params.confirmedBy,
    summarySnapshot: snapshot
  };

  const newActiveRecord: LearnerGradeHistoryRecord = {
    learnerId: params.student.id,
    gradeId: nextGradeId,
    academicYear: params.action === 'MID_YEAR_JOIN' ? params.academicYear : params.academicYear + 1,
    status: 'ACTIVE',
    startedAt: nowIso,
    confirmedBy: params.confirmedBy,
    summarySnapshot: snapshot
  };

  // Preserve ALL learner progress fields untouched while updating gradeId
  const updatedStudent: StudentProfile = {
    ...params.student,
    gradeId: nextGradeId
  };

  const stageCompleted =
    params.action === 'PROMOTE' && Boolean(currentGradeCfg?.isTerminalOfStage);

  return {
    updatedStudent,
    archivedRecord,
    newActiveRecord,
    stageCompleted,
    completedStageKey: stageCompleted ? currentGradeCfg?.stageKey : undefined
  };
}

/**
 * Generates a Junior School Completion & Transition Report at the end of Grade 9.
 * Explicitly disclaims non-official status and refuses to invent Senior School pathway rules.
 */
export function generateJuniorSchoolCompletionReport(params: {
  student: StudentProfile;
  learningAreas: LearningAreaSummaryInput[];
  projects?: ProjectSummaryInput[];
  now?: Date;
}): JuniorSchoolCompletionReport {
  const sorted = [...params.learningAreas].sort((a, b) => b.masteryPercent - a.masteryPercent);
  const strengths = sorted.filter(l => l.masteryPercent >= 70).slice(0, 3).map(l => l.learningAreaName);
  const areasToImprove = [...sorted]
    .reverse()
    .filter(l => l.masteryPercent < 70)
    .slice(0, 3)
    .map(l => l.learningAreaName);

  const projects = params.projects || [];
  const projectsCompleted = projects.filter(p => p.status === 'COMPLETED' || p.status === 'REVIEWED').length;

  return {
    reportVersion: '1.0',
    generatedAt: (params.now || new Date()).toISOString(),
    learnerName: params.student.fullName || 'Learner',
    terminalGradeId: params.student.gradeId || 'grade-9',
    stageName: 'Junior School',
    isOfficialGovernmentRecord: false,
    disclaimer:
      'Disclaimer: This Jifuno Junior School summary is an informal learning progress report for parents and learners. It is NOT an official KNEC, KICD, or Ministry of Education government record.',
    totals: {
      xp: params.student.xp || 0,
      completedLessons: (params.student.completedMissionIds || []).length,
      streakDays: params.student.streakDays || 0,
      projectsCompleted
    },
    learningAreas: sorted,
    strengths,
    areasToImprove,
    projects,
    pathwayGuidanceStatus: 'UNVERIFIED_AWAITING_OFFICIAL_KICD_MOE_GUIDANCE',
    pathwayGuidanceNote:
      'UNVERIFIED: Senior School pathway placement guidance requires official KICD / Ministry of Education transition guidelines to be uploaded and verified before displaying formal pathway recommendations.'
  };
}

export function exportCompletionReportAsMarkdown(report: JuniorSchoolCompletionReport): string {
  const lines = [
    `# Jifuno Junior School Completion Summary`,
    ``,
    `> ${report.disclaimer}`,
    ``,
    `- **Learner**: ${report.learnerName}`,
    `- **Terminal Grade**: ${report.terminalGradeId}`,
    `- **Generated**: ${report.generatedAt}`,
    `- **Total XP**: ${report.totals.xp} · **Completed Lessons**: ${report.totals.completedLessons} · **Projects Completed**: ${report.totals.projectsCompleted}`,
    ``,
    `## Learning Area Performance`,
    ...report.learningAreas.map(
      la => `- **${la.learningAreaName}**: ${la.masteryPercent}% (${la.completedLessons} lessons)`
    ),
    ``,
    `## Strengths`,
    ...(report.strengths.length > 0 ? report.strengths.map(s => `- ${s}`) : ['- Building foundational mastery']),
    ``,
    `## Areas to Improve`,
    ...(report.areasToImprove.length > 0
      ? report.areasToImprove.map(a => `- ${a}`)
      : ['- Consistent progress across tracked learning areas']),
    ``,
    `## Senior School Transition Note`,
    `${report.pathwayGuidanceNote}`
  ];
  return lines.join('\n');
}
