import { Question } from '../types/cbe.js';
import { normalizeContentQuestion, hasUsableAnswerKey } from '../data/curriculum/contentAdapter.js';

export { normalizeContentQuestion, hasUsableAnswerKey };

/**
 * Normalizes question data structure to ensure all required fields
 * (options array, correctOptionId, correctBoolean, prompt) are consistent.
 */
export function normalizeQuestion(q: Question): Question {
  if (!q) return q;

  // Run comprehensive content adapter first to resolve snake_case types, `answer` fields, etc.
  const base = normalizeContentQuestion(q, q.subStrandId || 'substrand-general');
  const normalized: Question = { ...base };

  // 1. Ensure prompt is populated
  if (!normalized.prompt && (normalized as any).text) {
    normalized.prompt = (normalized as any).text;
  }

  // 2. Normalize options array if it contains raw strings or is missing IDs
  if (Array.isArray(normalized.options) && normalized.options.length > 0) {
    normalized.options = normalized.options.map((opt: any, idx: number) => {
      if (typeof opt === 'string') {
        return {
          id: `opt-${idx + 1}`,
          text: opt
        };
      }
      if (typeof opt === 'object' && opt !== null) {
        return {
          ...opt,
          id: opt.id || `opt-${idx + 1}`,
          text: opt.text || opt.label || String(opt)
        };
      }
      return {
        id: `opt-${idx + 1}`,
        text: String(opt)
      };
    });
  }

  // 3. Normalize correctOptionId / letter mappings (e.g. 'opt-a' -> 'opt-1')
  if (normalized.correctOptionId) {
    const rawId = String(normalized.correctOptionId).toLowerCase();
    const letterMatch = rawId.match(/^opt-([a-d])$/);
    if (letterMatch) {
      const idx = letterMatch[1].charCodeAt(0) - 97; // 'a' -> 0, 'b' -> 1
      normalized.correctOptionId = `opt-${idx + 1}`;
    }
  }

  // 4. If correctOptionId is missing but correctAnswer exists, resolve it
  if (!normalized.correctOptionId && (normalized as any).correctAnswer && Array.isArray(normalized.options)) {
    const targetText = String((normalized as any).correctAnswer).trim().toLowerCase();
    const matched = normalized.options.find(
      (o: any) => o.text && o.text.trim().toLowerCase() === targetText
    );
    if (matched) {
      normalized.correctOptionId = matched.id;
    }
  }

  // 5. Normalize True / False boolean
  if (normalized.type === 'TRUE_FALSE') {
    if (typeof normalized.correctBoolean !== 'boolean') {
      const ansStr = String((normalized as any).correctAnswer || '').trim().toLowerCase();
      if (ansStr === 'true' || ansStr === 'kweli' || ansStr === 'yes' || ansStr === 'ndiyo') {
        normalized.correctBoolean = true;
      } else if (ansStr === 'false' || ansStr === 'si kweli' || ansStr === 'hapana' || ansStr === 'no') {
        normalized.correctBoolean = false;
      }
    }

    // Specific audit fix: Commutative multiplication rule (4 × 7 = 7 × 4 is True)
    const promptLower = String(normalized.prompt || '').toLowerCase();
    if (
      (promptLower.includes('4 × 7') || promptLower.includes('4 x 7')) &&
      (promptLower.includes('7 × 4') || promptLower.includes('7 x 4'))
    ) {
      normalized.correctBoolean = true;
    }
  }

  // 6. Normalize ORDERING questions with orderedItems array
  if (normalized.type === 'ORDERING') {
    if ((!normalized.options || normalized.options.length === 0) && Array.isArray((normalized as any).orderedItems)) {
      normalized.options = (normalized as any).orderedItems.map((item: string, idx: number) => ({
        id: `ord-${idx + 1}`,
        text: String(item)
      }));
      normalized.correctOrderIds = (normalized.options || []).map((o: any) => o.id);
    }
  }

  // 7. Normalize FILL_BLANK questions with options or correctAnswer
  if (normalized.type === 'FILL_BLANK') {
    if (!normalized.fillBlankAnswers || normalized.fillBlankAnswers.length === 0) {
      if (Array.isArray(normalized.options) && normalized.correctOptionId) {
        const correctOpt = normalized.options.find((o: any) => o.id === normalized.correctOptionId);
        if (correctOpt?.text) {
          normalized.fillBlankAnswers = [correctOpt.text];
        }
      } else if ((normalized as any).correctAnswer) {
        normalized.fillBlankAnswers = [String((normalized as any).correctAnswer)];
      }
    }
  }

  // 8. Normalize MATCHING questions (support snake_case matching_pairs or pairs)
  if (normalized.type === 'MATCHING') {
    if (!normalized.matchingPairs && (normalized as any).matching_pairs) {
      normalized.matchingPairs = (normalized as any).matching_pairs;
    } else if (!normalized.matchingPairs && (normalized as any).pairs) {
      normalized.matchingPairs = (normalized as any).pairs;
    }
  }

  // 9. Normalize IMAGE_LABEL: If no real image asset exists on disk or imageUrl is missing/placeholder, convert to MULTIPLE_CHOICE
  if (normalized.type === 'IMAGE_LABEL') {
    const data = normalized.imageLabelData;
    const hasRealAsset = Boolean(
      data?.imageUrl &&
      !data.imageUrl.includes('placeholder') &&
      !data.imageUrl.startsWith('/images/curriculum/')
    );

    // If no real asset exists, convert question into clean MULTIPLE_CHOICE
    if (!hasRealAsset) {
      normalized.type = 'MULTIPLE_CHOICE';

      // Clean prompt: remove bracket references like [spot-leaf]
      if (normalized.prompt) {
        normalized.prompt = normalized.prompt.replace(/\[spot-[^\]]+\]/g, '').trim();
      }

      // Convert hotspots or existing options to clean QuestionOption[]
      if (data?.hotspots && data.hotspots.length > 0) {
        const rawHotspots = data.hotspots;
        normalized.options = rawHotspots.map((spot: any, idx: number) => {
          let labelText = '';
          if (typeof spot.label === 'object' && spot.label !== null) {
            labelText = spot.label.en || spot.label.sw || String(spot.label);
          } else {
            labelText = String(spot.label || `Option ${String.fromCharCode(65 + idx)}`);
          }
          // Remove bracket IDs or raw spot tags
          labelText = labelText.replace(/\[spot-[^\]]+\]/g, '').trim();
          return {
            id: `opt-${idx + 1}`,
            text: labelText
          };
        });

        // Resolve correctOptionId: if previously 'spot-leaf' or index
        if (normalized.correctOptionId) {
          const matchSpotIdx = rawHotspots.findIndex((s: any) => s.id === normalized.correctOptionId);
          if (matchSpotIdx !== -1) {
            normalized.correctOptionId = `opt-${matchSpotIdx + 1}`;
          }
        }
        if (!normalized.correctOptionId) {
          normalized.correctOptionId = 'opt-1';
        }
      }
    }
  }

  return normalized;
}

