import fs from 'fs';
import path from 'path';
import { validateQuestion } from '../../src/utils/questionValidator.js';
import { normalizeQuestion, evaluateAnswer } from '../../src/utils/answerValidation.js';

export interface ContentBatchQuestion {
  id: string;
  subStrandId: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'NUMBER_ENTRY' | 'FILL_BLANK' | 'SCENARIO';
  difficulty: 'easy' | 'medium' | 'hard';
  isCloseOptionChallenge?: boolean;
  prompt: string;
  options?: { id: string; text: string; whyWrong?: string }[];
  correctOptionId?: string;
  correctBoolean?: boolean;
  numericAnswer?: { value: number; tolerance?: number; unit?: string };
  fillBlankAnswers?: string[];
  explanation: string;
  socraticHint: string;
  kenyanCulturalContext: string;
  independentCheck: string; // Explicit independent re-solve proof
}

export interface ContentBatchSubStrand {
  gradeId: string;
  learningArea: string;
  strandCode: string;
  strandTitle: string;
  subStrandCode: string;
  subStrandTitle: string;
  status: 'PENDING_ADMIN_REVIEW';
  kicdCitation: string;
  lesson: {
    title: string;
    conceptIntro: string;
    workedExample: string;
    kenyanContextNote: string;
  };
  questions: ContentBatchQuestion[];
}

export interface ContentBatchFile {
  batchId: string;
  gradeId: string;
  learningArea: string;
  status: 'PENDING_ADMIN_REVIEW';
  subStrands: ContentBatchSubStrand[];
}

