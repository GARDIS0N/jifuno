/**
 * Content Integrity Audit and Validation Script for Jifuno
 * 
 * Run in CI on every deploy (and pre-build).
 * Fails (exit code 1) when:
 * 1. Options or matching pairs are empty.
 * 2. A match question has fewer than 2 pairs.
 * 3. The answer key is not an option ID.
 * 4. The correct answer sits in position A in more than 40% of a lesson's questions.
 * 5. The question type cannot be rendered.
 * 6. The scenario and question text mismatch or contradict (listed for review).
 */

import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'cbe_database.json');

import { validateQuestion, repairMatchingQuestion } from '../src/utils/questionValidator.js';
import { grade3Curriculum } from '../src/data/curriculum/grades/grade3.js';
import { grade4Curriculum } from '../src/data/curriculum/grades/grade4.js';
import { grade5Curriculum } from '../src/data/curriculum/grades/grade5.js';
import { grade6Curriculum } from '../src/data/curriculum/grades/grade6.js';

export interface AuditIssue {
  id: string;
  type: string;
  prompt: string;
  error: string;
}

export interface ArithmeticKeyIssue {
  source: string;
  id: string;
  prompt: string;
  storedAnswer: string;
  realAnswer: string;
  reason: string;
}

export { validateQuestion, repairMatchingQuestion };

function unwrapLocalizedText(val: any): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    return String(val.en || val.sw || '');
  }
  return '';
}

function parseNumericToken(raw: string): number {
  return Number(raw.replace(/,/g, '').trim());
}

function computeSimpleOp(a: number, op: string, b: number): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
    case '−':
      return a - b;
    case '*':
    case 'x':
    case 'X':
    case '×':
      return a * b;
    case '/':
    case '÷':
      return b === 0 ? null : a / b;
    default:
      return null;
  }
}

function numbersClose(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-6;
}

/**
 * Inspects a question for:
 * 1. Simple arithmetic statement/question answer-key mismatches (+ - x /):
 *    - True/False: e.g. "True or False: 156 + 127 = 283"
 *    - Multiple Choice / Number Entry: e.g. "What is 320 + 140?", "Calculate: 8 × 10 = ?", "Work out: 114 + 52"
 * 2. Multiple choice duplicate option texts.
 * 3. Multiple choice missing/dangling correctOptionId.
 */
