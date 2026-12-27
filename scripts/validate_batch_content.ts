import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface CorrectionRecord {
  recordId: string;
  recordType: 'LESSON' | 'QUESTION';
  field: string;
  originalValue: unknown;
  correctedValue: unknown;
  reason: string;
  mode: 'AUTOMATIC' | 'HUMAN_REVIEW_REQUIRED';
}

export interface ValidationIssue {
  recordId: string;
  recordType: 'LESSON' | 'QUESTION' | 'BATCH';
  severity: 'ERROR' | 'WARNING';
  code: string;
  message: string;
}

export interface BatchValidationResult {
  batchId: string;
  validatedAt: string;
  sourceDir: string;
  targetEnvironment: 'STAGING_ONLY';
  stagingProjectRef: string;
  summary: {
    totalLessons: number;
    passedLessons: number;
    failedLessons: number;
    totalQuestions: number;
    passedQuestions: number;
    failedQuestions: number;
    correctionCount: number;
    warningCount: number;
    errorCount: number;
    status: 'READY_FOR_STAGING' | 'NEEDS_CORRECTION';
  };
  passed: {
    lessons: Record<string, unknown>[];
    questions: Record<string, unknown>[];
  };
  failed: {
    lessons: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }>;
    questions: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }>;
  };
  corrections: CorrectionRecord[];
  issues: ValidationIssue[];
  checksums: Record<string, string>;
}

const SUPPORTED_QUESTION_TYPES = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'FILL_BLANK',
  'NUMBER_ENTRY',
  'MATCHING',
  'ORDERING',
  'SCENARIO'
]);

const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);
const VALID_GRADES = new Set([
  'grade-1', 'grade-2', 'grade-3', 'grade-4', 'grade-5',
  'grade-6', 'grade-7', 'grade-8', 'grade-9'
]);

// Verified Staging sub_strand_id resolver for known KICD mappings
const VERIFIED_STAGING_SUB_STRAND_MAP: Record<string, string> = {
  'grade-7|Integrated Science|1.1 Introduction to Integrated Science': 'substrand-int-sci-g7-scientific-investigation-01',
  'grade-7|Integrated Science|1.2 Laboratory Safety': 'substrand-int-sci-g7-scientific-investigation-01'
};

function hasRawLatex(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /\$[^$]+\$|\\frac|\\sqrt|\\times|\\div/.test(value);
}