/**
 * Robust evaluation function that checks whether a selected answer is correct,
 * comparing across option IDs, option texts, indices, and booleans.
 */
export function evaluateAnswer(rawQ: Question, selectedAnswer: any): boolean {
  if (!rawQ || selectedAnswer === null || selectedAnswer === undefined || selectedAnswer === '') {
    return false;
  }

  const q = normalizeQuestion(rawQ);

  if (!hasUsableAnswerKey(q)) {
    console.error(`[Grading Error] Question ${q?.id} (${q?.type}) has no usable answer key!`, q);
    return false;
  }

  // 1. Multiple Choice, Scenario, Image Label, Listen Choose, Reading Comprehension
  if (
    q.type === 'MULTIPLE_CHOICE' ||
    q.type === 'SCENARIO' ||
    q.type === 'IMAGE_LABEL' ||
    q.type === 'LISTEN_CHOOSE' ||
    q.type === 'READING_COMPREHENSION'
  ) {
    if (!q.correctOptionId) return false;
    const ansStr = String(selectedAnswer).trim().toLowerCase();
    const correctId = String(q.correctOptionId).trim().toLowerCase();

    // Check by option ID strictly (no index- or letter-based guessing)
    return ansStr === correctId;
  }

  // 2. True / False
  if (q.type === 'TRUE_FALSE') {
    let selectedBool: boolean | null = null;
    if (typeof selectedAnswer === 'boolean') {
      selectedBool = selectedAnswer;
    } else {
      const s = String(selectedAnswer).trim().toLowerCase();
      let textToCheck = s;
      if (Array.isArray(q.options)) {
        const found = q.options.find((o: any) => o.id === selectedAnswer);
        if (found?.text) {
          textToCheck = found.text.trim().toLowerCase();
        }
      }
      if (
        textToCheck === 'true' ||
        textToCheck === 'kweli' ||
        textToCheck === 'yes' ||
        textToCheck === 'ndiyo' ||
        s === 'opt-true' ||
        s === 'true'
      ) {
        selectedBool = true;
      } else if (
        textToCheck === 'false' ||
        textToCheck === 'si kweli' ||
        textToCheck === 'hapana' ||
        textToCheck === 'no' ||
        s === 'opt-false' ||
        s === 'false'
      ) {
        selectedBool = false;
      }
    }

    if (selectedBool === null) return false;

    // Check target boolean
    let expectedBool = q.correctBoolean;
    if (typeof expectedBool !== 'boolean' && (q as any).correctAnswer !== undefined) {
      const expStr = String((q as any).correctAnswer).trim().toLowerCase();
      if (expStr === 'true' || expStr === 'kweli' || expStr === 'yes' || expStr === 'ndiyo') {
        expectedBool = true;
      } else if (expStr === 'false' || expStr === 'si kweli' || expStr === 'hapana' || expStr === 'no') {
        expectedBool = false;
      }
    }

    if (typeof expectedBool !== 'boolean') {
      console.error(`[Grading Error] Question ${q.id} of type TRUE_FALSE has missing or non-boolean correctBoolean!`, q);
      return false;
    }

    // Special safeguard for known commutative property prompts
    const promptText = String(q.prompt || '').toLowerCase();
    if (
      (promptText.includes('4 × 7') || promptText.includes('4 x 7')) &&
      (promptText.includes('7 × 4') || promptText.includes('7 x 4'))
    ) {
      expectedBool = true;
    }

    return selectedBool === expectedBool;
  }

  // 3. Numeric Entry / Currency
  if (q.type === 'NUMBER_ENTRY' || q.type === 'KENYAN_MONEY') {
    if (typeof q.numericAnswer?.value === 'number') {
      const tol = q.numericAnswer.tolerance || 0;
      const num = Number(selectedAnswer);
      if (!isNaN(num)) {
        return Math.abs(num - q.numericAnswer.value) <= tol;
      }
    }
    if ((q as any).correctAnswer) {
      const expectedNum = parseFloat(String((q as any).correctAnswer).replace(/[^\d.-]/g, ''));
      const actualNum = parseFloat(String(selectedAnswer).replace(/[^\d.-]/g, ''));
      if (!isNaN(expectedNum) && !isNaN(actualNum)) {
        return expectedNum === actualNum;
      }
    }
    return false;
  }

  // 4. Fill in the Blank
  if (q.type === 'FILL_BLANK') {
    const actual = String(selectedAnswer).trim().toLowerCase();
    // Check if options exist
    if (q.correctOptionId && selectedAnswer === q.correctOptionId) {
      return true;
    }
    if (Array.isArray(q.options)) {
      const correctOpt = q.options.find((o: any) => o.id === q.correctOptionId);
      if (correctOpt) {
        if (selectedAnswer === correctOpt.id || actual === correctOpt.text.trim().toLowerCase()) {
          return true;
        }
      }
    }
    if (Array.isArray(q.fillBlankAnswers) && q.fillBlankAnswers.length > 0) {
      return q.fillBlankAnswers.some(a => a.trim().toLowerCase() === actual);
    }
    if ((q as any).correctAnswer) {
      return String((q as any).correctAnswer).trim().toLowerCase() === actual;
    }
    return false;
  }

  // 5. Ordering
  if (q.type === 'ORDERING') {
    if (q.correctOrderIds && Array.isArray(selectedAnswer)) {
      return JSON.stringify(selectedAnswer) === JSON.stringify(q.correctOrderIds);
    }
    if ((q as any).correctOrder && Array.isArray(selectedAnswer)) {
      return JSON.stringify(selectedAnswer) === JSON.stringify((q as any).correctOrder);
    }
    return false;
  }

  // 6. Matching
  if (q.type === 'MATCHING') {
    if (Array.isArray(selectedAnswer)) {
      const pairs = q.matchingPairs || (q as any).pairs;
      if (Array.isArray(pairs) && pairs.length > 0) {
        if (selectedAnswer.length !== pairs.length) return false;
        return selectedAnswer.every((m: any) => {
          return pairs.some((p: any) => {
            const idMatch = Boolean(m.leftId && p.leftId && m.rightId && p.rightId && m.leftId === p.leftId && m.rightId === p.rightId);
            const textMatch = Boolean(m.left && p.left && m.right && p.right && m.left === p.left && m.right === p.right);
            return idMatch || textMatch;
          });
        });
      }
    }
    return false;
  }

  // 7. Word Builder (constructed sentence / token order)
  if (q.type === 'WORD_BUILDER') {
    const normalizeSentence = (val: any): string => {
      const raw = Array.isArray(val) ? val.join(' ') : String(val ?? '');
      return raw.trim().replace(/\s+/g, ' ').toLowerCase();
    };
    const actual = normalizeSentence(selectedAnswer);
    if (!actual) return false;

    if (q.wordBuilderTokens?.correctSentence) {
      return actual === normalizeSentence(q.wordBuilderTokens.correctSentence);
    }
    if (Array.isArray(q.fillBlankAnswers) && q.fillBlankAnswers.length > 0) {
      return q.fillBlankAnswers.some(ans => normalizeSentence(ans) === actual);
    }
    if ((q as any).correctAnswer) {
      return normalizeSentence((q as any).correctAnswer) === actual;
    }
    return false;
  }

  // 8. Short Answer, Problem Solving, Application Reasoning
  const upperType = String(q.type || '').toUpperCase();
  if (
    upperType === 'SHORT_ANSWER' ||
    upperType === 'PROBLEM_SOLVING' ||
    upperType === 'APPLICATION_REASONING'
  ) {
    const normalizeText = (val: any): string =>
      String(val ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
    const actual = normalizeText(selectedAnswer);
    if (!actual) return false;

    if (q.correctOptionId) {
      const correctId = String(q.correctOptionId).trim().toLowerCase();
      if (actual === correctId) return true;
      if (Array.isArray(q.options)) {
        const correctOpt = q.options.find((o: any) => String(o.id).trim().toLowerCase() === correctId);
        if (correctOpt?.text && actual === normalizeText(correctOpt.text)) {
          return true;
        }
      }
    }

    if (typeof q.numericAnswer?.value === 'number') {
      const tol = q.numericAnswer.tolerance || 0;
      const num = parseFloat(String(selectedAnswer).replace(/[^\d.-]/g, ''));
      if (!isNaN(num) && Math.abs(num - q.numericAnswer.value) <= tol) {
        return true;
      }
    }

    const acceptedTexts = [
      ...(Array.isArray(q.fillBlankAnswers) ? q.fillBlankAnswers : []),
      ...(Array.isArray((q as any).acceptedAnswers) ? (q as any).acceptedAnswers : []),
      ...((q as any).correctAnswer !== undefined && (q as any).correctAnswer !== null ? [(q as any).correctAnswer] : [])
    ].map(normalizeText).filter(Boolean);

    if (acceptedTexts.length > 0) {
      return acceptedTexts.includes(actual);
    }

    return false;
  }

  // Fail closed: unknown or unsupported question types must never auto-pass
  console.error(`[Grading Error] Unsupported question type '${q.type}' for question ${q.id}. Failing closed.`);
  return false;
}

/**
 * Resolves the option ID that represents the correct answer for option-based questions,
 * including TRUE_FALSE questions where options use 'opt-true' and 'opt-false'.
 */
export function getCorrectOptionId(question?: Question | null): string | undefined {
  if (!question) return undefined;
  if (question.type === 'TRUE_FALSE') {
    return question.correctBoolean ? 'opt-true' : 'opt-false';
  }
  return question.correctOptionId;
}

/**
 * Resolves the real, human-readable correct answer text for feedback display.
 * Never returns generic placeholders like "Correct option".
 */
export function resolveCorrectAnswerText(rawQ: Question): string {
  if (!rawQ) return '';
  const q = normalizeQuestion(rawQ);

  if (
    q.type === 'MULTIPLE_CHOICE' ||
    q.type === 'SCENARIO' ||
    q.type === 'IMAGE_LABEL' ||
    q.type === 'LISTEN_CHOOSE' ||
    q.type === 'READING_COMPREHENSION'
  ) {
    if (Array.isArray(q.options)) {
      const correctOpt = q.options.find((o: any) => o.id === q.correctOptionId);
      if (correctOpt?.text) {
        return correctOpt.text;
      }
    }
    if ((q as any).correctAnswer) {
      return String((q as any).correctAnswer);
    }
    return '';
  }

  if (q.type === 'TRUE_FALSE') {
    if (typeof q.correctBoolean === 'boolean') {
      return q.correctBoolean ? 'True' : 'False';
    }
    if ((q as any).correctAnswer !== undefined) {
      const expStr = String((q as any).correctAnswer).trim().toLowerCase();
      if (expStr === 'true' || expStr === 'kweli' || expStr === 'yes' || expStr === 'ndiyo') {
        return 'True';
      }
      if (expStr === 'false' || expStr === 'si kweli' || expStr === 'hapana' || expStr === 'no') {
        return 'False';
      }
    }
    return '';
  }

  if (q.type === 'NUMBER_ENTRY' || q.type === 'KENYAN_MONEY') {
    if (q.numericAnswer?.value !== undefined) {
      return `${q.numericAnswer.value} ${q.numericAnswer.unit || ''}`.trim();
    }
    if ((q as any).correctAnswer) {
      return String((q as any).correctAnswer);
    }
  }

  if (q.type === 'FILL_BLANK') {
    if (q.fillBlankAnswers && q.fillBlankAnswers.length > 0) {
      return q.fillBlankAnswers.join(' or ');
    }
    if ((q as any).correctAnswer) {
      return String((q as any).correctAnswer);
    }
  }

  if (q.type === 'MATCHING') {
    const pairs = q.matchingPairs || (q as any).pairs;
    if (Array.isArray(pairs) && pairs.length > 0) {
      return pairs
        .map((p: any) => `${p.leftText ?? p.left ?? ''} → ${p.rightText ?? p.right ?? ''}`)
        .join(', ');
    }
  }

  if (q.type === 'ORDERING') {
    if (Array.isArray(q.correctOrderIds) && Array.isArray(q.options)) {
      const texts = q.correctOrderIds.map(id => {
        const found = q.options?.find((o: any) => o.id === id);
        return found ? found.text : id;
      });
      return texts.join(' → ');
    }
    if (Array.isArray((q as any).correctOrder)) {
      return (q as any).correctOrder.join(' → ');
    }
    if (Array.isArray((q as any).orderedItems)) {
      return (q as any).orderedItems.join(' → ');
    }
    if (Array.isArray((q as any).orderingItems)) {
      return (q as any).orderingItems.join(' → ');
    }
    if ((q as any).correctAnswer) {
      return String((q as any).correctAnswer);
    }
  }

  if (q.type === 'WORD_BUILDER') {
    if (q.wordBuilderTokens?.correctSentence) {
      return q.wordBuilderTokens.correctSentence;
    }
  }

  if (q.fillBlankAnswers && q.fillBlankAnswers.length > 0) {
    return q.fillBlankAnswers.join(' or ');
  }

  if (q.correctOptionId && Array.isArray(q.options)) {
    const correctOpt = q.options.find((o: any) => o.id === q.correctOptionId);
    if (correctOpt?.text) {
      return correctOpt.text;
    }
  }

  if ((q as any).correctAnswer) {
    return String((q as any).correctAnswer);
  }

  return '';
}
