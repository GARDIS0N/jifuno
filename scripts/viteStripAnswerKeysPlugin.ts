import crypto from 'node:crypto';
import type { Plugin } from 'vite';

/**
 * Phase 18 — Client-Safe Curriculum Boundary Plugin (Vite/Rolldown Native AST)
 *
 * Uses Vite 8's built-in native JS AST parser (`this.parse(code)`) to strip all
 * private answer keys, pre-submission explanations, and internal QA metadata
 * from learner-facing curriculum/question modules during browser builds.
 *
 * Boundaries preserved:
 * - Private Server & Audit Data: untouched on disk for server/, audit:questions,
 *   and Node unit tests.
 * - Learner-Safe Browser Bundle: zero answer keys, zero pre-submission
 *   explanations, decoupled/shuffled MATCHING items, shuffled ORDERING options.
 * - Admin-Only Bundle: QuestionReviewWorkspace loads full records exclusively
 *   via authenticated admin RPCs.
 */

const TARGET_DATA_PATTERNS = [
  /src[\\/]data[\\/]curriculum[\\/]grades[\\/]/,
  /src[\\/]data[\\/]curriculum[\\/]comprehensive[\\/]/,
  /src[\\/]data[\\/]curriculum[\\/]comprehensiveCurriculum\.ts$/,
  /src[\\/]data[\\/]cbeFallback\.ts$/,
  /src[\\/]services[\\/]placementQuestions\.ts$/,
];

const STRIPPED_PROPERTY_NAMES = new Set([
  'correctOptionId',
  'correct_option_id',
  'correctBoolean',
  'correct_boolean',
  'fillBlankAnswers',
  'fill_blank_answers',
  'correctOrderIds',
  'correct_order_ids',
  'numericAnswer',
  'numeric_answer',
  'explanation',
  'swahiliExplanation',
  'swahili_explanation',
  'why_wrong',
  'answer',
  'correctAnswer',
  'answerKey',
]);

interface TextEdit {
  start: number;
  end: number;
  replacement: string;
}

function propKeyName(prop: any): string | null {
  if (!prop || prop.type !== 'Property') return null;
  if (prop.key?.type === 'Identifier') return prop.key.name;
  if (prop.key?.type === 'Literal' && typeof prop.key.value === 'string') return prop.key.value;
  return null;
}

function deterministicSort<T>(items: T[], seed: string): T[] {
  return items
    .map((item, idx) => ({
      item,
      hash: crypto.createHash('sha256').update(`${seed}:${idx}`).digest('hex'),
    }))
    .sort((a, b) => a.hash.localeCompare(b.hash))
    .map((x) => x.item);
}

function buildDecoupledMatching(prop: any, code: string, seed: string): string {
  const arr = prop.value;
  if (!arr || arr.type !== 'ArrayExpression' || !Array.isArray(arr.elements)) {
    return '';
  }

  const lefts: string[] = [];
  const rights: string[] = [];

  arr.elements.forEach((el: any, idx: number) => {
    if (!el || el.type !== 'ObjectExpression') return;
    let leftIdSrc = JSON.stringify(`l-${idx + 1}`);
    let leftTextSrc = '""';
    let rightIdSrc = JSON.stringify(`r-${idx + 1}`);
    let rightTextSrc = '""';

    for (const p of el.properties || []) {
      const k = propKeyName(p);
      if (!k || !p.value) continue;
      const valSrc = code.slice(p.value.start, p.value.end);
      if (k === 'leftId' || k === 'left_id') leftIdSrc = valSrc;
      else if (k === 'leftText' || k === 'left_text' || k === 'left') leftTextSrc = valSrc;
      else if (k === 'rightId' || k === 'right_id') rightIdSrc = valSrc;
      else if (k === 'rightText' || k === 'right_text' || k === 'right') rightTextSrc = valSrc;
    }

    lefts.push(`{leftId:${leftIdSrc},leftText:${leftTextSrc}}`);
    rights.push(`{rightId:${rightIdSrc},rightText:${rightTextSrc}}`);
  });

  const shuffledRights = deterministicSort(rights, `${seed}:match`);
  return `matching_left:[${lefts.join(',')}],matching_right:[${shuffledRights.join(',')}]`;
}

function walkAst(node: any, visitor: (n: any) => void) {
  if (!node || typeof node !== 'object') return;
  visitor(node);
  for (const key of Object.keys(node)) {
    if (key === 'start' || key === 'end' || key === 'loc' || key === 'range') continue;
    const val = node[key];
    if (Array.isArray(val)) {
      for (const item of val) walkAst(item, visitor);
    } else if (val && typeof val === 'object' && typeof val.type === 'string') {
      walkAst(val, visitor);
    }
  }
}

export function stripLearnerAnswerKeysPlugin(isSsrBuild = false): Plugin {
  return {
    name: 'jifuno-strip-learner-answer-keys',
    transform(code: string, id: string) {
      if (isSsrBuild) return null;
      const cleanId = id.split('?')[0];
      if (!TARGET_DATA_PATTERNS.some((re) => re.test(cleanId))) {
        return null;
      }

      const ast: any = this.parse(code);
      const edits: TextEdit[] = [];

      walkAst(ast, (node: any) => {
        if (node.type !== 'ObjectExpression' || !Array.isArray(node.properties)) return;

        let objSeed = cleanId;
        let isOrdering = false;
        for (const p of node.properties) {
          const k = propKeyName(p);
          if (k === 'id' && p.value?.type === 'Literal' && typeof p.value.value === 'string') {
            objSeed = p.value.value;
          }
          if (k === 'type' && p.value?.type === 'Literal' && p.value.value === 'ORDERING') {
            isOrdering = true;
          }
        }

        const props = node.properties;
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          const k = propKeyName(p);
          if (!k) continue;

          if (STRIPPED_PROPERTY_NAMES.has(k)) {
            // Remove property plus any immediately following comma
            let end = p.end;
            const after = code.slice(end);
            const commaMatch = after.match(/^\s*,/);
            if (commaMatch) end += commaMatch[0].length;
            edits.push({ start: p.start, end, replacement: '' });
          } else if (k === 'matchingPairs' || k === 'matching_pairs') {
            const replacement = buildDecoupledMatching(p, code, objSeed);
            edits.push({ start: p.start, end: p.end, replacement });
          } else if (isOrdering && k === 'options' && p.value?.type === 'ArrayExpression') {
            const els: string[] = (p.value.elements || [])
              .filter(Boolean)
              .map((el: any) => code.slice(el.start, el.end));
            const shuffled = deterministicSort(els, `${objSeed}:ord`);
            edits.push({
              start: p.value.start,
              end: p.value.end,
              replacement: `[${shuffled.join(',')}]`,
            });
          }
        }
      });

      if (edits.length === 0) return null;

      // Filter out nested edits inside already-replaced outer ranges (e.g. why_wrong inside stripped objects)
      edits.sort((a, b) => a.start - b.start || b.end - a.end);
      const nonOverlapping: TextEdit[] = [];
      let lastEnd = -1;
      for (const e of edits) {
        if (e.start >= lastEnd) {
          nonOverlapping.push(e);
          lastEnd = e.end;
        }
      }

      // Apply from end to start so offsets remain valid
      let out = code;
      for (let i = nonOverlapping.length - 1; i >= 0; i--) {
        const e = nonOverlapping[i];
        out = out.slice(0, e.start) + e.replacement + out.slice(e.end);
      }

      return { code: out, map: null };
    },
  };
}