export function auditArithmeticAndOptionsForQuestion(q: any, source: string): ArithmeticKeyIssue[] {
  const issues: ArithmeticKeyIssue[] = [];
  const prompt = unwrapLocalizedText(q.prompt).trim();
  const qType = String(q.type || '').toUpperCase();
  const isChoice =
    qType === 'MULTIPLE_CHOICE' ||
    qType === 'SCENARIO' ||
    qType === 'READING_COMPREHENSION' ||
    qType === 'LISTEN_CHOOSE';

  // Check duplicate options & valid correctOptionId for choice questions
  // Note: Compare exact trimmed option text (case-sensitive) so intentional
  // capitalization questions ("Kenya" vs "kenya" vs "KENYA") are not falsely flagged.
  if (isChoice && Array.isArray(q.options) && q.options.length > 0) {
    const seenTexts = new Map<string, string>();
    for (const opt of q.options) {
      const exactText = unwrapLocalizedText(opt?.text).trim();
      if (!exactText) continue;
      if (seenTexts.has(exactText)) {
        issues.push({
          source,
          id: q.id,
          prompt,
          storedAnswer: exactText,
          realAnswer: 'unique option texts',
          reason: `Duplicate option text "${exactText}" in options ${seenTexts.get(exactText)} and ${opt.id}`
        });
      } else {
        seenTexts.set(exactText, String(opt.id));
      }
    }

    const correctId = q.correctOptionId ?? q.answer;
    if (!correctId || !q.options.some((o: any) => o.id === correctId)) {
      issues.push({
        source,
        id: q.id,
        prompt,
        storedAnswer: String(correctId ?? '<missing>'),
        realAnswer: `one of [${q.options.map((o: any) => o.id).join(', ')}]`,
        reason: 'correctOptionId does not exist in options'
      });
    }
  }

  // Skip prompts with fractions like 3/4 + 1/4 or decimals/words that aren't simple binary arithmetic
  if (!prompt) return issues;

  // Case A: True/False arithmetic equation: "True or False: 156 + 127 = 283."
  if (qType === 'TRUE_FALSE') {
    const eqMatch = prompt.match(
      /^(?:True\s+or\s+False\s*:\s*|Kweli\s+au\s+Si\s+Kweli\s*:\s*)?(\d[\d,]*(?:\.\d+)?)\s*([+\-−×xX*÷/])\s*(\d[\d,]*(?:\.\d+)?)\s*=\s*(\d[\d,]*(?:\.\d+)?)\s*\.?$/i
    );
    if (eqMatch) {
      const a = parseNumericToken(eqMatch[1]);
      const op = eqMatch[2];
      const b = parseNumericToken(eqMatch[3]);
      const claimed = parseNumericToken(eqMatch[4]);
      const computed = computeSimpleOp(a, op, b);
      if (computed !== null) {
        const expectedBool = numbersClose(computed, claimed);
        const storedBool =
          typeof q.correctBoolean === 'boolean'
            ? q.correctBoolean
            : typeof q.answer === 'boolean'
            ? q.answer
            : null;
        if (storedBool !== null && storedBool !== expectedBool) {
          issues.push({
            source,
            id: q.id,
            prompt,
            storedAnswer: String(storedBool),
            realAnswer: `${expectedBool} (${a} ${op} ${b} = ${computed})`,
            reason: 'True/False arithmetic answer key mismatch'
          });
        }
      }
    }
    return issues;
  }

  // Case B: Simple arithmetic question for MULTIPLE_CHOICE or NUMBER_ENTRY / NUMBER_INPUT
  const isNumericType = qType === 'NUMBER_ENTRY' || qType === 'NUMBER_INPUT';
  if (qType === 'MULTIPLE_CHOICE' || isNumericType) {
    // Only match pure simple arithmetic prompts like:
    // "What is 320 + 140?", "Work out: 114 + 52", "Calculate: 8 × 10 = ?", "Solve: 814 - 459 = ?", "Find: 24 ÷ 6"
    const exprMatch = prompt.match(
      /^(?:What\s+is|Work\s+out:?|Calculate:?|Solve:?|Compute:?|Find(?:\s+the\s+(?:sum|difference|product|quotient)\s+of)?:?|Subtract(?:\s+across\s+zeros)?:?|Add:?|Multiply:?|Divide:?|Tafuta\s+jumla\s+ya:?)\s*(\d[\d,]*(?:\.\d+)?)\s*([+\-−×xX*÷/])\s*(\d[\d,]*(?:\.\d+)?)\s*(?:=\s*\?)?[?.!]?$/i
    );
    if (exprMatch) {
      const a = parseNumericToken(exprMatch[1]);
      const op = exprMatch[2];
      const b = parseNumericToken(exprMatch[3]);
      const computed = computeSimpleOp(a, op, b);
      if (computed !== null) {
        if (qType === 'MULTIPLE_CHOICE' && Array.isArray(q.options)) {
          const correctId = q.correctOptionId ?? q.answer;
          const correctOpt = q.options.find((o: any) => o.id === correctId);
          if (correctOpt) {
            const optText = unwrapLocalizedText(correctOpt.text).trim();
            // Only compare when the option text is purely a number (with optional commas)
            if (/^-?\d[\d,]*(?:\.\d+)?$/.test(optText)) {
              const storedNum = parseNumericToken(optText);
              if (!numbersClose(storedNum, computed)) {
                issues.push({
                  source,
                  id: q.id,
                  prompt,
                  storedAnswer: optText,
                  realAnswer: String(computed),
                  reason: 'Multiple-choice arithmetic answer key mismatch'
                });
              }
            }
          }
        } else if (isNumericType) {
          const storedVal =
            typeof q.numericAnswer?.value === 'number'
              ? q.numericAnswer.value
              : typeof q.answer === 'number'
              ? q.answer
              : typeof q.answer === 'string' && /^-?\d[\d,]*(?:\.\d+)?$/.test(q.answer.trim())
              ? parseNumericToken(q.answer)
              : null;
          if (storedVal !== null && !numbersClose(storedVal, computed)) {
            issues.push({
              source,
              id: q.id,
              prompt,
              storedAnswer: String(storedVal),
              realAnswer: String(computed),
              reason: 'Number-entry arithmetic answer key mismatch'
            });
          }
        }
      }
    }
  }

  return issues;
}

