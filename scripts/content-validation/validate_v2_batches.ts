import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface ValidationIssue {
  batchId: string;
  recordId: string;
  recordType: 'LESSON' | 'QUESTION' | 'PRACTICAL_RESOURCE' | 'VISUAL_BRIEF' | 'BATCH';
  field: string;
  severity: 'BLOCKER' | 'ERROR' | 'WARNING';
  code: string;
  message: string;
  recommendedAction: string;
}

export interface SchemaNormalization {
  batchId: string;
  recordId: string;
  recordType: 'LESSON' | 'QUESTION';
  field: string;
  originalValue: unknown;
  normalizedValue: unknown;
  reason: string;
  mode: 'AUTOMATIC_SAFE' | 'HUMAN_REVIEW_REQUIRED' | 'BLOCKED_MISSING_HIERARCHY';
}

export interface BatchValidationOutput {
  batchId: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrands: string[];
  validatedAt: string;
  stagingProjectRef: string;
  checksums: Record<string, string>;
  totals: {
    lessonsTotal: number;
    lessonsEligibleForStaging: number;
    lessonsFailed: number;
    questionsTotal: number;
    questionsPedagogicallyValid: number;
    questionsEligibleForStaging: number;
    questionsBlockedMapping: number;
    questionsFailedContent: number;
    practicalResourcesValid: number;
    visualBriefsValid: number;
    blockers: number;
    errors: number;
    warnings: number;
    normalizations: number;
  };
  passed: {
    lessons: Record<string, unknown>[];
    questions: Record<string, unknown>[];
    practicalResources: Record<string, unknown>[];
    visualBriefs: Record<string, unknown>[];
  };
  failed: {
    lessons: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }>;
    questions: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }>;
  };
  normalizations: SchemaNormalization[];
  issues: ValidationIssue[];
}

export const SUPPORTED_QUESTION_TYPES = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'FILL_BLANK',
  'NUMBER_ENTRY',
  'MATCHING',
  'ORDERING',
  'SCENARIO'
]);

export const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
export const VALID_GRADES = new Set([
  'grade-1', 'grade-2', 'grade-3', 'grade-4', 'grade-5',
  'grade-6', 'grade-7', 'grade-8', 'grade-9'
]);

/**
 * Strictly verified Staging (hmbpethyexejjvvizqpo) sub_strand_id mappings.
 * Unmapped KICD 2024 rationalised strands (e.g. G7 Social Studies 1.0 Personal Development,
 * G1 CRE, G9 CAS Foundations if absent) are intentionally omitted so they remain NULL on
 * lessons and BLOCKED on NOT NULL questions until an owner-approved Staging migration adds them.
 */
export const VERIFIED_STAGING_SUB_STRAND_MAP: Record<string, string> = {
  'grade-7|Integrated Science|1.1 Introduction to Integrated Science': 'substrand-int-sci-g7-scientific-investigation-01',
  'grade-7|Integrated Science|1.2 Laboratory Safety': 'substrand-int-sci-g7-scientific-investigation-01'
};

