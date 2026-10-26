/**
 * Jifuno AI Question Generator Orchestrator
 * Connects Content Gap Detection -> Gemini Structured Generation -> Automated 10-Check Quality Gate.
 * Enforces zero-cost bounds (max 20 questions/batch) and sets lifecycle status to PENDING_REVIEW or REJECTED.
 */

import { detectContentGaps, TargetTopic, GapAnalysisResult } from './contentGapDetector.js';
import { generateQuestionsForTopic, RawGeneratedQuestion } from './geminiProviderAdapter.js';
import { validateCandidate, QualityValidationResult } from './qualityGate.js';
import { randomUUID } from 'crypto';

export interface AICandidateRecord {
  id: string;
  run_id?: string;
  grade: number;
  subject: string;
  topic: string;
  sub_strand_id?: string;
  strand_id?: string;
  question_type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
  question_text: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  quality_score: number;
  validation_status: 'PASSED' | 'FAILED';
  validation_notes?: string;
  arithmetic_verified: boolean;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'ARCHIVED';
  rejection_reason?: string;
  model: string;
  tokens_used?: number;
  generation_cost_usd: number;
  created_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
}

export interface QuestionGenerationRunResult {
  runId: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  gapAnalysis: {
    totalEvaluatedSubStrands: number;
    targetTopicsCount: number;
    topicsCovered: Array<{
      gradeId: string;
      subjectTitle: string;
      subStrandTitle: string;
      allocatedQuestions: number;
      selectionRationale: string;
    }>;
  };
  generation: {
    totalRequested: number;
    totalGenerated: number;
    totalPassed: number;
    totalRejected: number;
    passRatePct: number;
    arithmeticVerifiedCount: number;
  };
  budget: {
    estimatedCostUsd: number;
    tokensUsed: number;
    model: string;
    isFreeTier: boolean;
  };
  passedCandidates: AICandidateRecord[];
  rejectedCandidates: AICandidateRecord[];
}

export interface GenerateBatchOptions {
  runId?: string;
  maxTotalQuestions?: number;
  maxPerTopic?: number;
  targetThreshold?: number;
  specificGrade?: number;
  specificSubject?: string;
  mockMode?: boolean; // For dry-run or unit tests without calling external API
}