/**
 * Audits all curriculum content JSON files (src/data/curriculum/content/*.json),
 * all TypeScript grade files (src/data/curriculum/grades/*.ts), and data/cbe_database.json
 * for arithmetic answer-key mismatches, duplicate options, and invalid correctOptionId.
 */
export function runAllGradesArithmeticAudit(dbQuestions: any[] = []): {
  checkedCount: number;
  issues: ArithmeticKeyIssue[];
} {
  const issues: ArithmeticKeyIssue[] = [];
  let checkedCount = 0;

  // 1. Audit src/data/curriculum/content/*.json
  const contentDir = path.join(process.cwd(), 'src', 'data', 'curriculum', 'content');
  if (fs.existsSync(contentDir)) {
    for (const file of fs.readdirSync(contentDir).sort()) {
      if (!file.endsWith('.json')) continue;
      const fullPath = path.join(contentDir, file);
      const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const lessons: any[] = data.lessons || [];
      for (const lesson of lessons) {
        for (const q of lesson.questions || []) {
          checkedCount++;
          issues.push(...auditArithmeticAndOptionsForQuestion(q, `content/${file}`));
        }
      }
    }
  }

  // 2. Audit src/data/curriculum/grades/*.ts (via imported grade curriculums)
  const gradeCurriculums = [
    { name: 'grades/grade3.ts', data: grade3Curriculum },
    { name: 'grades/grade4.ts', data: grade4Curriculum },
    { name: 'grades/grade5.ts', data: grade5Curriculum },
    { name: 'grades/grade6.ts', data: grade6Curriculum }
  ];
  for (const gc of gradeCurriculums) {
    for (const subject of gc.data.subjects || []) {
      for (const strand of subject.strands || []) {
        for (const subStrand of strand.subStrands || []) {
          for (const quest of subStrand.quests || []) {
            for (const q of quest.questions || []) {
              checkedCount++;
              issues.push(...auditArithmeticAndOptionsForQuestion(q, gc.name));
            }
          }
        }
      }
    }
  }

  // 3. Audit data/cbe_database.json questions
  for (const q of dbQuestions) {
    checkedCount++;
    issues.push(...auditArithmeticAndOptionsForQuestion(q, 'data/cbe_database.json'));
  }

  return { checkedCount, issues };
}

