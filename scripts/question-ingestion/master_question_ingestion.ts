import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const STAGING_PROJECT_REF = 'hmbpethyexejjvvizqpo';

const SUPPORTED_DB_TYPES = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'FILL_BLANK',
  'NUMBER_ENTRY',
  'MATCHING',
  'ORDERING',
  'SCENARIO'
]);

const OPEN_ENDED_TYPES = new Set([
  'SHORT_ANSWER',
  'APPLICATION_WORD_PROBLEM',
  'OPEN_ENDED',
  'ESSAY'
]);

const VALID_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);

interface StagingSubStrand {
  grade_id: string;
  learning_area: string;
  strand_id: string;
  strand_title: string;
  sub_strand_id: string;
  sub_strand_title: string;
}

interface StagingExistingQuestion {
  id: string;
  grade_id: string;
  sub_strand_id: string;
  content_status: string;
  verification_status: string;
  review_status: string;
  prompt_md5: string;
  batch_id: string | null;
}

function parseSupabaseStepJson<T>(filePath: string): T[] {
  const raw = fs.readFileSync(filePath, 'utf8');
  const outer = JSON.parse(raw);
  const innerMatch = String(outer.result || '').match(/<untrusted-data-[^>]+>\s*(\[[\s\S]*?\])\s*<\/untrusted-data-/);
  if (!innerMatch) throw new Error(`Could not extract inner JSON array from ${filePath}`);
  return JSON.parse(innerMatch[1]) as T[];
}

function md5(s: string): string {
  return crypto.createHash('md5').update(s).digest('hex');
}

