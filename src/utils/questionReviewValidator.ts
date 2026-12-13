import { normalizeContentQuestion } from '../data/curriculum/contentAdapter.js';
import { hasUsableAnswerKey } from './answerValidation.js';

export type ReviewLifecycleStatus =
  | 'GENERATED'
  | 'IMPORTED'
  | 'REVIEW'
  | 'UNDER_REVIEW'
  | 'CORRECTION_REQUIRED'
  | 'REJECTED'
  | 'APPROVED'
  | 'VERIFIED'
  | 'PUBLISHED';

export interface QuestionValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface QuestionValidationResult {
  valid: boolean;
  learnerCompatible: boolean;
  errors: QuestionValidationIssue[];
  warnings: QuestionValidationIssue[];
}

export interface ReviewChecklistItemDef {
  id: string;
  label: string;
}

export interface ReviewChecklistSectionDef {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  title: string;
  items: ReviewChecklistItemDef[];
}

/**
 * Structured 5-pillar Educational Quality Assurance checklist (Phase 4).
 * Structural pass never automatically marks educational verification as complete.
 */
export const REVIEW_CHECKLIST_SECTIONS: ReviewChecklistSectionDef[] = [
  {
    id: 'A',
    title: 'A. Curriculum Alignment',
    items: [
      { id: 'A1_grade_appropriate', label: 'Appropriate for the specified grade level' },
      { id: 'A2_learning_area', label: 'Matches the assigned learning area / subject' },
      { id: 'A3_strand_substrand', label: 'Strand and sub-strand mapping are accurate' },
      { id: 'A4_learning_outcome', label: 'Directly assesses the stated learning outcome' },
      { id: 'A5_kenya_cbe', label: 'Consistent with Kenya CBE / CBC curriculum and local context' }
    ]
  },
  {
    id: 'B',
    title: 'B. Question Quality',
    items: [
      { id: 'B1_clear_wording', label: 'Clear, grammatically correct, and unambiguous wording' },
      { id: 'B2_age_appropriate', label: 'Age-appropriate vocabulary and sentence length' },
      { id: 'B3_meaningful', label: 'Tests meaningful understanding without unnecessary complexity' }
    ]
  },
  {
    id: 'C',
    title: 'C. Answer Correctness',
    items: [
      { id: 'C1_answer_accurate', label: 'Supplied correct answer is mathematically/factually accurate' },
      { id: 'C2_plausible_distractors', label: 'Distractors are plausible, distinct, and unambiguously incorrect' },
      { id: 'C3_explanation_supports', label: 'Explanation is accurate and directly supports the answer' }
    ]
  },
  {
    id: 'D',
    title: 'D. Pedagogical Quality',
    items: [
      { id: 'D1_promotes_understanding', label: 'Promotes conceptual understanding and application' },
      { id: 'D2_difficulty_appropriate', label: 'Difficulty tier (EASY/MEDIUM/HARD) matches cognitive demand' },
      { id: 'D3_independent_learning', label: 'Avoids repetition and supports independent self-study' }
    ]
  },
  {
    id: 'E',
    title: 'E. Technical Integrity',
    items: [
      { id: 'E1_fields_complete', label: 'All required fields, metadata, and unique ID are populated' },
      { id: 'E2_renderer_compatible', label: 'Renders and grades accurately in the learner QuestionRenderer' },
      { id: 'E3_hint_useful', label: 'Hint is specific, helpful, and does not give away the answer' }
    ]
  }
];

export const ALL_CHECKLIST_ITEM_IDS = REVIEW_CHECKLIST_SECTIONS.flatMap(s => s.items.map(i => i.id));

export function getChecklistProgress(checklist?: Record<string, boolean> | null): {
  checked: number;
  total: number;
  complete: boolean;
} {
  const map = checklist && typeof checklist === 'object' ? checklist : {};
  const total = ALL_CHECKLIST_ITEM_IDS.length;
  const checked = ALL_CHECKLIST_ITEM_IDS.filter(id => map[id] === true).length;
  return { checked, total, complete: checked === total };
}