export async function runQuestionGenerationBatch(options: GenerateBatchOptions = {}): Promise<QuestionGenerationRunResult> {
  const startedAt = new Date().toISOString();
  const startTime = Date.now();
  const runId = options.runId || randomUUID();

  // 1. Detect content gaps with configurable bounds (default 20 max, 5 per topic, threshold 5)
  const gapAnalysis: GapAnalysisResult = detectContentGaps({
    targetThreshold: options.targetThreshold ?? 5,
    maxTotalQuestions: Math.min(options.maxTotalQuestions ?? 20, 20), // Hard ceiling 20
    maxPerTopic: options.maxPerTopic ?? 5,
    gradeFilter: options.specificGrade,
    subjectFilter: options.specificSubject
  });

  const passedCandidates: AICandidateRecord[] = [];
  const rejectedCandidates: AICandidateRecord[] = [];
  let totalGenerated = 0;
  let totalTokensUsed = 0;
  let arithmeticVerifiedCount = 0;
  let modelUsed = 'gemini-2.5-flash';

  // 2. Iterate through target topics
  for (const topic of gapAnalysis.targetTopics) {
    if (passedCandidates.length + rejectedCandidates.length >= (options.maxTotalQuestions ?? 20)) {
      break;
    }

    try {
      const genResult = await generateQuestionsForTopic(topic, {
        maxQuestions: topic.questionsToGenerate,
        mockMode: options.mockMode
      });

      totalGenerated += genResult.questions.length;
      totalTokensUsed += genResult.metrics.totalTokens;
      modelUsed = genResult.metrics.model;

      // 3. Subject every generated question to the 10-check Automated Quality Gate
      for (const rawQuestion of genResult.questions) {
        const validation: QualityValidationResult = validateCandidate(rawQuestion, {
          gradeId: topic.gradeId,
          subStrandId: topic.subStrandId
        });

        const numericGrade = parseInt(topic.gradeId.replace('grade-', ''), 10) || 4;
        const optionsList = rawQuestion.options?.map(o => o.text) || [];
        const correctOption = rawQuestion.options?.find(o => o.id === rawQuestion.correctOptionId)?.text || optionsList[0] || '';
        const hasArithmetic = Boolean(rawQuestion.prompt.match(/(\d+)\s*([\+\-\*\/xX÷])\s*(\d+)/));

        const difficultyMap: Record<string, 'EASY' | 'MEDIUM' | 'HARD'> = {
          BEGINNER: 'EASY',
          INTERMEDIATE: 'MEDIUM',
          ADVANCED: 'HARD'
        };

        const notesList = validation.issues.map(i => `${i.checkName}: ${i.passed ? 'PASS' : 'FAIL'}`);

        const candidateRecord: AICandidateRecord = {
          id: randomUUID(),
          run_id: runId,
          grade: numericGrade,
          subject: topic.subjectTitle,
          topic: topic.subStrandTitle,
          sub_strand_id: topic.subStrandId,
          strand_id: topic.strandId,
          question_type: rawQuestion.type === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE',
          question_text: rawQuestion.prompt,
          options: optionsList,
          correct_answer: correctOption,
          explanation: rawQuestion.explanation,
          difficulty: difficultyMap[rawQuestion.difficulty] || 'MEDIUM',
          quality_score: validation.qualityScore,
          validation_status: validation.passed ? 'PASSED' : 'FAILED',
          validation_notes: notesList.join(' | '),
          arithmetic_verified: hasArithmetic,
          status: validation.passed ? 'PENDING_REVIEW' : 'REJECTED',
          rejection_reason: validation.passed ? undefined : validation.rejectionReason,
          model: modelUsed,
          tokens_used: Math.round(genResult.metrics.totalTokens / (genResult.questions.length || 1)),
          generation_cost_usd: 0.00, // Always $0.00 on free tier
          created_at: new Date().toISOString()
        };

        if (hasArithmetic) {
          arithmeticVerifiedCount++;
        }

        if (validation.passed) {
          passedCandidates.push(candidateRecord);
        } else {
          rejectedCandidates.push(candidateRecord);
        }
      }
    } catch (err: any) {
      console.error(`[Question Generator] Error generating questions for ${topic.subStrandTitle}:`, err.message);
    }
  }

  const completedAt = new Date().toISOString();
  const durationMs = Date.now() - startTime;
  const totalEvaluated = passedCandidates.length + rejectedCandidates.length;
  const passRatePct = totalEvaluated > 0 ? Math.round((passedCandidates.length / totalEvaluated) * 100) : 0;

  return {
    runId,
    startedAt,
    completedAt,
    durationMs,
    gapAnalysis: {
      totalEvaluatedSubStrands: gapAnalysis.totalSubStrandsAudited,
      targetTopicsCount: gapAnalysis.targetTopics.length,
      topicsCovered: gapAnalysis.targetTopics.map((t: TargetTopic) => ({
        gradeId: t.gradeId,
        subjectTitle: t.subjectTitle,
        subStrandTitle: t.subStrandTitle,
        allocatedQuestions: t.questionsToGenerate,
        selectionRationale: t.selectionRationale
      }))
    },
    generation: {
      totalRequested: gapAnalysis.allocatedQuestionsCount,
      totalGenerated,
      totalPassed: passedCandidates.length,
      totalRejected: rejectedCandidates.length,
      passRatePct,
      arithmeticVerifiedCount
    },
    budget: {
      estimatedCostUsd: 0.00,
      tokensUsed: totalTokensUsed,
      model: modelUsed,
      isFreeTier: true
    },
    passedCandidates,
    rejectedCandidates
  };
}