export function validateBatchFile(filePath: string): {
  passed: number;
  rejected: number;
  errors: string[];
  stats: {
    subStrands: number;
    totalQuestions: number;
    optionCounts: Record<number, number>;
    difficulties: Record<string, number>;
    closeChallenges: number;
  };
} {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ContentBatchFile;
  const errors: string[] = [];
  let passed = 0;
  let rejected = 0;
  const optionCounts: Record<number, number> = { 2: 0, 3: 0, 4: 0 };
  const difficulties: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
  let closeChallenges = 0;
  let totalQuestions = 0;

  if (raw.status !== 'PENDING_ADMIN_REVIEW') {
    errors.push(`Batch ${raw.batchId} status must be PENDING_ADMIN_REVIEW (got ${raw.status})`);
  }

  const seenPrompts = new Set<string>();
  const seenIds = new Set<string>();

  for (const ss of raw.subStrands) {
    if (ss.status !== 'PENDING_ADMIN_REVIEW') {
      errors.push(`Sub-strand ${ss.subStrandCode} must be PENDING_ADMIN_REVIEW`);
    }
    if (!ss.lesson?.title || !ss.lesson?.conceptIntro || !ss.lesson?.workedExample) {
      errors.push(`Sub-strand ${ss.subStrandCode} is missing lesson fields`);
    }
    if (ss.questions.length < 15) {
      errors.push(`Sub-strand ${ss.subStrandCode} has only ${ss.questions.length} questions (need >= 15)`);
    }

    // Rule 7: Never open a lesson with the hardest questions
    if (ss.questions[0]?.difficulty === 'hard' || ss.questions[1]?.difficulty === 'hard') {
      errors.push(`Sub-strand ${ss.subStrandCode} opens with a hard question`);
    }

    const ssOptionCounts = new Set<number>();
    const ssDiffs = new Set<string>();
    let ssCloseCount = 0;
    const posCountsByLen: Record<number, Record<number, number>> = { 2: {}, 3: {}, 4: {} };

    for (const q of ss.questions) {
      totalQuestions++;
      const qErrors: string[] = [];

      if (seenIds.has(q.id)) qErrors.push(`Duplicate id ${q.id}`);
      seenIds.add(q.id);

      const normPrompt = q.prompt.trim().toLowerCase();
      if (seenPrompts.has(normPrompt)) qErrors.push(`Duplicate prompt in ${q.id}`);
      seenPrompts.add(normPrompt);

      if (!['easy', 'medium', 'hard'].includes(q.difficulty)) {
        qErrors.push(`Invalid difficulty ${q.difficulty}`);
      } else {
        ssDiffs.add(q.difficulty);
        difficulties[q.difficulty]++;
      }

      if (!q.explanation?.trim()) qErrors.push('Missing explanation');
      if (!q.socraticHint?.trim()) qErrors.push('Missing socraticHint');
      if (!q.independentCheck?.trim()) qErrors.push('Missing independentCheck proof');

      if (q.isCloseOptionChallenge) {
        ssCloseCount++;
        closeChallenges++;
      }

      if (q.type === 'MULTIPLE_CHOICE' || q.type === 'SCENARIO') {
        const len = q.options?.length || 0;
        if (len < 2 || len > 4) {
          qErrors.push(`Option count must be 2, 3, or 4 (got ${len})`);
        } else {
          optionCounts[len] = (optionCounts[len] || 0) + 1;
          ssOptionCounts.add(len);
        }

        const texts = new Set<string>();
        for (const opt of q.options || []) {
          const t = opt.text.trim().toLowerCase();
          if (texts.has(t)) qErrors.push(`Duplicate option text "${opt.text}"`);
          texts.add(t);
          if (q.isCloseOptionChallenge && opt.id !== q.correctOptionId && !opt.whyWrong?.trim()) {
            qErrors.push(`Close challenge distractor ${opt.id} missing whyWrong`);
          }
        }

        const correctIdx = (q.options || []).findIndex(o => o.id === q.correctOptionId);
        if (correctIdx < 0) {
          qErrors.push(`correctOptionId ${q.correctOptionId} not found in options`);
        } else if (len >= 2 && len <= 4) {
          posCountsByLen[len][correctIdx] = (posCountsByLen[len][correctIdx] || 0) + 1;
        }
      }

      // Run app's own validator & grading engine
      const appQ: any = {
        ...q,
        difficulty: q.difficulty === 'easy' ? 'BEGINNER' : q.difficulty === 'medium' ? 'MEDIUM' : 'ADVANCED',
        options: q.options?.map(o => ({ id: o.id, text: o.text, explanation: o.whyWrong }))
      };
      const norm = normalizeQuestion(appQ);
      const valErr = validateQuestion(norm);
      if (valErr) qErrors.push(`validateQuestion: ${valErr}`);

      // Verify grading accepts right answer and rejects a wrong answer
      if (q.type === 'MULTIPLE_CHOICE' || q.type === 'SCENARIO') {
        if (!evaluateAnswer(norm, q.correctOptionId)) qErrors.push('evaluateAnswer failed on correctOptionId');
        const wrong = q.options?.find(o => o.id !== q.correctOptionId);
        if (wrong && evaluateAnswer(norm, wrong.id)) qErrors.push('evaluateAnswer accepted wrong option');
      } else if (q.type === 'TRUE_FALSE') {
        if (!evaluateAnswer(norm, q.correctBoolean)) qErrors.push('evaluateAnswer failed on correctBoolean');
        if (evaluateAnswer(norm, !q.correctBoolean)) qErrors.push('evaluateAnswer accepted opposite boolean');
      } else if (q.type === 'NUMBER_ENTRY') {
        if (!evaluateAnswer(norm, String(q.numericAnswer?.value))) qErrors.push('evaluateAnswer failed on numericAnswer');
        if (evaluateAnswer(norm, String((q.numericAnswer?.value ?? 0) + 999))) qErrors.push('evaluateAnswer accepted wrong number');
      } else if (q.type === 'FILL_BLANK') {
        if (!evaluateAnswer(norm, q.fillBlankAnswers?.[0])) qErrors.push('evaluateAnswer failed on fillBlankAnswers[0]');
        if (evaluateAnswer(norm, '__definitely_wrong_answer__')) qErrors.push('evaluateAnswer accepted wrong fill_blank');
      }

      if (qErrors.length > 0) {
        rejected++;
        errors.push(`${q.id}: ${qErrors.join('; ')}`);
      } else {
        passed++;
      }
    }

    if (ssDiffs.size < 3) {
      errors.push(`Sub-strand ${ss.subStrandCode} must cover easy, medium, and hard (found: ${[...ssDiffs].join(',')})`);
    }
    if (ssOptionCounts.size < 2) {
      errors.push(`Sub-strand ${ss.subStrandCode} must vary option counts (2, 3, or 4) within the lesson`);
    }
    const closeRatio = ssCloseCount / Math.max(1, ss.questions.length);
    if (closeRatio < 0.25) {
      errors.push(`Sub-strand ${ss.subStrandCode} close-option challenge ratio is ${(closeRatio * 100).toFixed(0)}% (target ~30%)`);
    }
    // Check 2-option position mixing if >= 2 two-option questions exist
    const twoCounts = posCountsByLen[2];
    const totalTwo = (twoCounts[0] || 0) + (twoCounts[1] || 0);
    if (totalTwo >= 2 && (!(twoCounts[0] > 0) || !(twoCounts[1] > 0))) {
      errors.push(`Sub-strand ${ss.subStrandCode} 2-option correct positions are not mixed (${JSON.stringify(twoCounts)})`);
    }
  }

  return {
    passed,
    rejected,
    errors,
    stats: {
      subStrands: raw.subStrands.length,
      totalQuestions,
      optionCounts,
      difficulties,
      closeChallenges
    }
  };
}

// CLI entry point
if (process.argv[1] && process.argv[1].endsWith('validate_content_batch.ts')) {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: npx tsx scripts/content/validate_content_batch.ts <batch.json>');
    process.exit(1);
  }
  const fullPath = path.resolve(target);
  const res = validateBatchFile(fullPath);
  console.log(`Batch Validation: ${path.basename(fullPath)}`);
  console.log(`  Sub-strands: ${res.stats.subStrands} | Total Questions: ${res.stats.totalQuestions}`);
  console.log(`  Passed: ${res.passed} | Rejected: ${res.rejected}`);
  console.log(`  Option counts (2/3/4): ${JSON.stringify(res.stats.optionCounts)}`);
  console.log(`  Difficulties: ${JSON.stringify(res.stats.difficulties)}`);
  console.log(`  Close-option challenges: ${res.stats.closeChallenges} (${((res.stats.closeChallenges / Math.max(1, res.stats.totalQuestions)) * 100).toFixed(1)}%)`);
  if (res.errors.length > 0) {
    console.error('  ERRORS:\n   - ' + res.errors.join('\n   - '));
    process.exit(1);
  }
  console.log('  ✅ ALL BATCH QUALITY CHECKS PASSED!');
  process.exit(0);
}