export interface ReviewQuestionRow {
  id: string;
  grade_id: string;
  sub_strand_id: string;
  learning_outcome_id?: string | null;
  type: string;
  prompt: string;
  swahili_prompt?: string | null;
  story_scenario?: string | null;
  swahili_story_scenario?: string | null;
  difficulty: string;
  options?: Array<{ id: string; text: string; swahiliText?: string }> | null;
  correct_option_id?: string | null;
  correct_boolean?: boolean | null;
  matching_pairs?: Array<{ id?: string; leftId?: string; rightId?: string; leftText?: string; rightText?: string }> | null;
  correct_order_ids?: string[] | null;
  fill_blank_answers?: string[] | null;
  blank_template?: string | null;
  explanation?: string | null;
  swahili_explanation?: string | null;
  hint?: string | null;
  swahili_hint?: string | null;
  points?: number;
  content_status: string;
  verification_status: string;
  review_status: ReviewLifecycleStatus;
  source_reference?: string | null;
  metadata?: Record<string, any> | null;
  assigned_reviewer_id?: string | null;
  last_review_note?: string | null;
  last_reviewed_by?: string | null;
  last_reviewed_at?: string | null;
  review_checklist?: Record<string, boolean> | null;
  curriculum_mapping_flagged?: boolean;
  created_at?: string;
  updated_at?: string;
  // Joined curriculum hierarchy
  learning_area_id?: string | null;
  learning_area_name?: string | null;
  strand_id?: string | null;
  strand_title?: string | null;
  sub_strand_title?: string | null;
  learning_outcome_description?: string | null;
  detected_errors?: string[];
}

const ALLOWED_TYPES = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'MATCHING',
  'ORDERING',
  'FILL_BLANK',
  'IMAGE_LABEL',
  'LISTEN_CHOOSE',
  'SCENARIO',
  'NUMBER_ENTRY',
  'READING_COMPREHENSION',
  'WORD_BUILDER',
  'KENYAN_MONEY'
]);

const ALLOWED_DIFFICULTIES = new Set(['EASY', 'MEDIUM', 'HARD']);

/**
 * Dedicated Phase 5 validator for every supported question type.
 * Verifies both DB-level structure AND compatibility with the real learner
 * renderer + answerValidation grading engine.
 */
