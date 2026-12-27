import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validateAllV2Batches } from './validate_v2_batches.js';

export const ALLOWED_STAGING_PROJECT_REF = 'hmbpethyexejjvvizqpo';

function sqlLit(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}

function sqlJsonb(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  return `${sqlLit(JSON.stringify(v))}::jsonb`;
}

export interface StagingDryRunSummary {
  targetProjectRef: string;
  mode: 'DRY_RUN' | 'APPLY_SQL_EMITTED';
  generatedAt: string;
  batches: Array<{
    batchId: string;
    eligibleLessons: number;
    eligibleQuestions: number;
    blockedQuestions: number;
    lessonIds: string[];
    questionIds: string[];
    checksum: string;
  }>;
  totalEligibleLessons: number;
  totalEligibleQuestions: number;
  totalBlockedQuestions: number;
  sqlOutputPath?: string;
}

export function buildWave1StagingImportPlan(options?: {
  targetProjectRef?: string;
  apply?: boolean;
  batchesRoot?: string;
  validationOutDir?: string;
  sqlOutPath?: string;
}): StagingDryRunSummary {
  const targetRef = options?.targetProjectRef || ALLOWED_STAGING_PROJECT_REF;
  if (targetRef !== ALLOWED_STAGING_PROJECT_REF) {
    throw new Error(`SAFETY ABORT: Staging importer only permits target "${ALLOWED_STAGING_PROJECT_REF}" (got "${targetRef}"). Production writes are strictly prohibited.`);
  }

  const results = validateAllV2Batches(options?.batchesRoot, options?.validationOutDir);
  const batchesSummary: StagingDryRunSummary['batches'] = [];
  const sqlLines: string[] = [
    '-- ============================================================================',
    '-- JIFUNO WAVE 1 — IDEMPOTENT STAGING-ONLY IMPORT (ALL ELIGIBLE V2 RECORDS)',
    `-- Target Project: ${ALLOWED_STAGING_PROJECT_REF} (jifuno-staging ONLY)`,
    '-- Enforced Status: content_status = DRAFT, verification_status = UNVERIFIED',
    '-- ============================================================================',
    'BEGIN;',
    ''
  ];

  let totalEligibleLessons = 0;
  let totalEligibleQuestions = 0;
  let totalBlockedQuestions = 0;

  for (const r of results) {
    const lessonIds = r.passed.lessons.map(l => String(l.id));
    const questionIds = r.passed.questions.map(q => String(q.id));
    const checksum = crypto.createHash('sha256').update(JSON.stringify({ batchId: r.batchId, lessonIds, questionIds })).digest('hex');

    totalEligibleLessons += r.passed.lessons.length;
    totalEligibleQuestions += r.passed.questions.length;
    totalBlockedQuestions += r.totals.questionsBlockedMapping;

    batchesSummary.push({
      batchId: r.batchId,
      eligibleLessons: r.passed.lessons.length,
      eligibleQuestions: r.passed.questions.length,
      blockedQuestions: r.totals.questionsBlockedMapping,
      lessonIds,
      questionIds,
      checksum
    });

    for (const l of r.passed.lessons) {
      sqlLines.push(
        `INSERT INTO public.lessons (`,
        `  id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand,`,
        `  kicd_learning_area, specific_learning_outcomes, reading_passage, introduction,`,
        `  prerequisite_knowledge, main_explanation, key_concepts, examples,`,
        `  guided_learning_activities, practical_application, interactive_exercises, summary,`,
        `  revision_question_ids, pedagogy_note, extra, batch_id, source_reference,`,
        `  display_order, content_status, verification_status`,
        `) VALUES (`,
        `  ${sqlLit(l.id)}, ${sqlLit(l.grade_id)}, ${sqlLit(l.learning_area)}, ${sqlLit(l.language)}, ${sqlLit(l.sub_strand_id)},`,
        `  ${sqlLit(l.title)}, ${sqlLit(l.theme)}, ${sqlLit(l.strand)}, ${sqlLit(l.sub_strand)},`,
        `  ${sqlLit(l.kicd_learning_area)}, ${sqlJsonb(l.specific_learning_outcomes)}, ${sqlJsonb(l.reading_passage)}, ${sqlLit(l.introduction)},`,
        `  ${sqlLit(l.prerequisite_knowledge)}, ${sqlLit(l.main_explanation)}, ${sqlJsonb(l.key_concepts)}, ${sqlJsonb(l.examples)},`,
        `  ${sqlJsonb(l.guided_learning_activities)}, ${sqlLit(l.practical_application)}, ${sqlJsonb(l.interactive_exercises)}, ${sqlLit(l.summary)},`,
        `  ${sqlJsonb(l.revision_question_ids)}, ${sqlLit(l.pedagogy_note)}, ${sqlJsonb(l.extra)}, ${sqlLit(l.batch_id)}, ${sqlLit(l.source_reference)},`,
        `  ${sqlLit(l.display_order)}, 'DRAFT', 'UNVERIFIED'`,
        `) ON CONFLICT (id) DO NOTHING;`,
        ''
      );
    }

    for (const q of r.passed.questions) {
      sqlLines.push(
        `INSERT INTO public.questions (`,
        `  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,`,
        `  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,`,
        `  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,`,
        `  points, content_status, verification_status, review_status, source_reference, metadata`,
        `) VALUES (`,
        `  ${sqlLit(q.id)}, ${sqlLit(q.grade_id)}, ${sqlLit(q.sub_strand_id)}, ${sqlLit(q.type)},`,
        `  ${sqlLit(q.prompt)}, ${sqlLit(q.swahili_prompt)}, ${sqlLit(q.story_scenario)}, ${sqlLit(q.swahili_story_scenario)},`,
        `  ${sqlLit(q.difficulty)}, ${sqlJsonb(q.options)}, ${sqlLit(q.correct_option_id)}, ${sqlLit(q.correct_boolean)},`,
        `  ${sqlJsonb(q.matching_pairs)}, ${sqlJsonb(q.correct_order_ids)}, ${sqlJsonb(q.fill_blank_answers)}, ${sqlLit(q.blank_template)},`,
        `  ${sqlLit(q.explanation)}, ${sqlLit(q.swahili_explanation)}, ${sqlLit(q.hint)}, ${sqlLit(q.swahili_hint)},`,
        `  ${sqlLit(q.points)}, 'DRAFT', 'UNVERIFIED', 'REVIEW', ${sqlLit(q.source_reference)}, ${sqlJsonb(q.metadata)}`,
        `) ON CONFLICT (id) DO NOTHING;`,
        ''
      );
    }

    sqlLines.push(
      `INSERT INTO public.curriculum_import_batches (framework_id, source_file_name, source_checksum, dry_run, diff_summary, status)`,
      `SELECT 'fw-kicd-cbc', ${sqlLit(`${r.batchId}_import_manifest.json`)}, ${sqlLit(checksum)}, FALSE, ${sqlJsonb({
        batch_id: r.batchId,
        target_project: ALLOWED_STAGING_PROJECT_REF,
        eligible_lessons: r.passed.lessons.length,
        eligible_questions: r.passed.questions.length,
        blocked_questions: r.totals.questionsBlockedMapping,
        content_status: 'DRAFT',
        verification_status: 'UNVERIFIED'
      })}, 'STAGED'`,
      `WHERE NOT EXISTS (SELECT 1 FROM public.curriculum_import_batches WHERE source_checksum = ${sqlLit(checksum)});`,
      ''
    );
  }

  sqlLines.push('COMMIT;');

  const summary: StagingDryRunSummary = {
    targetProjectRef: ALLOWED_STAGING_PROJECT_REF,
    mode: options?.apply ? 'APPLY_SQL_EMITTED' : 'DRY_RUN',
    generatedAt: new Date().toISOString(),
    batches: batchesSummary,
    totalEligibleLessons,
    totalEligibleQuestions,
    totalBlockedQuestions
  };

  if (options?.apply) {
    const outPath = options.sqlOutPath || path.resolve(process.cwd(), 'reports/wave-1/wave_1_staging_import.sql');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, sqlLines.join('\n'), 'utf8');
    summary.sqlOutputPath = outPath;
  }

  return summary;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('staging_import_pipeline.ts')) {
  const apply = process.argv.includes('--apply');
  const summary = buildWave1StagingImportPlan({ apply });
  console.log(JSON.stringify(summary, null, 2));
}
