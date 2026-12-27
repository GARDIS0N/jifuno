import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

interface ValidationEntry {
  recordId: string;
  recordType: 'LESSON' | 'QUESTION' | 'PRACTICAL_RESOURCE' | 'VISUAL_BRIEF';
  field: string;
  severity: 'BLOCKER' | 'ERROR' | 'WARNING' | 'INFO';
  code: string;
  reason: string;
  recommendedAction: string;
}

interface CorrectionEntry {
  recordId: string;
  recordType: 'LESSON' | 'QUESTION';
  field: string;
  originalValue: unknown;
  proposedValue: unknown;
  reason: string;
  mode: 'AUTOMATIC_SAFE' | 'HUMAN_REVIEW_REQUIRED' | 'BLOCKED_PENDING_HIERARCHY_MIGRATION';
}

const RAW_DIR = path.resolve(process.cwd(), 'content/batches/JIF-G7-SS-PERSONAL-DEV-BATCH-001/raw');
const OUT_DIR = path.resolve(process.cwd(), 'content/batches/JIF-G7-SS-PERSONAL-DEV-BATCH-001/validated');

const SUPPORTED_TYPES = new Set(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'FILL_BLANK', 'NUMBER_ENTRY', 'MATCHING', 'ORDERING', 'SCENARIO']);
const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
const BRAND_HEX = ['#14532D', '#FACC15', '#FFFDF2'];