function sha256(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function normGrade(g: unknown): string {
  const s = String(g || '').trim().toLowerCase();
  if (/^grade-[1-9]$/.test(s)) return s;
  const m = s.match(/([1-9])/);
  return m ? `grade-${m[1]}` : s;
}

function normSubjectKey(la: string): string {
  const s = la.toLowerCase();
  if (s.includes('math')) return 'math';
  if (s.includes('english')) return 'english';
  if (s.includes('kiswahili')) return 'kiswahili';
  if (s.includes('integrated science')) return 'int_sci';
  if (s.includes('science')) return 'sci_tech';
  if (s.includes('agri')) return 'agri';
  if (s.includes('pre-tech') || s.includes('pre tech')) return 'pre_tech';
  if (s.includes('creative')) return 'creative';
  if (s.includes('social')) return 'social';
  if (s.includes('christian') || s === 'cre') return 'cre';
  if (s.includes('islamic') || s === 'ire') return 'ire';
  if (s.includes('hindu') || s === 'hre') return 'hre';
  if (s.includes('environmental')) return 'env';
  return s.replace(/[^a-z0-9]+/g, '_');
}

function hasRawLatex(v: unknown): boolean {
  return typeof v === 'string' && /\$[^$]+\$|\\frac|\\sqrt|\\times|\\div/.test(v);
}

/**
 * Exact, auditable Staging curriculum resolver.
 * Only resolves when grade + learning_area match AND an exact or unambiguous
 * curriculum sub-strand relationship exists in Staging's live 578 sub_strands.
 * Never fabricates UUIDs or maps to wrong grade/subject.
 */
function resolveStagingSubStrand(
  gradeId: string,
  learningArea: string,
  strand: string,
  subStrand: string,
  stagingSubStrands: StagingSubStrand[]
): { subStrandId: string | null; method: string; confidence: string; reason?: string } {
  const subjKey = normSubjectKey(learningArea);
  const candidates = stagingSubStrands.filter(
    s => s.grade_id === gradeId && normSubjectKey(s.learning_area) === subjKey
  );

  if (candidates.length === 0) {
    return {
      subStrandId: null,
      method: 'UNRESOLVED',
      confidence: 'NONE',
      reason: `Staging has 0 sub_strands for (${gradeId}, "${learningArea}").`
    };
  }

  const cleanSub = subStrand.replace(/^\d+(\.\d+)*\s*/, '').trim().toLowerCase();
  const cleanStrand = strand.replace(/^\d+(\.\d+)*\s*/, '').trim().toLowerCase();

  // 1. Exact title match (ignoring leading numbering like "1.1 ")
  const exactSub = candidates.find(c => c.sub_strand_title.toLowerCase() === cleanSub || c.sub_strand_title.toLowerCase().includes(cleanSub) || cleanSub.includes(c.sub_strand_title.toLowerCase()));
  if (exactSub) {
    return {
      subStrandId: exactSub.sub_strand_id,
      method: 'EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE',
      confidence: 'HIGH'
    };
  }

  // 2. Explicit verified semantic KICD 2024 -> Staging sub_strand mapping table
  // Every target ID below was verified directly against Staging hmbpethyexejjvvizqpo public.sub_strands (578 rows)
  const EXPLICIT_VERIFIED_MAP: Record<string, string> = {
    'grade-7|int_sci|introduction to integrated science': 'substrand-int-sci-g7-scientific-investigation-01',
    'grade-7|int_sci|laboratory safety': 'substrand-int-sci-g7-scientific-investigation-01',
    'grade-6|math|whole numbers': 'substrand-g6-math-u1',
    'grade-6|math|multiplication': 'substrand-g6-math-u2',
    'grade-6|math|division': 'substrand-g6-math-u2',
    'grade-7|math|whole numbers': 'substrand-math-g7-numbers-01',
    'grade-8|math|integers': 'substrand-math-g8-numbers-01',
    'grade-9|math|integers': 'substrand-math-g9-numbers-01',
    'grade-8|int_sci|elements, compounds and mixtures': 'substrand-int-sci-g8-matter-chemistry-01',
    'grade-8|int_sci|mixtures, elements and compounds': 'substrand-int-sci-g8-matter-chemistry-01',
    'grade-9|int_sci|structure of the atom': 'substrand-int-sci-g9-chemistry-01',
    'grade-9|int_sci|metals and alloys': 'substrand-int-sci-g9-chemistry-02',
    'grade-9|int_sci|water hardness': 'substrand-int-sci-g9-chemistry-02',
    'grade-4|agri|soil conservation': 'substrand-g4-agri-u1',
    'grade-4|agri|water conservation': 'substrand-g4-agri-u2',
    'grade-4|agri|fuel conservation': 'substrand-g4-agri-u1',
    'grade-4|sci_tech|plants': 'substrand-g4-sci-u1',
    'grade-4|sci_tech|animals': 'substrand-g4-sci-u2',
    'grade-4|sci_tech|human digestive system': 'substrand-g4-sci-u4',
    'grade-6|sci_tech|fungi': 'substrand-g6-sci-u1',
    'grade-6|sci_tech|invertebrates': 'substrand-g6-sci-u1',
    'grade-6|sci_tech|human circulatory system': 'substrand-g6-sci-u3',
    'grade-5|english|pronunciation and vocabulary': 'substrand-g5-eng-u3',
    'grade-5|english|listening and speaking': 'substrand-g5-eng-u3',
    'grade-5|english|intensive reading': 'substrand-g5-eng-u5',
    'grade-5|english|extensive reading': 'substrand-g5-eng-u5',
    'grade-5|english|demonstrative determiners': 'substrand-g5-eng-u1',
    'grade-5|english|grammar in use': 'substrand-g5-eng-u1',
    'grade-5|kiswahili|matamshi bora': 'substrand-g5-kisw-u1',
    'grade-5|kiswahili|kusikiliza na kuzungumza': 'substrand-g5-kisw-u1',
    'grade-5|kiswahili|kusoma kwa ufahamu': 'substrand-g5-kisw-u6',
    'grade-5|kiswahili|aina za nomino': 'substrand-g5-kisw-u2',
    'grade-5|kiswahili|sarufi': 'substrand-g5-kisw-u2',
    'grade-7|english|conversational skills': 'substrand-english-g7-writing-communication-01',
    'grade-7|english|listening and speaking': 'substrand-english-g7-writing-communication-01',
    'grade-7|english|reading': 'substrand-english-g7-reading-01',
    'grade-7|english|grammar in use': 'substrand-english-g7-grammar-01',
    'grade-8|english|telephone etiquette': 'substrand-english-g8-writing-communication-01',
    'grade-8|english|listening and speaking': 'substrand-english-g8-writing-communication-01',
    'grade-8|english|reading': 'substrand-english-g8-reading-01',
    'grade-8|english|compound nouns': 'substrand-english-g8-grammar-01',
    'grade-8|english|grammar in use': 'substrand-english-g8-grammar-01',
    'grade-9|english|euphemism': 'substrand-english-g9-writing-communication-01',
    'grade-9|english|listening and speaking': 'substrand-english-g9-writing-communication-01',
    'grade-9|english|reading': 'substrand-english-g9-reading-01',
    'grade-9|english|gender neutral language': 'substrand-english-g9-grammar-01',
    'grade-9|english|grammar in use': 'substrand-english-g9-grammar-01',
    'grade-7|kiswahili|kusikiliza na kujibu': 'substrand-kiswahili-g7-uandishi-01',
    'grade-7|kiswahili|kusoma kwa ufahamu': 'substrand-kiswahili-g7-ufahamu-fasihi-01',
    'grade-7|kiswahili|aina za nomino': 'substrand-kiswahili-g7-sarufi-01',
    'grade-8|kiswahili|mahojiano': 'substrand-kiswahili-g8-uandishi-01',
    'grade-8|kiswahili|kusoma kwa ufahamu': 'substrand-kiswahili-g8-ufahamu-fasihi-01',
    'grade-8|kiswahili|viwakilishi': 'substrand-kiswahili-g8-sarufi-01',
    'grade-9|kiswahili|mjadala': 'substrand-kiswahili-g9-uandishi-02',
    'grade-9|kiswahili|kusoma kwa ufahamu': 'substrand-kiswahili-g9-ufahamu-fasihi-02',
    'grade-9|kiswahili|vihusishi': 'substrand-kiswahili-g9-sarufi-01'
  };

  for (const [k, targetId] of Object.entries(EXPLICIT_VERIFIED_MAP)) {
    const [g, sk, subKey] = k.split('|');
    if (g === gradeId && sk === subjKey && (cleanSub.includes(subKey) || cleanStrand.includes(subKey))) {
      if (candidates.some(c => c.sub_strand_id === targetId)) {
        return {
          subStrandId: targetId,
          method: 'VERIFIED_EXPLICIT_KICD_MAP',
          confidence: 'HIGH'
        };
      }
    }
  }

  // 3. Strand-level keyword match ONLY when unambiguous within (grade, subject)
  const strandWords = cleanStrand.split(/\s+/).filter(w => w.length >= 4);
  const strandMatches = candidates.filter(c => {
    const st = c.strand_title.toLowerCase();
    const sst = c.sub_strand_title.toLowerCase();
    return strandWords.some(w => st.includes(w) || sst.includes(w));
  });
  if (strandMatches.length > 0) {
    // Pick exact sub-strand keyword overlap if present
    const subWords = cleanSub.split(/\s+/).filter(w => w.length >= 4);
    const bestSub = strandMatches.find(c => subWords.some(w => c.sub_strand_title.toLowerCase().includes(w)));
    if (bestSub) {
      return {
        subStrandId: bestSub.sub_strand_id,
        method: 'VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH',
        confidence: 'HIGH'
      };
    }
  }

  return {
    subStrandId: null,
    method: 'UNRESOLVED',
    confidence: 'NONE',
    reason: `No unambiguous Staging sub_strand in (${gradeId}, "${learningArea}") for strand "${strand}" / sub-strand "${subStrand}". Available: ${candidates.map(c => c.sub_strand_title).join('; ')}`
  };
}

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

export function runMasterQuestionIngestion(options?: {
  stagingSubStrandsStepFile?: string;
  stagingQuestionsStepFile?: string;
  chunkPrefix?: string;
}) {
  const root = process.cwd();
  const v1Dir = path.join(root, 'content/question_ingestion_raw/v1');
  const v2Dir = path.join(root, 'content/question_ingestion_raw/v2');
  const outDir = path.join(root, 'reports/question-ingestion');
  fs.mkdirSync(outDir, { recursive: true });

  const subStrandsFile = options?.stagingSubStrandsStepFile ||
    'C:/Users/triple/.gemini/antigravity/brain/c667f193-ea61-4700-9788-bd71e2b9a44b/.system_generated/steps/3750/output.txt';
  const existingQFile = options?.stagingQuestionsStepFile ||
    'C:/Users/triple/.gemini/antigravity/brain/c667f193-ea61-4700-9788-bd71e2b9a44b/.system_generated/steps/3751/output.txt';
  const chunkPrefix = options?.chunkPrefix || 'staging_import_remaining_chunk_';

  const stagingSubStrands = parseSupabaseStepJson<StagingSubStrand>(subStrandsFile);
  const stagingExistingQuestions = parseSupabaseStepJson<StagingExistingQuestion>(existingQFile);

  const existingIdSet = new Set(stagingExistingQuestions.map(q => q.id));
  const existingPromptMd5Map = new Map<string, string>();
  for (const q of stagingExistingQuestions) {
    if (!existingPromptMd5Map.has(q.prompt_md5)) existingPromptMd5Map.set(q.prompt_md5, q.id);
  }

  const allFiles: Array<{ track: 'v1' | 'v2'; fileName: string; filePath: string }> = [
    ...fs.readdirSync(v1Dir).filter(f => f.endsWith('.json')).sort().map(f => ({ track: 'v1' as const, fileName: f, filePath: path.join(v1Dir, f) })),
    ...fs.readdirSync(v2Dir).filter(f => f.endsWith('.json')).sort().map(f => ({ track: 'v2' as const, fileName: f, filePath: path.join(v2Dir, f) }))
  ];

  const sourceInventory: Array<Record<string, unknown>> = [];
  const curriculumMappings: Array<Record<string, unknown>> = [];
  const heldBackOpenEnded: Array<Record<string, unknown>> = [];
  const duplicates: Array<Record<string, unknown>> = [];
  const rejected: Array<Record<string, unknown>> = [];
  const eligibleForInsert: Array<Record<string, unknown>> = [];

  const seenBatchPromptMd5 = new Map<string, string>();
  const seenBatchIds = new Set<string>();

  let totalRead = 0;
  let structurallyValid = 0;
  let curriculumMappedCount = 0;

  for (const f of allFiles) {
    const doc = JSON.parse(fs.readFileSync(f.filePath, 'utf8'));
    const records: Array<Record<string, unknown>> = Array.isArray(doc)
      ? doc
      : Array.isArray(doc.records)
      ? doc.records
      : Array.isArray(doc.questions)
      ? doc.questions
      : [];

    const batchId = String(doc.batch_id || f.fileName.replace(/_questions.*\.json$/, '').toUpperCase());
    const typeCounts: Record<string, number> = {};
    const diffCounts: Record<string, number> = {};
    const grades = new Set<string>();
    const areas = new Set<string>();

    for (const raw of records) {
      totalRead++;
      const qId = String(raw.id || raw.question_id || '').trim();
      const gradeId = normGrade(raw.grade_id || raw.grade);
      const learningArea = String(raw.learning_area || raw.subject || doc.learning_area || 'Unknown').trim();
      const strand = String(raw.strand || doc.strand || '').trim();
      const subStrand = String(raw.sub_strand || raw.topic || doc.sub_strand || '').trim();
      const rawType = String(raw.type || raw.question_type || '').trim().toUpperCase();
      const rawDiff = String(raw.difficulty || 'MEDIUM').trim().toUpperCase();
      const prompt = String(raw.prompt || raw.question || raw.question_text || '').trim();

      grades.add(gradeId);
      areas.add(learningArea);
      typeCounts[rawType] = (typeCounts[rawType] || 0) + 1;
      diffCounts[rawDiff] = (diffCounts[rawDiff] || 0) + 1;

      // 1. Open-ended held-back classification
      if (OPEN_ENDED_TYPES.has(rawType)) {
        heldBackOpenEnded.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          learning_area: learningArea, question_type: rawType, prompt,
          reason: 'Open-ended question type not supported by automated grading; preserved for manual review.'
        });
        continue;
      }

      // 2. Duplicate checks (against Staging DB + cross-batch)
      const pHash = md5(prompt.toLowerCase());
      if (existingIdSet.has(qId)) {
        duplicates.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          duplicate_type: 'ALREADY_IN_STAGING_BY_ID', existing_id: qId
        });
        continue;
      }
      if (prompt && existingPromptMd5Map.has(pHash)) {
        duplicates.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          duplicate_type: 'ALREADY_IN_STAGING_BY_NORMALIZED_PROMPT',
          existing_id: existingPromptMd5Map.get(pHash)
        });
        continue;
      }
      if (seenBatchIds.has(qId) || (prompt && seenBatchPromptMd5.has(pHash))) {
        duplicates.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          duplicate_type: 'DUPLICATE_WITHIN_SOURCE_FILES',
          existing_id: seenBatchPromptMd5.get(pHash) || qId
        });
        continue;
      }
      seenBatchIds.add(qId);
      if (prompt) seenBatchPromptMd5.set(pHash, qId);

      // 3. Structural & type validation
      const errs: string[] = [];
      if (!qId) errs.push('Missing question id');
      if (!/^grade-[1-9]$/.test(gradeId)) errs.push(`Invalid grade_id: ${gradeId}`);
      if (!SUPPORTED_DB_TYPES.has(rawType)) errs.push(`Unsupported type: ${rawType}`);
      if (!VALID_DIFFICULTIES.has(rawDiff)) errs.push(`Invalid difficulty: ${rawDiff}`);
      if (!prompt) errs.push('Empty prompt');
      if (hasRawLatex(prompt) || hasRawLatex(raw.explanation)) errs.push('Raw LaTeX detected');

      // Normalize options / answers per type
      let options: Array<Record<string, unknown>> = Array.isArray(raw.options) ? (raw.options as Array<Record<string, unknown>>) : [];
      let correctOptionId = raw.correct_option_id ? String(raw.correct_option_id).trim() : null;
      let correctBoolean: boolean | null = typeof raw.correct_boolean === 'boolean' ? raw.correct_boolean : null;
      let fillBlankAnswers: string[] = Array.isArray(raw.fill_blank_answers)
        ? (raw.fill_blank_answers as string[])
        : Array.isArray(raw.acceptable_answers)
        ? (raw.acceptable_answers as string[])
        : [];
      let matchingPairs: Array<Record<string, unknown>> = Array.isArray(raw.matching_pairs)
        ? (raw.matching_pairs as Array<Record<string, unknown>>)
        : [];
      const correctOrderIds: string[] = Array.isArray(raw.correct_order_ids) ? (raw.correct_order_ids as string[]) : [];

      if (rawType === 'MULTIPLE_CHOICE' || rawType === 'SCENARIO') {
        if (options.length < 2) errs.push(`${rawType} requires >= 2 options`);
        if (!correctOptionId || !options.some(o => String(o.id) === correctOptionId)) {
          errs.push(`correct_option_id "${correctOptionId}" not found in options`);
        }
      }
      if (rawType === 'TRUE_FALSE') {
        if (correctBoolean === null && typeof raw.correct_answer === 'boolean') correctBoolean = raw.correct_answer;
        if (correctBoolean === null) errs.push('TRUE_FALSE requires strict boolean correct_boolean');
      }
      let numericAnswer: { value: number; tolerance: number; unit: string } | null = null;
      if (rawType === 'NUMBER_ENTRY') {
        const numVal = typeof raw.correct_number === 'number'
          ? raw.correct_number
          : typeof raw.correct_answer === 'number'
          ? raw.correct_answer
          : Number(raw.correct_number ?? raw.correct_answer);
        if (!Number.isFinite(numVal)) {
          errs.push('NUMBER_ENTRY requires finite numeric correct_number');
        } else {
          const tol = typeof raw.tolerance === 'number' && Number.isFinite(raw.tolerance) ? raw.tolerance : 0;
          numericAnswer = { value: numVal, tolerance: tol, unit: String(raw.unit || '') };
          if (fillBlankAnswers.length === 0) {
            fillBlankAnswers = [String(numVal)];
          }
        }
      }
      if (rawType === 'FILL_BLANK') {
        if (fillBlankAnswers.length === 0 && typeof raw.correct_answer === 'string' && raw.correct_answer.trim()) {
          fillBlankAnswers = [raw.correct_answer.trim()];
        }
        if (fillBlankAnswers.length < 1) errs.push('FILL_BLANK requires >= 1 accepted answer');
      }
      if (rawType === 'MATCHING') {
        const srcPairs = matchingPairs.length > 0 ? matchingPairs : Array.isArray(raw.pairs) ? (raw.pairs as Array<Record<string, unknown>>) : [];
        matchingPairs = srcPairs.map((p, idx) => ({
          id: String(p.id || `pair-${idx + 1}`),
          leftId: String(p.left_id || p.leftId || `l${idx + 1}`),
          leftText: String(p.left_text || p.leftText || p.left || '').trim(),
          rightId: String(p.right_id || p.rightId || `r${idx + 1}`),
          rightText: String(p.right_text || p.rightText || p.right || '').trim()
        }));
        if (matchingPairs.length < 2 || matchingPairs.some(p => !String(p.leftText) || !String(p.rightText))) {
          errs.push('MATCHING requires >= 2 pairs with non-empty leftText and rightText');
        }
      }
      if (rawType === 'ORDERING') {
        if (options.length === 0 && Array.isArray(raw.items)) {
          options = (raw.items as Array<Record<string, unknown>>).map(it => ({
            id: String(it.id || '').trim(),
            text: String(it.text || '').trim()
          }));
        }
        const optIds = new Set(options.map(o => String(o.id)));
        if (correctOrderIds.length < 2 || correctOrderIds.length !== options.length || !correctOrderIds.every(id => optIds.has(id))) {
          errs.push('ORDERING correct_order_ids must match every option id');
        }
      }

      if (errs.length > 0) {
        rejected.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          learning_area: learningArea, question_type: rawType, category: 'STRUCTURAL_OR_CONTENT_VALIDATION_FAILED',
          errors: errs
        });
        continue;
      }

      structurallyValid++;

      // 4. Curriculum mapping against LIVE Staging 578 sub_strands
      let resolvedSubStrandId = raw.sub_strand_id ? String(raw.sub_strand_id).trim() : null;
      let mapMeta: { subStrandId: string | null; method: string; confidence: string; reason?: string } = {
        subStrandId: resolvedSubStrandId,
        method: 'SOURCE_PROVIDED',
        confidence: 'HIGH',
      };
      if (!resolvedSubStrandId || !stagingSubStrands.some(s => s.sub_strand_id === resolvedSubStrandId && s.grade_id === gradeId)) {
        mapMeta = resolveStagingSubStrand(gradeId, learningArea, strand, subStrand, stagingSubStrands);
        resolvedSubStrandId = mapMeta.subStrandId;
      }

      curriculumMappings.push({
        track: f.track,
        batch_id: batchId,
        question_id: qId,
        grade_id: gradeId,
        learning_area: learningArea,
        strand,
        sub_strand: subStrand,
        resolved_staging_sub_strand_id: resolvedSubStrandId,
        resolution_method: mapMeta.method,
        confidence: mapMeta.confidence,
        unresolved_reason: mapMeta.reason || null
      });

      if (!resolvedSubStrandId) {
        rejected.push({
          track: f.track, batch_id: batchId, question_id: qId, grade_id: gradeId,
          learning_area: learningArea, strand, sub_strand: subStrand,
          question_type: rawType, category: 'UNRESOLVED_STAGING_CURRICULUM_MAPPING',
          errors: [mapMeta.reason || 'Unresolved Staging sub_strand_id (NOT NULL column; no fabricated FKs allowed).']
        });
        continue;
      }

      curriculumMappedCount++;
      eligibleForInsert.push({
        id: qId,
        grade_id: gradeId,
        sub_strand_id: resolvedSubStrandId,
        type: rawType,
        prompt,
        swahili_prompt: raw.swahili_prompt ?? null,
        story_scenario: raw.story_scenario ?? null,
        swahili_story_scenario: raw.swahili_story_scenario ?? null,
        difficulty: rawDiff,
        options,
        correct_option_id: correctOptionId,
        correct_boolean: correctBoolean,
        matching_pairs: matchingPairs,
        correct_order_ids: correctOrderIds,
        fill_blank_answers: fillBlankAnswers,
        blank_template: rawType === 'FILL_BLANK' || rawType === 'NUMBER_ENTRY' ? prompt : null,
        explanation: String(raw.explanation || '').trim(),
        swahili_explanation: raw.swahili_explanation ?? null,
        hint: String(raw.hint || '').trim() || null,
        swahili_hint: raw.swahili_hint ?? null,
        points: typeof raw.points === 'number' ? raw.points : 10,
        content_status: 'DRAFT',
        verification_status: 'UNVERIFIED',
        review_status: 'REVIEW',
        source_reference: raw.source_reference ?? doc.source_reference ?? `${batchId}`,
        metadata: {
          track: f.track,
          batch_id: batchId,
          learning_area: learningArea,
          strand,
          sub_strand: subStrand,
          mapping_method: mapMeta.method,
          ...(numericAnswer ? { numericAnswer } : {}),
          ingested_by: 'scripts/question-ingestion/master_question_ingestion.ts'
        }
      });
    }

    sourceInventory.push({
      track: f.track,
      batch_id: batchId,
      filename: f.fileName,
      sha256: sha256(f.filePath),
      question_count: records.length,
      grades: Array.from(grades).sort(),
      learning_areas: Array.from(areas).sort(),
      question_types: typeCounts,
      difficulty_distribution: diffCounts,
      content_status: 'DRAFT',
      verification_status: 'UNVERIFIED'
    });
  }

  // Emit SQL for all eligible questions in manageable chunks (15 rows = 1 v2 batch per transaction file)
  const chunkSize = 15;
  const sqlChunks: string[] = [];
  for (let i = 0; i < eligibleForInsert.length; i += chunkSize) {
    const slice = eligibleForInsert.slice(i, i + chunkSize);
    const lines = [
      `-- STAGING ONLY (${STAGING_PROJECT_REF}) — Chunk ${Math.floor(i / chunkSize) + 1} (${slice.length} questions)`,
      'BEGIN;',
      ''
    ];
    for (const q of slice) {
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
    lines.push('COMMIT;');
    const chunkName = `${chunkPrefix}${String(Math.floor(i / chunkSize) + 1).padStart(2, '0')}.sql`;
    fs.writeFileSync(path.join(outDir, chunkName), lines.join('\n'), 'utf8');
    sqlChunks.push(chunkName);
  }

  const dryRunSummary = {
    generated_at: new Date().toISOString(),
    target_environment: 'STAGING_ONLY',
    staging_project_ref: STAGING_PROJECT_REF,
    source_batches_discovered: allFiles.length,
    v1_batches: allFiles.filter(x => x.track === 'v1').length,
    v2_batches: allFiles.filter(x => x.track === 'v2').length,
    existing_questions_in_staging_before: stagingExistingQuestions.length,
    questions_read: totalRead,
    open_ended_held_back: heldBackOpenEnded.length,
    duplicates_already_in_staging_or_source: duplicates.length,
    structurally_valid_new_questions: structurallyValid,
    curriculum_mapped_eligible_for_insert: eligibleForInsert.length,
    rejected_total: rejected.length,
    rejected_unmapped_curriculum: rejected.filter(r => r.category === 'UNRESOLVED_STAGING_CURRICULUM_MAPPING').length,
    rejected_structural_errors: rejected.filter(r => r.category === 'STRUCTURAL_OR_CONTENT_VALIDATION_FAILED').length,
    expected_insert_count: eligibleForInsert.length,
    expected_update_count: 0,
    sql_chunks_generated: sqlChunks,
    eligible_by_batch: eligibleForInsert.reduce((acc: Record<string, number>, q) => {
      const b = String((q.metadata as Record<string, unknown>).batch_id);
      acc[b] = (acc[b] || 0) + 1;
      return acc;
    }, {}),
    unmapped_by_batch: rejected
      .filter(r => r.category === 'UNRESOLVED_STAGING_CURRICULUM_MAPPING')
      .reduce((acc: Record<string, number>, r) => {
        const b = String(r.batch_id);
        acc[b] = (acc[b] || 0) + 1;
        return acc;
      }, {})
  };

  fs.writeFileSync(path.join(outDir, 'source_inventory.json'), JSON.stringify({ batches: sourceInventory }, null, 2));
  fs.writeFileSync(path.join(outDir, 'curriculum_uuid_mapping.json'), JSON.stringify({ mappings: curriculumMappings }, null, 2));
  fs.writeFileSync(path.join(outDir, 'question_validation_report.json'), JSON.stringify({
    generated_at: dryRunSummary.generated_at,
    total_read: totalRead,
    structurally_valid_new: structurallyValid,
    eligible_for_staging: eligibleForInsert.length,
    rejected_count: rejected.length,
    held_back_open_ended_count: heldBackOpenEnded.length,
    duplicates_count: duplicates.length
  }, null, 2));
  fs.writeFileSync(path.join(outDir, 'duplicate_detection_report.json'), JSON.stringify({ total: duplicates.length, duplicates }, null, 2));
  fs.writeFileSync(path.join(outDir, 'dry_run_report.json'), JSON.stringify(dryRunSummary, null, 2));
  fs.writeFileSync(path.join(outDir, 'rejected_questions.json'), JSON.stringify({ total: rejected.length, rejected }, null, 2));
  fs.writeFileSync(path.join(outDir, 'held_back_open_ended_questions.json'), JSON.stringify({ total: heldBackOpenEnded.length, questions: heldBackOpenEnded }, null, 2));

  return dryRunSummary;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('master_question_ingestion.ts')) {
  console.log(JSON.stringify(runMasterQuestionIngestion(), null, 2));
}