function sha256(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function hasRawLatex(value: unknown): boolean {
  return typeof value === 'string' && /\$[^$]+\$|\\frac|\\sqrt|\\times|\\div/.test(value);
}

export function validateSingleV2Batch(
  rawDir: string,
  outDir: string,
  globalSeenPrompts: Set<string>,
  globalSeenIds: Set<string>,
  subStrandMap: Record<string, string> = VERIFIED_STAGING_SUB_STRAND_MAP
): BatchValidationOutput {
  const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.json')).sort();
  const findBySuffix = (suffix: string) => {
    const f = files.find(name => name.endsWith(suffix));
    if (!f) throw new Error(`Missing required artifact ending in "${suffix}" in ${rawDir}`);
    return path.join(rawDir, f);
  };

  const checksums: Record<string, string> = {};
  for (const f of files) checksums[f] = sha256(path.join(rawDir, f));

  const manifest = JSON.parse(fs.readFileSync(findBySuffix('_import_manifest.json'), 'utf8'));
  const lessonsDoc = JSON.parse(fs.readFileSync(findBySuffix('_lessons.json'), 'utf8'));
  const questionsDoc = JSON.parse(fs.readFileSync(findBySuffix('_questions.json'), 'utf8'));
  const practicalDoc = JSON.parse(fs.readFileSync(findBySuffix('_practical_resources.json'), 'utf8'));
  const visualDoc = JSON.parse(fs.readFileSync(findBySuffix('_visual_asset_brief.json'), 'utf8'));

  const batchId = String(manifest.batch_id || lessonsDoc.batch_id);
  const gradeId = String(manifest.grade || 'unknown');
  const learningArea = String(manifest.learning_area || 'unknown');
  const strand = String(manifest.strand || 'unknown');
  const subStrands: string[] = Array.isArray(manifest.sub_strands) ? manifest.sub_strands : [];

  const issues: ValidationIssue[] = [];
  const normalizations: SchemaNormalization[] = [];
  const passedLessons: Record<string, unknown>[] = [];
  const failedLessons: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }> = [];
  const passedQuestions: Record<string, unknown>[] = [];
  const failedQuestions: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }> = [];

  const practicalResources: Record<string, unknown>[] = Array.isArray(practicalDoc.resources) ? practicalDoc.resources : [];
  const visualBriefs: Record<string, unknown>[] = Array.isArray(visualDoc.assets) ? visualDoc.assets : [];

  // Validate lessons
  for (const raw of (lessonsDoc.records || []) as Array<Record<string, unknown>>) {
    const recIssues: ValidationIssue[] = [];
    const id = String(raw.id || '').trim();
    const gId = String(raw.grade_id || '').trim();
    const la = String(raw.learning_area || '').trim();
    const ss = String(raw.sub_strand || '').trim();

    if (!id) recIssues.push({ batchId, recordId: 'UNKNOWN', recordType: 'LESSON', field: 'id', severity: 'ERROR', code: 'MISSING_ID', message: 'Lesson id required.', recommendedAction: 'Add unique id.' });
    if (globalSeenIds.has(id)) recIssues.push({ batchId, recordId: id, recordType: 'LESSON', field: 'id', severity: 'ERROR', code: 'DUPLICATE_ID', message: `Duplicate lesson id across batches: ${id}`, recommendedAction: 'Assign unique id.' });
    globalSeenIds.add(id);

    if (!VALID_GRADES.has(gId)) recIssues.push({ batchId, recordId: id, recordType: 'LESSON', field: 'grade_id', severity: 'ERROR', code: 'INVALID_GRADE', message: `Invalid grade_id: ${gId}`, recommendedAction: 'Use grade-1..grade-9.' });
    if (raw.content_status !== 'DRAFT' || raw.verification_status !== 'UNVERIFIED') {
      recIssues.push({ batchId, recordId: id, recordType: 'LESSON', field: 'content_status', severity: 'ERROR', code: 'INVALID_INITIAL_STATUS', message: 'Lesson must be DRAFT + UNVERIFIED.', recommendedAction: 'Reset status fields.' });
    }
    const expl = String(raw.main_explanation || '').trim();
    if (expl.length < 350) recIssues.push({ batchId, recordId: id, recordType: 'LESSON', field: 'main_explanation', severity: 'ERROR', code: 'SHALLOW_EXPLANATION', message: `Explanation too short (${expl.length} chars).`, recommendedAction: 'Expand explanation.' });
    if (hasRawLatex(expl) || hasRawLatex(raw.introduction)) recIssues.push({ batchId, recordId: id, recordType: 'LESSON', field: 'main_explanation', severity: 'ERROR', code: 'RAW_LATEX', message: 'Raw LaTeX detected.', recommendedAction: 'Use Unicode notation.' });

    let resolvedSubStrandId: string | null = raw.sub_strand_id ? String(raw.sub_strand_id) : null;
    const mapKey = `${gId}|${la}|${ss}`;
    if (!resolvedSubStrandId && subStrandMap[mapKey]) {
      resolvedSubStrandId = subStrandMap[mapKey];
      normalizations.push({
        batchId, recordId: id, recordType: 'LESSON', field: 'sub_strand_id',
        originalValue: null, normalizedValue: resolvedSubStrandId,
        reason: `Resolved to verified Staging sub_strand_id for "${mapKey}".`,
        mode: 'AUTOMATIC_SAFE'
      });
    } else if (!resolvedSubStrandId) {
      recIssues.push({
        batchId, recordId: id, recordType: 'LESSON', field: 'sub_strand_id', severity: 'WARNING',
        code: 'STAGING_SUB_STRAND_UNMAPPED',
        message: `No verified Staging sub_strand_id exists for "${mapKey}". Preserved NULL (public.lessons.sub_strand_id is nullable).`,
        recommendedAction: 'Approve Staging hierarchy migration for this KICD 2024 strand/sub-strand, then backfill sub_strand_id.'
      });
    }

    const extraObj = (raw.extra && typeof raw.extra === 'object' ? { ...(raw.extra as Record<string, unknown>) } : {}) as Record<string, unknown>;
    const linkedPr = practicalResources.filter(r => r.lesson_id === id);
    if (linkedPr.length > 0) extraObj.practical_resources = linkedPr;
    const linkedVis = visualBriefs.filter(a => a.lesson_id === id);
    if (linkedVis.length > 0) extraObj.visual_asset_specs = linkedVis;

    const normalized = {
      id,
      grade_id: gId,
      learning_area: la,
      language: String(raw.language || 'en'),
      sub_strand_id: resolvedSubStrandId,
      title: String(raw.title || '').trim(),
      theme: raw.theme ?? null,
      strand: raw.strand ?? null,
      sub_strand: ss || null,
      kicd_learning_area: raw.kicd_learning_area ?? la,
      specific_learning_outcomes: raw.specific_learning_outcomes ?? [],
      reading_passage: raw.reading_passage ?? null,
      introduction: raw.introduction ?? null,
      prerequisite_knowledge: raw.prerequisite_knowledge ?? null,
      main_explanation: expl,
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
      source_reference: raw.source_reference ?? manifest.source_reference ?? null,
      display_order: typeof raw.display_order === 'number' ? raw.display_order : 1,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED'
    };

    issues.push(...recIssues);
    if (recIssues.some(i => i.severity === 'ERROR' || i.severity === 'BLOCKER')) {
      failedLessons.push({ record: raw, issues: recIssues });
    } else {
      passedLessons.push(normalized);
    }
  }

  // Validate questions
  let questionsPedagogicallyValid = 0;
  let questionsBlockedMapping = 0;
  let questionsFailedContent = 0;

  for (const raw of (questionsDoc.records || []) as Array<Record<string, unknown>>) {
    const recIssues: ValidationIssue[] = [];
    const id = String(raw.id || '').trim();
    const gId = String(raw.grade_id || '').trim();
    const la = String(raw.learning_area || '').trim();
    const ss = String(raw.sub_strand || '').trim();

    if (!id) recIssues.push({ batchId, recordId: 'UNKNOWN', recordType: 'QUESTION', field: 'id', severity: 'ERROR', code: 'MISSING_ID', message: 'Question id required.', recommendedAction: 'Add unique id.' });
    if (globalSeenIds.has(id)) recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'id', severity: 'ERROR', code: 'DUPLICATE_ID', message: `Duplicate question id: ${id}`, recommendedAction: 'Assign unique id.' });
    globalSeenIds.add(id);

    const qType = String(raw.type || raw.question_type || '').trim();
    if (!raw.type && raw.question_type) {
      normalizations.push({
        batchId, recordId: id, recordType: 'QUESTION', field: 'type',
        originalValue: { question_type: raw.question_type }, normalizedValue: { type: qType },
        reason: 'Map question_type -> public.questions.type.',
        mode: 'AUTOMATIC_SAFE'
      });
    }
    if (!SUPPORTED_QUESTION_TYPES.has(qType)) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'type', severity: 'ERROR', code: 'UNSUPPORTED_TYPE', message: `Unsupported question type: ${qType}`, recommendedAction: 'Use supported type.' });
    }
    const diff = String(raw.difficulty || '').trim();
    if (!VALID_DIFFICULTIES.has(diff)) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'difficulty', severity: 'ERROR', code: 'INVALID_DIFFICULTY', message: `Invalid difficulty: ${diff}`, recommendedAction: 'Use EASY/MEDIUM/HARD.' });
    }
    const prompt = String(raw.prompt || '').trim();
    if (!prompt) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'prompt', severity: 'ERROR', code: 'EMPTY_PROMPT', message: 'Empty prompt.', recommendedAction: 'Provide prompt.' });
    } else if (globalSeenPrompts.has(prompt.toLowerCase())) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'prompt', severity: 'ERROR', code: 'DUPLICATE_PROMPT', message: `Duplicate prompt across batches: ${prompt.slice(0, 60)}`, recommendedAction: 'Deduplicate prompt.' });
    } else {
      globalSeenPrompts.add(prompt.toLowerCase());
    }

    if (hasRawLatex(prompt) || hasRawLatex(raw.explanation) || hasRawLatex(raw.hint)) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'prompt', severity: 'ERROR', code: 'RAW_LATEX', message: 'Raw LaTeX detected.', recommendedAction: 'Replace with Unicode.' });
    }
    if (!String(raw.swahili_prompt || '').trim() || !String(raw.swahili_explanation || '').trim() || !String(raw.swahili_hint || '').trim()) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'swahili_*', severity: 'ERROR', code: 'INCOMPLETE_BILINGUAL', message: 'Missing Kiswahili prompt/explanation/hint.', recommendedAction: 'Populate Kiswahili Sanifu fields.' });
    }
    if (raw.content_status !== 'DRAFT' || raw.verification_status !== 'UNVERIFIED') {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'content_status', severity: 'ERROR', code: 'INVALID_STATUS', message: 'Must start as DRAFT/UNVERIFIED.', recommendedAction: 'Reset status.' });
    }

    let options: Array<Record<string, unknown>> = Array.isArray(raw.options) ? (raw.options as Array<Record<string, unknown>>) : [];
    const correctOptionId = raw.correct_option_id ? String(raw.correct_option_id).trim() : null;
    const correctBoolean = typeof raw.correct_boolean === 'boolean' ? raw.correct_boolean : null;
    let fillBlankAnswers: string[] = Array.isArray(raw.fill_blank_answers) ? (raw.fill_blank_answers as string[]) : [];
    let matchingPairs: Array<Record<string, unknown>> = Array.isArray(raw.matching_pairs) ? (raw.matching_pairs as Array<Record<string, unknown>>) : [];
    const correctOrderIds: string[] = Array.isArray(raw.correct_order_ids) ? (raw.correct_order_ids as string[]) : [];

    if ((qType === 'MULTIPLE_CHOICE' || qType === 'SCENARIO') && (options.length < 2 || !options.some(o => String(o.id) === correctOptionId))) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'correct_option_id', severity: 'ERROR', code: 'INVALID_MCQ_KEY', message: 'correct_option_id not in options.', recommendedAction: 'Fix option reference.' });
    }
    if (qType === 'TRUE_FALSE' && correctBoolean === null) {
      recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'correct_boolean', severity: 'ERROR', code: 'MISSING_BOOLEAN', message: 'Missing boolean.', recommendedAction: 'Set true/false.' });
    }
    if (qType === 'FILL_BLANK') {
      if (fillBlankAnswers.length === 0 && Array.isArray(raw.acceptable_answers)) {
        fillBlankAnswers = (raw.acceptable_answers as string[]).map(s => String(s).trim()).filter(Boolean);
        normalizations.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'fill_blank_answers', originalValue: raw.acceptable_answers, normalizedValue: fillBlankAnswers, reason: 'Map acceptable_answers -> fill_blank_answers.', mode: 'AUTOMATIC_SAFE' });
      }
      if (fillBlankAnswers.length < 1) recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'fill_blank_answers', severity: 'ERROR', code: 'EMPTY_FILL_BLANK', message: 'Empty fill_blank_answers.', recommendedAction: 'Add answers.' });
    }
    if (qType === 'MATCHING') {
      if (matchingPairs.length === 0 && Array.isArray(raw.pairs)) {
        matchingPairs = (raw.pairs as Array<Record<string, unknown>>).map((p, idx) => ({
          id: String(p.id || `pair-${idx + 1}`),
          leftId: String(p.left_id || p.leftId || `l${idx + 1}`),
          leftText: String(p.left_text || p.leftText || p.left || '').trim(),
          rightId: String(p.right_id || p.rightId || `r${idx + 1}`),
          rightText: String(p.right_text || p.rightText || p.right || '').trim()
        }));
        normalizations.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'matching_pairs', originalValue: raw.pairs, normalizedValue: matchingPairs, reason: 'Map pairs -> camelCase matching_pairs for DB trigger.', mode: 'AUTOMATIC_SAFE' });
      }
      if (matchingPairs.length < 2 || matchingPairs.some(p => !String(p.leftText || '').trim() || !String(p.rightText || '').trim())) {
        recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'matching_pairs', severity: 'ERROR', code: 'INVALID_MATCHING', message: 'Invalid matching_pairs.', recommendedAction: 'Fix pairs.' });
      }
    }
    if (qType === 'ORDERING') {
      if (options.length === 0 && Array.isArray(raw.items)) {
        options = (raw.items as Array<Record<string, unknown>>).map(it => ({ id: String(it.id || '').trim(), text: String(it.text || '').trim() }));
        normalizations.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'options', originalValue: raw.items, normalizedValue: options, reason: 'Map ORDERING items -> options.', mode: 'AUTOMATIC_SAFE' });
      }
      const optIds = new Set(options.map(o => String(o.id)));
      if (correctOrderIds.length < 2 || correctOrderIds.length !== options.length || !correctOrderIds.every(oid => optIds.has(oid))) {
        recIssues.push({ batchId, recordId: id, recordType: 'QUESTION', field: 'correct_order_ids', severity: 'ERROR', code: 'INVALID_ORDERING', message: 'Invalid ordering sequence.', recommendedAction: 'Fix correct_order_ids.' });
      }
    }

    const hasContentError = recIssues.some(i => i.severity === 'ERROR');
    if (!hasContentError) questionsPedagogicallyValid++;
    else questionsFailedContent++;

    // Curriculum sub_strand_id resolution (NOT NULL on public.questions)
    let resolvedSubStrandId: string | null = raw.sub_strand_id ? String(raw.sub_strand_id) : null;
    const mapKey = `${gId}|${la}|${ss}`;
    if (!resolvedSubStrandId && subStrandMap[mapKey]) {
      resolvedSubStrandId = subStrandMap[mapKey];
      normalizations.push({
        batchId, recordId: id, recordType: 'QUESTION', field: 'sub_strand_id',
        originalValue: null, normalizedValue: resolvedSubStrandId,
        reason: `Resolved NOT NULL sub_strand_id to verified Staging record for "${mapKey}".`,
        mode: 'AUTOMATIC_SAFE'
      });
    } else if (!resolvedSubStrandId) {
      questionsBlockedMapping++;
      recIssues.push({
        batchId, recordId: id, recordType: 'QUESTION', field: 'sub_strand_id', severity: 'BLOCKER',
        code: 'BLOCKED_MISSING_STAGING_SUB_STRAND',
        message: `public.questions.sub_strand_id is NOT NULL and Staging has no verified sub_strand for "${mapKey}".`,
        recommendedAction: 'Approve Staging hierarchy migration adding this KICD 2024 strand/sub-strand, then re-import.'
      });
      normalizations.push({
        batchId, recordId: id, recordType: 'QUESTION', field: 'sub_strand_id',
        originalValue: null, normalizedValue: null,
        reason: `Blocked pending Staging hierarchy migration for "${mapKey}".`,
        mode: 'BLOCKED_MISSING_HIERARCHY'
      });
    }

    const normalizedQ = {
      id,
      grade_id: gId,
      sub_strand_id: resolvedSubStrandId,
      type: qType,
      prompt,
      swahili_prompt: raw.swahili_prompt ?? null,
      story_scenario: raw.story_scenario ?? null,
      swahili_story_scenario: raw.swahili_story_scenario ?? null,
      difficulty: diff,
      options,
      correct_option_id: correctOptionId,
      correct_boolean: correctBoolean,
      matching_pairs: matchingPairs,
      correct_order_ids: correctOrderIds,
      fill_blank_answers: fillBlankAnswers,
      blank_template: qType === 'FILL_BLANK' ? prompt : null,
      explanation: String(raw.explanation || '').trim(),
      swahili_explanation: raw.swahili_explanation ?? null,
      hint: String(raw.hint || '').trim(),
      swahili_hint: raw.swahili_hint ?? null,
      points: typeof raw.points === 'number' ? raw.points : 10,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED',
      review_status: 'REVIEW',
      source_reference: raw.source_reference ?? manifest.source_reference ?? null,
      metadata: {
        batch_id: batchId,
        learning_area: la,
        strand: raw.strand ?? strand,
        sub_strand: ss,
        normalized_by: 'scripts/content-validation/validate_v2_batches.ts'
      }
    };

    issues.push(...recIssues);
    if (recIssues.some(i => i.severity === 'ERROR' || i.severity === 'BLOCKER')) {
      failedQuestions.push({ record: raw, issues: recIssues });
    } else {
      passedQuestions.push(normalizedQ);
    }
  }

  const out: BatchValidationOutput = {
    batchId,
    gradeId,
    learningArea,
    strand,
    subStrands,
    validatedAt: new Date().toISOString(),
    stagingProjectRef: 'hmbpethyexejjvvizqpo',
    checksums,
    totals: {
      lessonsTotal: (lessonsDoc.records || []).length,
      lessonsEligibleForStaging: passedLessons.length,
      lessonsFailed: failedLessons.length,
      questionsTotal: (questionsDoc.records || []).length,
      questionsPedagogicallyValid,
      questionsEligibleForStaging: passedQuestions.length,
      questionsBlockedMapping,
      questionsFailedContent,
      practicalResourcesValid: practicalResources.length,
      visualBriefsValid: visualBriefs.length,
      blockers: issues.filter(i => i.severity === 'BLOCKER').length,
      errors: issues.filter(i => i.severity === 'ERROR').length,
      warnings: issues.filter(i => i.severity === 'WARNING').length,
      normalizations: normalizations.length
    },
    passed: { lessons: passedLessons, questions: passedQuestions, practicalResources, visualBriefs },
    failed: { lessons: failedLessons, questions: failedQuestions },
    normalizations,
    issues
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${batchId}_validation.json`), JSON.stringify({
    batchId: out.batchId, gradeId: out.gradeId, learningArea: out.learningArea, strand: out.strand,
    subStrands: out.subStrands, validatedAt: out.validatedAt, stagingProjectRef: out.stagingProjectRef,
    checksums: out.checksums, totals: out.totals, normalizations: out.normalizations, issues: out.issues
  }, null, 2));
  fs.writeFileSync(path.join(outDir, `${batchId}_passed.json`), JSON.stringify({ batchId, ...out.passed }, null, 2));
  fs.writeFileSync(path.join(outDir, `${batchId}_failed.json`), JSON.stringify({ batchId, ...out.failed }, null, 2));

  const md = [
    `# Validation Report — ${batchId}`,
    `- **Grade / Subject / Strand:** ${gradeId} · ${learningArea} · ${strand}`,
    `- **Lessons Eligible for Staging:** ${out.totals.lessonsEligibleForStaging}/${out.totals.lessonsTotal}`,
    `- **Questions Pedagogically Valid:** ${out.totals.questionsPedagogicallyValid}/${out.totals.questionsTotal}`,
    `- **Questions Eligible for Staging Now:** ${out.totals.questionsEligibleForStaging}/${out.totals.questionsTotal} (${out.totals.questionsBlockedMapping} blocked by missing Staging sub_strand)`,
    `- **Blockers / Errors / Warnings:** ${out.totals.blockers} / ${out.totals.errors} / ${out.totals.warnings}`,
    ''
  ].join('\n');
  fs.writeFileSync(path.join(outDir, `${batchId}_validation.md`), md);

  return out;
}

export function validateAllV2Batches(
  batchesRoot = path.resolve(process.cwd(), 'content/batches'),
  outDir = path.resolve(process.cwd(), 'reports/wave-1/validation')
): BatchValidationOutput[] {
  const dirs = fs.readdirSync(batchesRoot, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(batchesRoot, d.name, 'raw')))
    .map(d => path.join(batchesRoot, d.name, 'raw'))
    .sort();

  const globalSeenPrompts = new Set<string>();
  const globalSeenIds = new Set<string>();
  const results: BatchValidationOutput[] = [];

  for (const rawDir of dirs) {
    results.push(validateSingleV2Batch(rawDir, outDir, globalSeenPrompts, globalSeenIds));
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate_v2_batches.ts')) {
  const results = validateAllV2Batches();
  console.log(JSON.stringify(results.map(r => ({ batchId: r.batchId, totals: r.totals })), null, 2));
}