function sha256File(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function validateBatchDirectory(
  rawDir: string,
  outDir: string,
  options?: { subStrandMap?: Record<string, string> }
): BatchValidationResult {
  const subStrandMap = { ...VERIFIED_STAGING_SUB_STRAND_MAP, ...(options?.subStrandMap || {}) };
  const files = fs.readdirSync(rawDir).filter(f => f.endsWith('.json')).sort();
  const findFile = (suffix: string) => {
    const match = files.find(f => f.endsWith(suffix));
    if (!match) throw new Error(`Missing required batch file ending with ${suffix} in ${rawDir}`);
    return path.join(rawDir, match);
  };

  const manifestPath = findFile('_import_manifest.json');
  const lessonsPath = findFile('_lessons.json');
  const questionsPath = findFile('_questions.json');
  const practicalPath = files.find(f => f.endsWith('_practical_resources.json'))
    ? path.join(rawDir, files.find(f => f.endsWith('_practical_resources.json'))!)
    : null;
  const visualPath = files.find(f => f.endsWith('_visual_asset_brief.json'))
    ? path.join(rawDir, files.find(f => f.endsWith('_visual_asset_brief.json'))!)
    : null;

  const checksums: Record<string, string> = {};
  for (const f of files) {
    checksums[f] = sha256File(path.join(rawDir, f));
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const lessonsPayload = JSON.parse(fs.readFileSync(lessonsPath, 'utf8'));
  const questionsPayload = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
  const practicalPayload = practicalPath ? JSON.parse(fs.readFileSync(practicalPath, 'utf8')) : null;
  const visualPayload = visualPath ? JSON.parse(fs.readFileSync(visualPath, 'utf8')) : null;

  const batchId: string = manifest.batch_id || lessonsPayload.batch_id || 'UNKNOWN_BATCH';
  const rawLessons: Record<string, unknown>[] = Array.isArray(lessonsPayload.records) ? lessonsPayload.records : [];
  const rawQuestions: Record<string, unknown>[] = Array.isArray(questionsPayload.records) ? questionsPayload.records : [];

  const corrections: CorrectionRecord[] = [];
  const issues: ValidationIssue[] = [];
  const passedLessons: Record<string, unknown>[] = [];
  const failedLessons: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }> = [];
  const passedQuestions: Record<string, unknown>[] = [];
  const failedQuestions: Array<{ record: Record<string, unknown>; issues: ValidationIssue[] }> = [];

  const seenLessonIds = new Set<string>();
  const seenQuestionIds = new Set<string>();
  const seenPrompts = new Set<string>();

  // 1. Validate & normalize lessons
  for (const raw of rawLessons) {
    const recIssues: ValidationIssue[] = [];
    const id = String(raw.id || '').trim();
    const gradeId = String(raw.grade_id || '').trim();
    const learningArea = String(raw.learning_area || '').trim();
    const subStrand = String(raw.sub_strand || '').trim();

    if (!id) recIssues.push({ recordId: id || 'UNKNOWN', recordType: 'LESSON', severity: 'ERROR', code: 'MISSING_ID', message: 'Lesson id is required.' });
    if (seenLessonIds.has(id)) recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'DUPLICATE_ID', message: `Duplicate lesson id ${id}.` });
    seenLessonIds.add(id);

    if (!VALID_GRADES.has(gradeId)) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'INVALID_GRADE', message: `Invalid grade_id: ${gradeId}` });
    }
    if (!['en', 'sw'].includes(String(raw.language || 'en'))) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'INVALID_LANGUAGE', message: `Invalid language: ${raw.language}` });
    }
    if (String(raw.content_status || '') !== 'DRAFT') {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'STATUS_NOT_DRAFT', message: `Lesson content_status must be DRAFT (got ${raw.content_status}).` });
    }
    if (String(raw.verification_status || '') !== 'UNVERIFIED') {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'VERIFICATION_NOT_UNVERIFIED', message: `Lesson verification_status must be UNVERIFIED (got ${raw.verification_status}).` });
    }

    const mainExpl = String(raw.main_explanation || '').trim();
    if (mainExpl.length < 400) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'SHALLOW_EXPLANATION', message: `Lesson main_explanation too short (${mainExpl.length} chars).` });
    }
    if (hasRawLatex(mainExpl) || hasRawLatex(raw.introduction)) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'RAW_LATEX', message: 'Raw LaTeX detected in lesson content.' });
    }
    if (!Array.isArray(raw.examples) || raw.examples.length < 2) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'INSUFFICIENT_EXAMPLES', message: 'Lesson must include at least 2 worked examples.' });
    }
    if (!Array.isArray(raw.guided_learning_activities) || raw.guided_learning_activities.length < 1) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'MISSING_ACTIVITIES', message: 'Lesson must include guided_learning_activities.' });
    }
    if (!String(raw.summary || '').trim()) {
      recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'MISSING_SUMMARY', message: 'Lesson summary is required.' });
    }

    // Curriculum sub_strand_id resolution
    let resolvedSubStrandId = raw.sub_strand_id ? String(raw.sub_strand_id) : null;
    if (!resolvedSubStrandId) {
      const key = `${gradeId}|${learningArea}|${subStrand}`;
      if (subStrandMap[key]) {
        resolvedSubStrandId = subStrandMap[key];
        corrections.push({
          recordId: id,
          recordType: 'LESSON',
          field: 'sub_strand_id',
          originalValue: null,
          correctedValue: resolvedSubStrandId,
          reason: `Resolved intentional null sub_strand_id to verified Staging public.sub_strands record for "${subStrand}" under strand "Scientific Investigation".`,
          mode: 'AUTOMATIC'
        });
      } else {
        recIssues.push({ recordId: id, recordType: 'LESSON', severity: 'ERROR', code: 'UNMAPPED_SUB_STRAND', message: `Could not resolve sub_strand_id for ${key}.` });
      }
    }

    const extraObj = (raw.extra && typeof raw.extra === 'object' ? { ...(raw.extra as Record<string, unknown>) } : {}) as Record<string, unknown>;
    if (practicalPayload?.resources) {
      const linkedPractical = (practicalPayload.resources as Array<Record<string, unknown>>).filter(r => r.lesson_id === id);
      if (linkedPractical.length > 0) extraObj.practical_resources = linkedPractical;
    }
    if (visualPayload?.assets) {
      const linkedVisuals = (visualPayload.assets as Array<Record<string, unknown>>).filter(a => a.lesson_id === id);
      if (linkedVisuals.length > 0) extraObj.visual_asset_specs = linkedVisuals;
    }
    extraObj.original_kicd_sub_strand = subStrand;

    const normalizedLesson: Record<string, unknown> = {
      id,
      grade_id: gradeId,
      learning_area: learningArea,
      language: String(raw.language || 'en'),
      sub_strand_id: resolvedSubStrandId,
      title: String(raw.title || '').trim(),
      theme: raw.theme ?? null,
      strand: raw.strand ?? null,
      sub_strand: subStrand || null,
      kicd_learning_area: raw.kicd_learning_area ?? learningArea,
      specific_learning_outcomes: raw.specific_learning_outcomes ?? [],
      reading_passage: raw.reading_passage ?? null,
      introduction: raw.introduction ?? null,
      prerequisite_knowledge: raw.prerequisite_knowledge ?? null,
      main_explanation: mainExpl,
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
    if (recIssues.some(i => i.severity === 'ERROR')) {
      failedLessons.push({ record: raw, issues: recIssues });
    } else {
      passedLessons.push(normalizedLesson);
    }
  }

  // 2. Validate & normalize questions
  for (const raw of rawQuestions) {
    const recIssues: ValidationIssue[] = [];
    const id = String(raw.id || '').trim();
    const gradeId = String(raw.grade_id || '').trim();
    const learningArea = String(raw.learning_area || '').trim();
    const strand = String(raw.strand || '').trim();
    const subStrand = String(raw.sub_strand || '').trim();

    if (!id) recIssues.push({ recordId: id || 'UNKNOWN', recordType: 'QUESTION', severity: 'ERROR', code: 'MISSING_ID', message: 'Question id is required.' });
    if (seenQuestionIds.has(id)) recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'DUPLICATE_ID', message: `Duplicate question id ${id}.` });
    seenQuestionIds.add(id);

    // Map question_type -> type
    const qType = String(raw.type || raw.question_type || '').trim();
    if (!raw.type && raw.question_type) {
      corrections.push({
        recordId: id,
        recordType: 'QUESTION',
        field: 'type',
        originalValue: { question_type: raw.question_type },
        correctedValue: { type: qType },
        reason: 'Mapped Gemini key "question_type" to public.questions column "type".',
        mode: 'AUTOMATIC'
      });
    }
    if (!SUPPORTED_QUESTION_TYPES.has(qType)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'UNSUPPORTED_TYPE', message: `Unsupported question type: ${qType}` });
    }

    const difficulty = String(raw.difficulty || '').trim();
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'INVALID_DIFFICULTY', message: `Difficulty must be EASY/MEDIUM/HARD (got ${difficulty}).` });
    }

    const prompt = String(raw.prompt || '').trim();
    if (!prompt) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'EMPTY_PROMPT', message: 'Prompt cannot be empty.' });
    } else {
      const normPrompt = prompt.toLowerCase();
      if (seenPrompts.has(normPrompt)) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'DUPLICATE_PROMPT', message: `Duplicate prompt detected: ${prompt.slice(0, 60)}` });
      }
      seenPrompts.add(normPrompt);
    }

    const explanation = String(raw.explanation || '').trim();
    const hint = String(raw.hint || '').trim();
    if (explanation.length < 40) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'WEAK_EXPLANATION', message: `Explanation too short (${explanation.length} chars).` });
    }
    if (hint.length < 15) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'WEAK_HINT', message: `Hint missing or too short (${hint.length} chars).` });
    }
    if (hasRawLatex(prompt) || hasRawLatex(explanation) || hasRawLatex(hint)) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'RAW_LATEX', message: 'Raw LaTeX detected in question.' });
    }

    if (String(raw.content_status || '') !== 'DRAFT' || String(raw.verification_status || '') !== 'UNVERIFIED') {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'INVALID_STATUS', message: 'Questions must start as DRAFT / UNVERIFIED.' });
    }

    // Resolve sub_strand_id (NOT NULL in public.questions)
    let resolvedSubStrandId = raw.sub_strand_id ? String(raw.sub_strand_id) : null;
    if (!resolvedSubStrandId) {
      const key = `${gradeId}|${learningArea}|${subStrand}`;
      if (subStrandMap[key]) {
        resolvedSubStrandId = subStrandMap[key];
        corrections.push({
          recordId: id,
          recordType: 'QUESTION',
          field: 'sub_strand_id',
          originalValue: null,
          correctedValue: resolvedSubStrandId,
          reason: `Resolved NOT NULL public.questions.sub_strand_id to verified Staging record for "${subStrand}".`,
          mode: 'AUTOMATIC'
        });
      } else {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'UNMAPPED_SUB_STRAND', message: `Missing Staging sub_strand_id for ${key}.` });
      }
    }

    // Type-specific normalization & strict DB constraint verification
    let options: Array<Record<string, unknown>> = Array.isArray(raw.options) ? (raw.options as Array<Record<string, unknown>>) : [];
    const correctOptionId = raw.correct_option_id ? String(raw.correct_option_id).trim() : null;
    const correctBoolean = typeof raw.correct_boolean === 'boolean' ? raw.correct_boolean : null;
    let fillBlankAnswers: string[] = Array.isArray(raw.fill_blank_answers) ? (raw.fill_blank_answers as string[]) : [];
    let matchingPairs: Array<Record<string, unknown>> = Array.isArray(raw.matching_pairs) ? (raw.matching_pairs as Array<Record<string, unknown>>) : [];
    const correctOrderIds: string[] = Array.isArray(raw.correct_order_ids) ? (raw.correct_order_ids as string[]) : [];

    if (qType === 'MULTIPLE_CHOICE' || qType === 'SCENARIO') {
      if (options.length < 2) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'MCQ_OPTIONS_TOO_FEW', message: `${qType} requires >= 2 options.` });
      }
      if (!correctOptionId || !options.some(o => String(o.id) === correctOptionId)) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'MCQ_INVALID_ANSWER_KEY', message: `correct_option_id "${correctOptionId}" not found in options.` });
      }
    }

    if (qType === 'TRUE_FALSE' && correctBoolean === null) {
      recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'TF_MISSING_BOOLEAN', message: 'TRUE_FALSE requires boolean correct_boolean.' });
    }

    if (qType === 'FILL_BLANK') {
      if (fillBlankAnswers.length === 0 && Array.isArray(raw.acceptable_answers)) {
        fillBlankAnswers = (raw.acceptable_answers as string[]).map(s => String(s).trim()).filter(Boolean);
        corrections.push({
          recordId: id,
          recordType: 'QUESTION',
          field: 'fill_blank_answers',
          originalValue: { acceptable_answers: raw.acceptable_answers },
          correctedValue: { fill_blank_answers: fillBlankAnswers },
          reason: 'Mapped Gemini key "acceptable_answers" to public.questions column "fill_blank_answers" (required by chk_fill_blank_answers).',
          mode: 'AUTOMATIC'
        });
      }
      if (fillBlankAnswers.length < 1) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'FILL_BLANK_EMPTY', message: 'FILL_BLANK requires >= 1 acceptable answer.' });
      }
    }

    if (qType === 'MATCHING') {
      if (matchingPairs.length === 0 && Array.isArray(raw.pairs)) {
        matchingPairs = (raw.pairs as Array<Record<string, unknown>>).map((p, idx) => ({
          id: String(p.id || `pair-${idx + 1}`),
          leftId: String(p.left_id || p.leftId || `l${idx + 1}`),
          leftText: String(p.left_text || p.leftText || '').trim(),
          rightId: String(p.right_id || p.rightId || `r${idx + 1}`),
          rightText: String(p.right_text || p.rightText || '').trim()
        }));
        corrections.push({
          recordId: id,
          recordType: 'QUESTION',
          field: 'matching_pairs',
          originalValue: { pairs: raw.pairs },
          correctedValue: { matching_pairs: matchingPairs },
          reason: 'Mapped Gemini key "pairs" (left_text/right_text) to public.questions column "matching_pairs" with camelCase leftText/rightText required by validate_matching_pairs_integrity() trigger.',
          mode: 'AUTOMATIC'
        });
      }
      if (matchingPairs.length < 2 || matchingPairs.some(p => !String(p.leftText || '').trim() || !String(p.rightText || '').trim())) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'MATCHING_INVALID_PAIRS', message: 'MATCHING requires >= 2 pairs with non-empty leftText and rightText.' });
      }
    }

    if (qType === 'ORDERING') {
      if (options.length === 0 && Array.isArray(raw.items)) {
        options = (raw.items as Array<Record<string, unknown>>).map(item => ({
          id: String(item.id || '').trim(),
          text: String(item.text || '').trim()
        }));
        corrections.push({
          recordId: id,
          recordType: 'QUESTION',
          field: 'options',
          originalValue: { items: raw.items },
          correctedValue: { options },
          reason: 'Mapped Gemini ORDERING key "items" to public.questions column "options".',
          mode: 'AUTOMATIC'
        });
      }
      const optionIds = new Set(options.map(o => String(o.id)));
      if (correctOrderIds.length < 2 || correctOrderIds.length !== options.length || !correctOrderIds.every(oid => optionIds.has(oid))) {
        recIssues.push({ recordId: id, recordType: 'QUESTION', severity: 'ERROR', code: 'ORDERING_INVALID_SEQUENCE', message: 'ORDERING correct_order_ids must match every option id.' });
      }
    }

    const normalizedQuestion: Record<string, unknown> = {
      id,
      grade_id: gradeId,
      sub_strand_id: resolvedSubStrandId,
      type: qType,
      prompt,
      swahili_prompt: raw.swahili_prompt ?? null,
      story_scenario: raw.story_scenario ?? null,
      swahili_story_scenario: raw.swahili_story_scenario ?? null,
      difficulty,
      options,
      correct_option_id: correctOptionId,
      correct_boolean: correctBoolean,
      matching_pairs: matchingPairs,
      correct_order_ids: correctOrderIds,
      fill_blank_answers: fillBlankAnswers,
      blank_template: qType === 'FILL_BLANK' ? prompt : null,
      explanation,
      swahili_explanation: raw.swahili_explanation ?? null,
      hint,
      swahili_hint: raw.swahili_hint ?? null,
      points: typeof raw.points === 'number' ? raw.points : 10,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED',
      review_status: 'REVIEW',
      source_reference: raw.source_reference ?? manifest.source_reference ?? null,
      metadata: {
        batch_id: batchId,
        learning_area: learningArea,
        strand,
        sub_strand: subStrand,
        curriculum_mapping_flag: 'PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR',
        normalized_from_gemini_batch: true
      }
    };

    issues.push(...recIssues);
    if (recIssues.some(i => i.severity === 'ERROR')) {
      failedQuestions.push({ record: raw, issues: recIssues });
    } else {
      passedQuestions.push(normalizedQuestion);
    }
  }

  const errorCount = issues.filter(i => i.severity === 'ERROR').length;
  const warningCount = issues.filter(i => i.severity === 'WARNING').length;

  const result: BatchValidationResult = {
    batchId,
    validatedAt: new Date().toISOString(),
    sourceDir: rawDir,
    targetEnvironment: 'STAGING_ONLY',
    stagingProjectRef: 'hmbpethyexejjvvizqpo',
    summary: {
      totalLessons: rawLessons.length,
      passedLessons: passedLessons.length,
      failedLessons: failedLessons.length,
      totalQuestions: rawQuestions.length,
      passedQuestions: passedQuestions.length,
      failedQuestions: failedQuestions.length,
      correctionCount: corrections.length,
      warningCount,
      errorCount,
      status: errorCount === 0 ? 'READY_FOR_STAGING' : 'NEEDS_CORRECTION'
    },
    passed: { lessons: passedLessons, questions: passedQuestions },
    failed: { lessons: failedLessons, questions: failedQuestions },
    corrections,
    issues,
    checksums
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'batch_001_validation_report.json'), JSON.stringify({
    batchId: result.batchId,
    validatedAt: result.validatedAt,
    targetEnvironment: result.targetEnvironment,
    stagingProjectRef: result.stagingProjectRef,
    summary: result.summary,
    corrections: result.corrections,
    issues: result.issues,
    checksums: result.checksums
  }, null, 2));
  fs.writeFileSync(path.join(outDir, 'batch_001_passed.json'), JSON.stringify({
    batchId: result.batchId,
    validatedAt: result.validatedAt,
    lessons: result.passed.lessons,
    questions: result.passed.questions
  }, null, 2));
  fs.writeFileSync(path.join(outDir, 'batch_001_failed.json'), JSON.stringify({
    batchId: result.batchId,
    validatedAt: result.validatedAt,
    lessons: result.failed.lessons,
    questions: result.failed.questions
  }, null, 2));

  const mdLines = [
    `# Batch 001 Deterministic Validation Report — ${result.batchId}`,
    '',
    `- **Validated At:** ${result.validatedAt}`,
    `- **Target:** STAGING ONLY (\`${result.stagingProjectRef}\`)`,
    `- **Status:** \`${result.summary.status}\``,
    `- **Lessons:** ${result.summary.passedLessons}/${result.summary.totalLessons} passed (${result.summary.failedLessons} failed)`,
    `- **Questions:** ${result.summary.passedQuestions}/${result.summary.totalQuestions} passed (${result.summary.failedQuestions} failed)`,
    `- **Automatic Schema Corrections:** ${result.summary.correctionCount}`,
    `- **Errors / Warnings:** ${result.summary.errorCount} / ${result.summary.warningCount}`,
    '',
    '## Corrections Log',
    '| Record ID | Type | Field | Mode | Reason |',
    '|---|---|---|---|---|',
    ...result.corrections.map(c => `| \`${c.recordId}\` | ${c.recordType} | \`${c.field}\` | ${c.mode} | ${c.reason} |`),
    ''
  ];
  fs.writeFileSync(path.join(outDir, 'batch_001_validation_report.md'), mdLines.join('\n'));

  return result;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate_batch_content.ts')) {
  const rawDir = process.argv[2] || path.resolve(process.cwd(), 'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/raw');
  const outDir = process.argv[3] || path.resolve(process.cwd(), 'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/validated');
  const res = validateBatchDirectory(rawDir, outDir);
  console.log(JSON.stringify(res.summary, null, 2));
  if (res.summary.errorCount > 0) process.exit(1);
}