export function validateReviewQuestion(row: ReviewQuestionRow): QuestionValidationResult {
  const errors: QuestionValidationIssue[] = [];
  const warnings: QuestionValidationIssue[] = [];

  const pushErr = (code: string, field: string, message: string) =>
    errors.push({ code, severity: 'error', field, message });
  const pushWarn = (code: string, field: string, message: string) =>
    warnings.push({ code, severity: 'warning', field, message });

  if (!row.id?.trim()) pushErr('MISSING_ID', 'id', 'Question ID is required.');
  if (!row.prompt?.trim()) pushErr('MISSING_PROMPT', 'prompt', 'Question prompt cannot be empty.');
  if (!row.sub_strand_id?.trim()) pushErr('MISSING_SUB_STRAND', 'sub_strand_id', 'Sub-strand ID is required.');
  if (!ALLOWED_TYPES.has(row.type)) {
    pushErr('INVALID_TYPE', 'type', `Unsupported question type "${row.type}".`);
  }
  if (!ALLOWED_DIFFICULTIES.has(String(row.difficulty || '').toUpperCase())) {
    pushWarn('NON_STANDARD_DIFFICULTY', 'difficulty', `Difficulty "${row.difficulty}" is outside EASY/MEDIUM/HARD.`);
  }
  if (!row.explanation?.trim()) pushErr('MISSING_EXPLANATION', 'explanation', 'Explanation is required.');
  if (!row.hint?.trim()) pushErr('MISSING_HINT', 'hint', 'Hint is required.');

  const options = Array.isArray(row.options) ? row.options : [];
  const pairs = Array.isArray(row.matching_pairs) ? row.matching_pairs : [];
  const orderIds = Array.isArray(row.correct_order_ids) ? row.correct_order_ids : [];
  const fillAnswers = Array.isArray(row.fill_blank_answers) ? row.fill_blank_answers : [];

  switch (row.type) {
    case 'MULTIPLE_CHOICE':
    case 'SCENARIO':
    case 'IMAGE_LABEL':
    case 'LISTEN_CHOOSE':
    case 'READING_COMPREHENSION': {
      if (row.type === 'SCENARIO' && !row.story_scenario?.trim()) {
        pushErr('MISSING_SCENARIO_CONTEXT', 'story_scenario', 'SCENARIO questions require a non-empty story_scenario context.');
      }
      if (options.length < 2) {
        pushErr('INSUFFICIENT_OPTIONS', 'options', `${row.type} requires at least 2 options (found ${options.length}).`);
      } else {
        const ids = options.map(o => String(o?.id ?? '').trim());
        const texts = options.map(o => String(o?.text ?? '').trim());
        if (ids.some(id => !id)) pushErr('EMPTY_OPTION_ID', 'options', 'Every option must have a non-empty id.');
        if (new Set(ids).size !== ids.length) pushErr('DUPLICATE_OPTION_IDS', 'options', 'Option IDs must be unique.');
        if (texts.some(t => !t)) pushErr('EMPTY_OPTION_TEXT', 'options', 'Every option must have non-empty text.');
        if (new Set(texts.map(t => t.toLowerCase())).size !== texts.length) {
          pushErr('DUPLICATE_OPTION_TEXT', 'options', 'Duplicate option text detected.');
        }
        if (!row.correct_option_id?.trim() || !ids.includes(row.correct_option_id.trim())) {
          pushErr('INVALID_CORRECT_OPTION', 'correct_option_id', 'correct_option_id must match one of the option IDs.');
        }
      }
      break;
    }

    case 'TRUE_FALSE': {
      if (typeof row.correct_boolean !== 'boolean') {
        pushErr('MISSING_BOOLEAN_ANSWER', 'correct_boolean', 'TRUE_FALSE requires a boolean correct_boolean value.');
      }
      break;
    }

    case 'FILL_BLANK':
    case 'WORD_BUILDER': {
      const cleanAnswers = fillAnswers.map(a => String(a ?? '').trim()).filter(Boolean);
      if (cleanAnswers.length === 0) {
        pushErr('MISSING_FILL_BLANK_ANSWERS', 'fill_blank_answers', `${row.type} requires at least one accepted answer.`);
      }
      const combinedText = `${row.blank_template || ''} ${row.prompt || ''}`;
      if (row.type === 'FILL_BLANK' && !/_{2,}|\[blank\]/i.test(combinedText)) {
        pushWarn('MISSING_BLANK_MARKER', 'blank_template', 'FILL_BLANK should include a blank marker (e.g., ____) in blank_template or prompt.');
      }
      break;
    }

    case 'MATCHING': {
      if (pairs.length < 2) {
        pushErr('INSUFFICIENT_MATCHING_PAIRS', 'matching_pairs', 'MATCHING requires at least 2 matching pairs.');
      } else {
        const leftIds: string[] = [];
        const rightIds: string[] = [];
        for (const p of pairs) {
          const lid = String(p?.leftId ?? '').trim();
          const rid = String(p?.rightId ?? '').trim();
          const ltxt = String(p?.leftText ?? '').trim();
          const rtxt = String(p?.rightText ?? '').trim();
          if (!lid || !rid || !ltxt || !rtxt) {
            pushErr('INVALID_MATCHING_PAIR_FIELDS', 'matching_pairs', 'Every matching pair must include leftId, rightId, leftText, and rightText.');
            break;
          }
          leftIds.push(lid);
          rightIds.push(rid);
        }
        if (new Set(leftIds).size !== leftIds.length) {
          pushErr('DUPLICATE_MATCHING_LEFT_IDS', 'matching_pairs', 'Matching leftId values must be unique.');
        }
        if (new Set(rightIds).size !== rightIds.length) {
          pushErr('DUPLICATE_MATCHING_RIGHT_IDS', 'matching_pairs', 'Matching rightId values must be unique.');
        }
      }
      break;
    }

    case 'ORDERING': {
      if (options.length < 2) {
        pushErr('INSUFFICIENT_ORDERING_OPTIONS', 'options', 'ORDERING requires at least 2 items in options.');
      }
      if (orderIds.length < 2) {
        pushErr('MISSING_ORDERING_SEQUENCE', 'correct_order_ids', 'ORDERING requires at least 2 IDs in correct_order_ids.');
      }
      if (options.length >= 2 && orderIds.length >= 2) {
        const optIds = options.map(o => String(o?.id ?? '').trim());
        const optSet = new Set(optIds);
        if (optSet.size !== optIds.length) {
          pushErr('DUPLICATE_ORDERING_IDS', 'options', 'Ordering item IDs must be unique.');
        }
        if (new Set(orderIds).size !== orderIds.length) {
          pushErr('DUPLICATE_ORDER_SEQUENCE_IDS', 'correct_order_ids', 'correct_order_ids contains duplicate IDs.');
        }
        if (orderIds.length !== optIds.length || orderIds.some(id => !optSet.has(id))) {
          pushErr('MISMATCHED_ORDERING_IDS', 'correct_order_ids', 'correct_order_ids must match the exact set of option IDs.');
        }
      }
      break;
    }

    case 'NUMBER_ENTRY':
    case 'KENYAN_MONEY': {
      const numericMeta = row.metadata?.numericAnswer;
      const hasValidMeta =
        numericMeta !== null &&
        numericMeta !== undefined &&
        typeof numericMeta.value === 'number' &&
        Number.isFinite(numericMeta.value);
      const hasValidFill = fillAnswers.some(a => {
        const cleaned = String(a ?? '').replace(/,/g, '').replace(/^(?:kes|ksh)\.?\s*/i, '').replace(/%$/, '').trim();
        return cleaned.length > 0 && Number.isFinite(Number(cleaned));
      });
      if (!hasValidMeta && !hasValidFill) {
        pushErr('MISSING_NUMERIC_ANSWER', 'fill_blank_answers', `${row.type} requires a valid numeric answer in metadata.numericAnswer or fill_blank_answers.`);
      }
      if (row.type === 'NUMBER_ENTRY' && !hasValidMeta) {
        pushErr('MISSING_NUMERIC_METADATA', 'metadata', 'NUMBER_ENTRY should include metadata.numericAnswer = { value, tolerance, unit }.');
      }
      if (hasValidMeta && numericMeta.tolerance !== undefined && (typeof numericMeta.tolerance !== 'number' || numericMeta.tolerance < 0)) {
        pushErr('INVALID_NUMERIC_TOLERANCE', 'metadata', 'numericAnswer.tolerance must be a non-negative number.');
      }
      break;
    }
  }

  // Verify real learner adapter + grading compatibility
  let learnerCompatible = false;
  try {
    const normalized = normalizeContentQuestion(row, row.sub_strand_id);
    learnerCompatible = hasUsableAnswerKey(normalized);
    if (!learnerCompatible) {
      pushErr('UNGRADABLE_BY_LEARNER_ENGINE', 'type', 'Learner grading engine (hasUsableAnswerKey) rejected this question shape.');
    }
  } catch (err: any) {
    pushErr('LEARNER_ADAPTER_EXCEPTION', 'type', `Learner adapter failed: ${err?.message || 'unknown error'}`);
  }

  return {
    valid: errors.length === 0,
    learnerCompatible,
    errors,
    warnings
  };
}