export function runQuestionAudit(autoFix = true): {
  total: number;
  fixed: number;
  failed: AuditIssue[];
  mismatches: { id: string; scenario: string; prompt: string; note: string }[];
  highPosALessons: { lessonId: string; totalChoice: number; posACount: number; percentage: string }[];
  arithmeticAudit: { checkedCount: number; issues: ArithmeticKeyIssue[] };
  distribution: {
    totalChoice: number;
    posCounts: Record<number, number>;
    unmapped: number;
  };
} {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`Database file not found at ${DB_PATH}`);
  }

  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const db = JSON.parse(raw);
  const questions: any[] = db.questions || [];
  const missions: any[] = db.missions || [];

  let fixedCount = 0;

  // 1. Repair phase
  if (autoFix) {
    for (const q of questions) {
      if (repairMatchingQuestion(q)) {
        fixedCount++;
      }
    }

    if (fixedCount > 0) {
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
      console.log(`[Content Integrity] Auto-repaired ${fixedCount} matching questions with structured pairs.`);
    }
  }

  // 2. Strict audit phase for every question
  const failures: AuditIssue[] = [];

  const BANNED_SW_TRANSLATION_REGEX = /\((Unyevu|Hewa safi|Joto la wastani|Simba|Pundamilia|Chui|Mamba|Ngamia|Jaribu Tena|Ndiyo \/ Kweli|Kidokezo)\)/i;

  for (const q of questions) {
    const error = validateQuestion(q);
    if (error) {
      failures.push({
        id: q.id,
        type: q.type,
        prompt: q.prompt ? q.prompt.slice(0, 50) : '<empty>',
        error
      });
    }

    // Phase 2: Check for forbidden translation suffixes in non-Kiswahili questions
    const isKisw = Boolean(
      (q.subStrandId && q.subStrandId.includes('kisw')) ||
      (q.id && (q.id.includes('-kisw-') || q.id.startsWith('q-kisw-'))) ||
      (q.learningAreaId && q.learningAreaId.toLowerCase().includes('kisw'))
    );

    if (!isKisw) {
      const checkTextForSuffix = (text: string | undefined, field: string) => {
        if (!text) return;
        if (BANNED_SW_TRANSLATION_REGEX.test(text)) {
          failures.push({
            id: q.id,
            type: q.type,
            prompt: text.slice(0, 50),
            error: `Contains forbidden translation suffix in ${field}: "${text}"`
          });
        }
      };

      checkTextForSuffix(q.prompt, 'prompt');
      (q.options || []).forEach((opt: any) => checkTextForSuffix(opt.text, `options[${opt.id}]`));
      (q.matchingPairs || []).forEach((mp: any) => {
        checkTextForSuffix(mp.leftText, 'matchingPair.leftText');
        checkTextForSuffix(mp.rightText, 'matchingPair.rightText');
      });
    }
  }

  // 3. Check for Scenario and Question Mismatch
  const mismatches: { id: string; scenario: string; prompt: string; note: string }[] = [];
  for (const q of questions) {
    if (q.storyScenario && q.prompt) {
      const scenarioLower = q.storyScenario.toLowerCase();
      const promptLower = q.prompt.toLowerCase();

      // Check for specific known contradictory settings (e.g. petri dish in lab vs outdoor school garden)
      if (
        (scenarioLower.includes('petri dish') && promptLower.includes('school garden')) ||
        (scenarioLower.includes('laboratory') && promptLower.includes('on the farm')) ||
        (scenarioLower.includes('athletics') && promptLower.includes('swimming pool'))
      ) {
        mismatches.push({
          id: q.id,
          scenario: q.storyScenario,
          prompt: q.prompt,
          note: 'Scenario and prompt describe contradicting settings/experiments'
        });
      }
    }
  }

  // 4. Check Position A Distribution per Lesson / Mission (Fail if > 40% in lessons with >= 3 choice questions)
  const qById = new Map<string, any>(questions.map(q => [q.id, q]));
  const lessonMap = new Map<string, string[]>();

  for (const m of missions) {
    if (m.questionIds) {
      for (const qId of m.questionIds) {
        if (!lessonMap.has(m.id)) lessonMap.set(m.id, []);
        lessonMap.get(m.id)!.push(qId);
      }
    }
  }

  for (const q of questions) {
    if (q.lessonId) {
      if (!lessonMap.has(q.lessonId)) lessonMap.set(q.lessonId, []);
      if (!lessonMap.get(q.lessonId)!.includes(q.id)) {
        lessonMap.get(q.lessonId)!.push(q.id);
      }
    }
  }

  const highPosALessons: { lessonId: string; totalChoice: number; posACount: number; percentage: string }[] = [];

  for (const [lId, qIds] of lessonMap.entries()) {
    const choiceQs = qIds
      .map(id => qById.get(id))
      .filter(q => q && ['MULTIPLE_CHOICE', 'SCENARIO'].includes(q.type));

    if (choiceQs.length >= 3) {
      let posACount = 0;
      for (const q of choiceQs) {
        if (Array.isArray(q.options) && q.options.length > 0 && q.options[0].id === q.correctOptionId) {
          posACount++;
        }
      }
      const ratio = posACount / choiceQs.length;
      if (ratio > 0.40) {
        highPosALessons.push({
          lessonId: lId,
          totalChoice: choiceQs.length,
          posACount,
          percentage: `${(ratio * 100).toFixed(1)}%`
        });
      }
    }
  }

  // 5. Overall Choice Questions Position Distribution
  const choiceQuestions = questions.filter((q: any) =>
    ['MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE'].includes(q.type)
  );
  const posCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let unmappedPos = 0;

  for (const q of choiceQuestions) {
    if (Array.isArray(q.options) && q.correctOptionId) {
      const idx = q.options.findIndex((o: any) => o.id === q.correctOptionId);
      if (idx >= 0 && idx <= 3) {
        posCounts[idx]++;
      } else {
        unmappedPos++;
      }
    }
  }

  const arithmeticAudit = runAllGradesArithmeticAudit(questions);

  return {
    total: questions.length,
    fixed: fixedCount,
    failed: failures,
    mismatches,
    highPosALessons,
    arithmeticAudit,
    distribution: {
      totalChoice: choiceQuestions.length,
      posCounts,
      unmapped: unmappedPos
    }
  };
}