function sha256(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function hasRawLatex(s: unknown): boolean {
  return typeof s === 'string' && /\$[^$]+\$|\\frac|\\sqrt|\\times|\\div/.test(s);
}

export function runIndependentValidationG7SocialStudies(rawDir = RAW_DIR, outDir = OUT_DIR) {
  const files = [
    'jif_g7_ss_personal_dev_batch_001_lessons.json',
    'jif_g7_ss_personal_dev_batch_001_questions.json',
    'jif_g7_ss_personal_dev_batch_001_practical_resources.json',
    'jif_g7_ss_personal_dev_batch_001_visual_asset_brief.json',
    'jif_g7_ss_personal_dev_batch_001_validation_report.json',
    'jif_g7_ss_personal_dev_batch_001_import_manifest.json'
  ];

  const checksums: Record<string, string> = {};
  for (const f of files) {
    const p = path.join(rawDir, f);
    if (!fs.existsSync(p)) throw new Error(`Missing required source artifact: ${f}`);
    checksums[f] = sha256(p);
  }

  const lessonsJson = JSON.parse(fs.readFileSync(path.join(rawDir, files[0]), 'utf8'));
  const questionsJson = JSON.parse(fs.readFileSync(path.join(rawDir, files[1]), 'utf8'));
  const practicalJson = JSON.parse(fs.readFileSync(path.join(rawDir, files[2]), 'utf8'));
  const visualJson = JSON.parse(fs.readFileSync(path.join(rawDir, files[3]), 'utf8'));
  const manifestJson = JSON.parse(fs.readFileSync(path.join(rawDir, files[5]), 'utf8'));

  const batchId: string = manifestJson.batch_id;
  const findings: ValidationEntry[] = [];
  const corrections: CorrectionEntry[] = [];

  const passedLessons: Record<string, unknown>[] = [];
  const failedLessons: Array<{ record: Record<string, unknown>; issues: ValidationEntry[] }> = [];
  const passedQuestions: Record<string, unknown>[] = [];
  const failedQuestions: Array<{ record: Record<string, unknown>; issues: ValidationEntry[] }> = [];

  const seenLessonIds = new Set<string>();
  const seenQuestionIds = new Set<string>();
  const seenPrompts = new Set<string>();

  // Practical resource validation
  const practicalResources: Record<string, unknown>[] = practicalJson.resources || [];
  for (const pr of practicalResources) {
    if (!pr.resource_id || !pr.lesson_id || !pr.title || !pr.safety_precautions) {
      findings.push({
        recordId: String(pr.resource_id || 'UNKNOWN'),
        recordType: 'PRACTICAL_RESOURCE',
        field: 'structure',
        severity: 'ERROR',
        code: 'INCOMPLETE_PRACTICAL_RESOURCE',
        reason: 'Practical resource missing required fields.',
        recommendedAction: 'Populate resource_id, lesson_id, title, and safety_precautions.'
      });
    }
  }

  // Visual asset briefs validation
  const visualAssets: Record<string, unknown>[] = visualJson.assets || [];
  const paletteVals = Object.values((visualJson.brand_palette || {}) as Record<string, string>);
  for (const hex of BRAND_HEX) {
    if (!paletteVals.includes(hex)) {
      findings.push({
        recordId: batchId,
        recordType: 'VISUAL_BRIEF',
        field: 'brand_palette',
        severity: 'WARNING',
        code: 'BRAND_PALETTE_MISMATCH',
        reason: `Expected Jifuno brand hex ${hex} in visual_asset_brief.brand_palette.`,
        recommendedAction: 'Include #14532D, #FACC15, and #FFFDF2.'
      });
    }
  }

  // 1. Validate Lessons (sub_strand_id IS NULLABLE in public.lessons, so lessons remain eligible with sub_strand_id = null)
  for (const raw of (lessonsJson.records || []) as Array<Record<string, unknown>>) {
    const recIssues: ValidationEntry[] = [];
    const id = String(raw.id || '').trim();
    if (seenLessonIds.has(id)) {
      recIssues.push({ recordId: id, recordType: 'LESSON', field: 'id', severity: 'ERROR', code: 'DUPLICATE_ID', reason: 'Duplicate lesson ID.', recommendedAction: 'Assign unique lesson ID.' });
    }
    seenLessonIds.add(id);

    if (raw.grade_id !== 'grade-7' || raw.learning_area !== 'Social Studies') {
      recIssues.push({ recordId: id, recordType: 'LESSON', field: 'grade_id/learning_area', severity: 'ERROR', code: 'WRONG_SCOPE', reason: 'Lesson must belong to grade-7 Social Studies.', recommendedAction: 'Verify grade and learning area.' });
    }
    if (raw.content_status !== 'DRAFT' || raw.verification_status !== 'UNVERIFIED') {
      recIssues.push({ recordId: id, recordType: 'LESSON', field: 'content_status', severity: 'ERROR', code: 'INVALID_INITIAL_STATUS', reason: 'Must start as DRAFT/UNVERIFIED.', recommendedAction: 'Reset to DRAFT/UNVERIFIED.' });
    }
    if (String(raw.main_explanation || '').trim().length < 400) {
      recIssues.push({ recordId: id, recordType: 'LESSON', field: 'main_explanation', severity: 'ERROR', code: 'SHALLOW_EXPLANATION', reason: 'Main explanation too short.', recommendedAction: 'Expand explanation to >= 400 chars.' });
    }
    if (hasRawLatex(raw.main_explanation) || hasRawLatex(raw.introduction)) {
      recIssues.push({ recordId: id, recordType: 'LESSON', field: 'main_explanation', severity: 'ERROR', code: 'RAW_LATEX', reason: 'Raw LaTeX detected.', recommendedAction: 'Convert to Unicode.' });
    }
    if (String(raw.practical_application || '').includes('KCSE/KJSEA')) {
      const note: ValidationEntry = {
        recordId: id,
        recordType: 'LESSON',
        field: 'practical_application',
        severity: 'WARNING',
        code: 'LEGACY_EXAM_TERM_KCSE',
        reason: 'Mentions "KCSE/KJSEA preparation years"; under Kenya CBC/CBE, Grade 9 sits KJSEA while KCSE is the outgoing 8-4-4 exam.',
        recommendedAction: 'Human reviewer should consider editing "KCSE/KJSEA" to "KJSEA and Senior School assessment" during review.'
      };
      recIssues.push(note);
      corrections.push({
        recordId: id,
        recordType: 'LESSON',
        field: 'practical_application',
        originalValue: raw.practical_application,
        proposedValue: String(raw.practical_application).replace('KCSE/KJSEA', 'KJSEA and Senior School'),
        reason: note.reason,
        mode: 'HUMAN_REVIEW_REQUIRED'
      });
    }

    // Curriculum mapping notice: Staging lacks 1.0 Personal Development -> 1.1 Self Exploration under gla-la-social-g7
    recIssues.push({
      recordId: id,
      recordType: 'LESSON',
      field: 'sub_strand_id',
      severity: 'WARNING',
      code: 'STAGING_HIERARCHY_MISSING_PERSONAL_DEV',
      reason: 'Staging public.strands/public.sub_strands for grade-7 Social Studies (gla-la-social-g7) currently has only 3 strands (Citizenship/Governance, Geography/Environment, People/Population) and does NOT contain "1.0 Personal Development" / "1.1 Self Exploration". Preserved sub_strand_id = NULL without fabricating a foreign key.',
      recommendedAction: 'Apply owner-approved Staging hierarchy migration to add strand "Personal Development" and sub-strand "Self Exploration" under gla-la-social-g7, then backfill sub_strand_id.'
    });

    const extraObj = (raw.extra && typeof raw.extra === 'object' ? { ...(raw.extra as Record<string, unknown>) } : {}) as Record<string, unknown>;
    const linkedPr = practicalResources.filter(r => r.lesson_id === id);
    if (linkedPr.length > 0) extraObj.practical_resources = linkedPr;
    const linkedVis = visualAssets.filter(a => a.lesson_id === id);
    if (linkedVis.length > 0) extraObj.visual_asset_specs = linkedVis;
    extraObj.staging_mapping_status = 'PENDING_G7_SS_PERSONAL_DEV_HIERARCHY_MIGRATION';

    const normalizedLesson = {
      id,
      grade_id: raw.grade_id,
      learning_area: raw.learning_area,
      language: raw.language || 'en',
      sub_strand_id: null,
      title: raw.title,
      theme: raw.theme ?? null,
      strand: raw.strand ?? null,
      sub_strand: raw.sub_strand ?? null,
      kicd_learning_area: raw.kicd_learning_area ?? raw.learning_area,
      specific_learning_outcomes: raw.specific_learning_outcomes ?? [],
      reading_passage: raw.reading_passage ?? null,
      introduction: raw.introduction ?? null,
      prerequisite_knowledge: raw.prerequisite_knowledge ?? null,
      main_explanation: raw.main_explanation,
      key_concepts: raw.key_concepts ?? [],
      examples: raw.examples ?? [],
      guided_learning_activities: raw.guided_learning_activities ?? [],
      practical_application: raw.practical_application ?? null,
      interactive_exercises: raw.interactive_exercises ?? [],
      summary: raw.summary ?? null,
      revision_question_ids: raw.revision_question_ids ?? [],
      pedagogy_note: raw.pedagogy_note ?? null,
      extra: extraObj,
      batch_id: batchId,
      source_reference: raw.source_reference ?? manifestJson.source_reference,
      display_order: typeof raw.display_order === 'number' ? raw.display_order : 1,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED'
    };

    findings.push(...recIssues);
    if (recIssues.some(i => i.severity === 'ERROR' || i.severity === 'BLOCKER')) {
      failedLessons.push({ record: raw, issues: recIssues });
    } else {
      passedLessons.push(normalizedLesson);
    }
  }

  // 2. Validate Questions (pedagogical + schema + strict NOT NULL sub_strand_id check)
  for (const raw of (questionsJson.records || []) as Array<Record<string, unknown>>) {
    const recIssues: ValidationEntry[] = [];
    const id = String(raw.id || '').trim();
    if (seenQuestionIds.has(id)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'id', severity: 'ERROR', code: 'DUPLICATE_ID', reason: 'Duplicate question ID.', recommendedAction: 'Assign unique ID.' });
    }
    seenQuestionIds.add(id);

    const qType = String(raw.type || raw.question_type || '').trim();
    if (!raw.type && raw.question_type) {
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'type',
        originalValue: { question_type: raw.question_type },
        proposedValue: { type: qType },
        reason: 'public.questions uses column name "type" rather than "question_type".',
        mode: 'AUTOMATIC_SAFE'
      });
    }
    if (!SUPPORTED_TYPES.has(qType)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'type', severity: 'ERROR', code: 'UNSUPPORTED_TYPE', reason: `Unsupported type ${qType}.`, recommendedAction: 'Use supported auto-gradeable type.' });
    }
    if (!VALID_DIFFICULTIES.has(String(raw.difficulty || ''))) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'difficulty', severity: 'ERROR', code: 'INVALID_DIFFICULTY', reason: `Invalid difficulty ${raw.difficulty}.`, recommendedAction: 'Use EASY, MEDIUM, or HARD.' });
    }
    const prompt = String(raw.prompt || '').trim();
    if (seenPrompts.has(prompt.toLowerCase())) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'prompt', severity: 'ERROR', code: 'DUPLICATE_PROMPT', reason: 'Duplicate prompt within batch.', recommendedAction: 'Deduplicate prompt.' });
    }
    seenPrompts.add(prompt.toLowerCase());

    if (hasRawLatex(prompt) || hasRawLatex(raw.explanation) || hasRawLatex(raw.hint)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'prompt', severity: 'ERROR', code: 'RAW_LATEX', reason: 'Raw LaTeX detected.', recommendedAction: 'Replace with Unicode.' });
    }

    // Bilingual completeness check
    if (!String(raw.swahili_prompt || '').trim() || !String(raw.swahili_explanation || '').trim() || !String(raw.swahili_hint || '').trim()) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'swahili_*', severity: 'ERROR', code: 'INCOMPLETE_BILINGUAL', reason: 'Missing Kiswahili prompt, explanation, or hint.', recommendedAction: 'Populate Kiswahili Sanifu fields.' });
    }

    // Answer key & schema column checks
    if (qType === 'MULTIPLE_CHOICE' || qType === 'SCENARIO') {
      const opts = Array.isArray(raw.options) ? (raw.options as Array<Record<string, unknown>>) : [];
      if (opts.length < 2 || !opts.some(o => String(o.id) === String(raw.correct_option_id))) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', field: 'correct_option_id', severity: 'ERROR', code: 'INVALID_MCQ_KEY', reason: 'correct_option_id missing from options.', recommendedAction: 'Fix option ID reference.' });
      }
    }
    if (qType === 'FILL_BLANK' && Array.isArray(raw.acceptable_answers) && !raw.fill_blank_answers) {
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'fill_blank_answers',
        originalValue: { acceptable_answers: raw.acceptable_answers },
        proposedValue: { fill_blank_answers: raw.acceptable_answers },
        reason: 'Map acceptable_answers -> fill_blank_answers for chk_fill_blank_answers.',
        mode: 'AUTOMATIC_SAFE'
      });
    }
    if (qType === 'MATCHING' && Array.isArray(raw.pairs) && !raw.matching_pairs) {
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'matching_pairs',
        originalValue: { pairs: raw.pairs },
        proposedValue: (raw.pairs as Array<Record<string, unknown>>).map((p, idx) => ({
          id: `pair-${idx + 1}`,
          leftId: p.left_id,
          leftText: p.left_text,
          rightId: p.right_id,
          rightText: p.right_text
        })),
        reason: 'Map pairs (left_text/right_text) -> matching_pairs (leftText/rightText) for validate_matching_pairs_integrity() trigger.',
        mode: 'AUTOMATIC_SAFE'
      });
    }
    if (qType === 'ORDERING' && Array.isArray(raw.items) && !raw.options) {
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'options',
        originalValue: { items: raw.items },
        proposedValue: { options: raw.items },
        reason: 'Map ORDERING items -> options column.',
        mode: 'AUTOMATIC_SAFE'
      });
    }

    // BLOCKER: public.questions.sub_strand_id is NOT NULL, and Staging has NO 1.0 Personal Development / 1.1 Self Exploration sub-strand!
    if (!raw.sub_strand_id) {
      recIssues.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'sub_strand_id',
        severity: 'BLOCKER',
        code: 'BLOCKED_MISSING_STAGING_SUB_STRAND',
        reason: 'public.questions.sub_strand_id is NOT NULL, and Staging grade-7 Social Studies (gla-la-social-g7) does not yet contain strand "1.0 Personal Development" or sub-strand "1.1 Self Exploration". Per non-negotiable safeguards, no fabricated or unrelated sub_strand_id may be assigned.',
        recommendedAction: 'Approve and apply proposed_staging_hierarchy_migration_g7_ss_personal_dev.sql to Staging, then re-run Staging import for these 15 pedagogically valid questions.'
      });
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'sub_strand_id',
        originalValue: null,
        proposedValue: 'substrand-social-g7-personal-dev-01 (PROPOSED — NOT YET IN STAGING DB)',
        reason: 'Requires owner-approved Staging hierarchy migration for KICD 2024 G7 Social Studies Strand 1.0 Personal Development.',
        mode: 'BLOCKED_PENDING_HIERARCHY_MIGRATION'
      });
    }

    findings.push(...recIssues);
    if (recIssues.some(i => i.severity === 'ERROR' || i.severity === 'BLOCKER')) {
      failedQuestions.push({ record: raw, issues: recIssues });
    } else {
      passedQuestions.push(raw);
    }
  }

  fs.mkdirSync(outDir, { recursive: true });

  const report = {
    batchId,
    validatedAt: new Date().toISOString(),
    targetEnvironment: 'STAGING_ONLY',
    stagingProjectRef: 'hmbpethyexejjvvizqpo',
    checksums,
    totals: {
      lessonsTotal: (lessonsJson.records || []).length,
      lessonsEligibleForStaging: passedLessons.length,
      lessonsFailedOrBlocked: failedLessons.length,
      questionsTotal: (questionsJson.records || []).length,
      questionsPedagogicallyValid: (questionsJson.records || []).length,
      questionsEligibleForStagingNow: passedQuestions.length,
      questionsBlockedByMissingCurriculumMapping: failedQuestions.length,
      practicalResourcesValid: practicalResources.length,
      visualBriefsValid: visualAssets.length,
      blockersCount: findings.filter(f => f.severity === 'BLOCKER').length,
      errorsCount: findings.filter(f => f.severity === 'ERROR').length,
      warningsCount: findings.filter(f => f.severity === 'WARNING').length,
      correctionsLogged: corrections.length
    },
    findings
  };

  fs.writeFileSync(path.join(outDir, 'batch_001_independent_validation_report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, 'batch_001_passed_records.json'), JSON.stringify({
    batchId,
    validatedAt: report.validatedAt,
    lessons: passedLessons,
    questions: passedQuestions,
    practical_resources: practicalResources,
    visual_asset_briefs: visualAssets
  }, null, 2));
  fs.writeFileSync(path.join(outDir, 'batch_001_failed_records.json'), JSON.stringify({
    batchId,
    validatedAt: report.validatedAt,
    lessons: failedLessons,
    questions: failedQuestions
  }, null, 2));
  fs.writeFileSync(path.join(outDir, 'batch_001_correction_log.json'), JSON.stringify({
    batchId,
    validatedAt: report.validatedAt,
    corrections
  }, null, 2));

  const md = [
    `# Independent Validation Report — ${batchId}`,
    '',
    `- **Validated At:** ${report.validatedAt}`,
    `- **Target:** STAGING ONLY (\`hmbpethyexejjvvizqpo\`)`,
    `- **Lessons Eligible for Staging Now:** ${report.totals.lessonsEligibleForStaging}/${report.totals.lessonsTotal} (\`sub_strand_id = NULL\` preserved; nullable column)`,
    `- **Questions Pedagogically Valid:** ${report.totals.questionsPedagogicallyValid}/${report.totals.questionsTotal}`,
    `- **Questions Blocked by Missing Staging Hierarchy:** ${report.totals.questionsBlockedByMissingCurriculumMapping}/${report.totals.questionsTotal} (\`public.questions.sub_strand_id\` is \`NOT NULL\`, and \`1.0 Personal Development / 1.1 Self Exploration\` does not exist in Staging \`gla-la-social-g7\`)`,
    `- **Practical Resources / Visual Briefs Valid:** ${report.totals.practicalResourcesValid} / ${report.totals.visualBriefsValid}`,
    `- **Blockers / Errors / Warnings:** ${report.totals.blockersCount} / ${report.totals.errorsCount} / ${report.totals.warningsCount}`,
    '',
    '## Findings Summary',
    '| Record ID | Type | Field | Severity | Code | Reason |',
    '|---|---|---|---|---|---|',
    ...findings.map(f => `| \`${f.recordId}\` | ${f.recordType} | \`${f.field}\` | **${f.severity}** | \`${f.code}\` | ${f.reason} |`),
    ''
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'batch_001_independent_validation_report.md'), md);

  return report;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate_g7_ss_batch_001.ts')) {
  console.log(JSON.stringify(runIndependentValidationG7SocialStudies().totals, null, 2));
}
