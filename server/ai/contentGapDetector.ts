/**
 * Content Gap Detector for Jifuno AI Question Generation Engine
 * 
 * Inspects existing curriculum question coverage across Grades 3-6,
 * identifies under-represented sub-strands and learning objectives,
 * and outputs bounded generation targets with documented rationale.
 */

import fs from 'fs';
import path from 'path';
import { ALL_CURRICULUM_GRADES } from '../../src/data/curriculum/index.js';

export interface TargetTopic {
  gradeId: string;
  subjectId: string;
  subjectTitle: string;
  strandId: string;
  strandTitle: string;
  subStrandId: string;
  subStrandTitle: string;
  subStrandDescription: string;
  cbeCompetencies: string[];
  currentApprovedCount: number;
  targetCount: number;
  questionsToGenerate: number;
  selectionRationale: string;
}

export interface GapDetectionOptions {
  targetPerSubStrand?: number; // Default: 5
  maxBatchQuestions?: number;   // Conservative cap: default 20
  specificGradeId?: string;     // Optional filter: 'grade-3' | 'grade-4' | 'grade-5' | 'grade-6'
}

export interface GapDetectionResult {
  targetTopics: TargetTopic[];
  totalGapsIdentified: number;
  totalSubStrandsAudited: number;
  totalApprovedQuestionsInBank: number;
  allocatedQuestionsCount: number;
}

export class ContentGapDetector {
  private dbPath: string;

  constructor(customDbPath?: string) {
    this.dbPath = customDbPath || path.resolve(process.cwd(), 'data', 'cbe_database.json');
  }

  /**
   * Scans the existing question database and counts approved questions by subStrandId.
   */
  private getQuestionCountsBySubStrand(): { counts: Map<string, number>; total: number } {
    const counts = new Map<string, number>();
    let total = 0;

    try {
      if (fs.existsSync(this.dbPath)) {
        const raw = fs.readFileSync(this.dbPath, 'utf8');
        const db = JSON.parse(raw);
        const questions: any[] = db.questions || [];

        for (const q of questions) {
          if (q.contentStatus !== 'ARCHIVED' && q.contentStatus !== 'REJECTED') {
            total++;
            const sId = q.subStrandId || q.substrandId || 'unknown';
            counts.set(sId, (counts.get(sId) || 0) + 1);
          }
        }
      }
    } catch (err) {
      console.warn('[ContentGapDetector] Failed reading database file; defaulting to zero counts:', err);
    }

    return { counts, total };
  }

  /**
   * Detects topics with the lowest question counts and prioritizes them for batch generation.
   */
  public detectGaps(options: GapDetectionOptions = {}): GapDetectionResult {
    const targetPerSubStrand = options.targetPerSubStrand ?? 5;
    const maxBatchQuestions = Math.min(20, options.maxBatchQuestions ?? 20); // Strict safety cap: max 20
    const filterGrade = options.specificGradeId;

    const { counts: questionCounts, total: totalApprovedQuestionsInBank } = this.getQuestionCountsBySubStrand();

    const candidates: TargetTopic[] = [];
    let totalSubStrandsAudited = 0;

    for (const grade of ALL_CURRICULUM_GRADES) {
      if (filterGrade && grade.id !== filterGrade) continue;

      for (const subject of grade.subjects) {
        for (const strand of subject.strands) {
          for (const subStrand of strand.subStrands) {
            totalSubStrandsAudited++;
            const currentCount = questionCounts.get(subStrand.id) || 0;

            if (currentCount < targetPerSubStrand) {
              const gap = targetPerSubStrand - currentCount;
              candidates.push({
                gradeId: grade.id,
                subjectId: subject.id,
                subjectTitle: subject.title.en,
                strandId: strand.id,
                strandTitle: strand.title.en,
                subStrandId: subStrand.id,
                subStrandTitle: subStrand.title.en,
                subStrandDescription: subStrand.description.en,
                cbeCompetencies: subStrand.cbeCompetencies || [],
                currentApprovedCount: currentCount,
                targetCount: targetPerSubStrand,
                questionsToGenerate: gap,
                selectionRationale: `${typeof grade.name === 'string' ? grade.name : grade.name.en} ${subject.title.en} sub-strand "${subStrand.title.en}" has only ${currentCount} approved questions (target: ${targetPerSubStrand}, gap: ${gap})`
              });
            }
          }
        }
      }
    }

    // Sort candidates: lowest current coverage first, then largest gap
    candidates.sort((a, b) => {
      if (a.currentApprovedCount !== b.currentApprovedCount) {
        return a.currentApprovedCount - b.currentApprovedCount;
      }
      return b.questionsToGenerate - a.questionsToGenerate;
    });

    const totalGapsIdentified = candidates.length;

    // Allocate questions up to maxBatchQuestions (capped at 20)
    let remainingQuota = maxBatchQuestions;
    const targetTopics: TargetTopic[] = [];

    for (const cand of candidates) {
      if (remainingQuota <= 0) break;
      const allocated = Math.min(cand.questionsToGenerate, remainingQuota, 5); // At most 5 per single topic for variety
      if (allocated > 0) {
        targetTopics.push({
          ...cand,
          questionsToGenerate: allocated
        });
        remainingQuota -= allocated;
      }
    }

    const allocatedQuestionsCount = targetTopics.reduce((sum, t) => sum + t.questionsToGenerate, 0);

    return {
      targetTopics,
      totalGapsIdentified,
      totalSubStrandsAudited,
      totalApprovedQuestionsInBank,
      allocatedQuestionsCount
    };
  }
}

export const contentGapDetector = new ContentGapDetector();

export type GapAnalysisResult = GapDetectionResult;

export function detectContentGaps(options: {
  targetThreshold?: number;
  maxTotalQuestions?: number;
  maxPerTopic?: number;
  gradeFilter?: number;
  subjectFilter?: string;
} = {}): GapAnalysisResult {
  const gradeId = options.gradeFilter ? `grade-${options.gradeFilter}` : undefined;
  return contentGapDetector.detectGaps({
    targetPerSubStrand: options.targetThreshold,
    maxBatchQuestions: options.maxTotalQuestions,
    specificGradeId: gradeId
  });
}