// CLI Execution
if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('audit_and_validate_questions')) {
  console.log('===========================================================');
  console.log('🛡️ JIFUNO CONTENT INTEGRITY & SCHEMA AUDIT (CI VALIDATION)');
  console.log('===========================================================');

  try {
    const result = runQuestionAudit(true);

    console.log(`Audited ${result.total} questions from database.`);
    if (result.fixed > 0) {
      console.log(`✓ Automatically repaired ${result.fixed} questions.`);
    }

    // Report Position Distribution across all choice questions
    const dist = result.distribution;
    console.log('\n--- 📊 Stored Correct Answer Position Distribution ---');
    console.log(`Total Choice Questions: ${dist.totalChoice}`);
    const letters = ['A (Index 0)', 'B (Index 1)', 'C (Index 2)', 'D (Index 3)'];
    letters.forEach((label, idx) => {
      const count = dist.posCounts[idx] || 0;
      const pct = ((count / dist.totalChoice) * 100).toFixed(2);
      console.log(`  Position ${label}: ${count.toString().padStart(5)} (${pct}%)`);
    });
    if (dist.unmapped > 0) {
      console.log(`  Position Other/Unmapped: ${dist.unmapped} (${((dist.unmapped / dist.totalChoice) * 100).toFixed(2)}%)`);
    }

    // Report Scenario Mismatches
    if (result.mismatches.length > 0) {
      console.warn(`\n⚠️ Found ${result.mismatches.length} scenario/question mismatches:`);
      result.mismatches.forEach(m => {
        console.warn(`  - [${m.id}] Scenario: "${m.scenario}" vs Prompt: "${m.prompt}" (${m.note})`);
      });
    }

    // Report High Position A Lessons
    if (result.highPosALessons.length > 0) {
      console.error(`\n❌ [FAIL] Found ${result.highPosALessons.length} lessons where Position A exceeds 40%:`);
      result.highPosALessons.slice(0, 10).forEach(l => {
        console.error(`  - Lesson "${l.lessonId}": ${l.posACount}/${l.totalChoice} in Position A (${l.percentage})`);
      });
      process.exit(1);
    }

    // Report Arithmetic & Duplicate-Option / Key Integrity across all grades (JSON + TS + DB)
    const arith = result.arithmeticAudit;
    console.log(`\n--- 🧮 All-Grades Arithmetic & Option Key Audit (checked ${arith.checkedCount} question entries) ---`);
    if (arith.issues.length > 0) {
      console.error(`\n❌ [FAIL] Found ${arith.issues.length} arithmetic answer-key / option issues:`);
      arith.issues.forEach(issue => {
        console.error(
          `  - [${issue.id}] (${issue.source}) ${issue.reason} | Prompt: "${issue.prompt}" | Stored: ${issue.storedAnswer} | Real: ${issue.realAnswer}`
        );
      });
      process.exit(1);
    } else {
      console.log('  ✅ 0 arithmetic answer-key mismatches, 0 duplicate option texts, 0 missing correctOptionIds.');
    }

    if (result.failed.length > 0) {
      console.error(`\n❌ [DEPLOY BLOCKED] Found ${result.failed.length} invalid questions:`);
      result.failed.forEach(f => {
        console.error(`  - [${f.id}] (${f.type}): ${f.error} | Prompt: "${f.prompt}..."`);
      });
      console.error('\nPlease fix the above questions before deploying.');
      process.exit(1);
    } else {
      console.log(`\n✅ ALL ${result.total} QUESTIONS & LESSONS PASSED CONTENT INTEGRITY AUDIT!`);
      console.log('===========================================================');
      process.exit(0);
    }
  } catch (err: any) {
    console.error('Fatal error during content audit:', err.message || err);
    process.exit(1);
  }
}
