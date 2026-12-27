import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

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

export function buildStagingImportSql(passedJsonPath: string, outSqlPath: string): {
  lessonCount: number;
  questionCount: number;
  checksum: string;
} {
  const raw = fs.readFileSync(passedJsonPath, 'utf8');
  const checksum = crypto.createHash('sha256').update(raw).digest('hex');
  const data = JSON.parse(raw) as {
    batchId: string;
    lessons: Array<Record<string, unknown>>;
    questions: Array<Record<string, unknown>>;
  };

  const lines: string[] = [
    `-- ============================================================================`,
    `-- JIFUNO STAGING-ONLY IDEMPOTENT IMPORT — ${data.batchId}`,
    `-- Target Project: hmbpethyexejjvvizqpo (STAGING ONLY — NEVER RUN ON PRODUCTION)`,
    `-- Enforced Status: content_status = 'DRAFT', verification_status = 'UNVERIFIED'`,
    `-- ============================================================================`,
    'BEGIN;',
    ''
  ];

  for (const l of data.lessons) {
    lines.push(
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

  for (const q of data.questions) {
    lines.push(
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

  lines.push(
    `INSERT INTO public.curriculum_import_batches (`,
    `  framework_id, source_file_name, source_url, source_checksum, dry_run, diff_summary, status`,
    `) SELECT`,
    `  'fw-kicd-cbc',`,
    `  'jif_g7_isci_investigation_batch_001_import_manifest.json',`,
    `  'https://drive.google.com/drive/folders/1M62RBGnw72V2tPyUOGKpzwaEgiW1olmD',`,
    `  ${sqlLit(checksum)},`,
    `  FALSE,`,
    `  ${sqlJsonb({
      batch_id: data.batchId,
      target_project: 'hmbpethyexejjvvizqpo',
      lessons_imported: data.lessons.length,
      questions_imported: data.questions.length,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED'
    })},`,
    `  'STAGED'`,
    `WHERE NOT EXISTS (`,
    `  SELECT 1 FROM public.curriculum_import_batches WHERE source_checksum = ${sqlLit(checksum)}`,
    `);`,
    '',
    'COMMIT;'
  );

  fs.writeFileSync(outSqlPath, lines.join('\n'), 'utf8');
  return { lessonCount: data.lessons.length, questionCount: data.questions.length, checksum };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build_staging_import_sql.ts')) {
  const passedPath = process.argv[2] || path.resolve(process.cwd(), 'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/validated/batch_001_passed.json');
  const outSql = process.argv[3] || path.resolve(process.cwd(), 'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/validated/stage_import_batch_001.sql');
  console.log(JSON.stringify(buildStagingImportSql(passedPath, outSql), null, 2));
}
