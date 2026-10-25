import { cbeDb } from '../server/cbeDb.js';
import { TelegramQuizQuestion } from './types.js';

function resolveCorrectIndex(question: any): number {
  if (!question.options || !Array.isArray(question.options)) return -1;
  const targetId = String(question.correctOptionId || question.correct_option_id || '').toLowerCase().trim();
  const directIdx = question.options.findIndex((opt: any) => String(opt.id || '').toLowerCase().trim() === targetId);
  if (directIdx >= 0) return directIdx;

  const numMatch = targetId.match(/\d+/);
  if (numMatch) {
    const num = parseInt(numMatch[0], 10);
    if (num >= 0 && num < question.options.length) return num;
    if (num - 1 >= 0 && num - 1 < question.options.length) return num - 1;
  }
  return 0;
}

/**
 * Question Selector for Jifuno Telegram Bot
 * Selects an authentic, published CBC multiple-choice question tailored to the subscriber's grade.
 * Formats the question strictly within Telegram Bot API limits:
 * - Poll question <= 300 characters
 * - Poll options <= 100 characters each (2 to 10 options)
 * - Quiz explanation <= 200 characters
 */

// Fallback questions if database query returns empty (e.g. testing)
const FALLBACK_CBC_QUESTIONS: Record<number, TelegramQuizQuestion> = {
  3: {
    questionId: 'tg-cbc-g3-math-01',
    gradeId: 'grade-3',
    gradeNumber: 3,
    subjectName: 'Mathematical Activities',
    prompt: 'Amina bought 3 pencils for 10 shillings each. How much money did she spend in total?',
    options: ['KES 15', 'KES 20', 'KES 30', 'KES 40'],
    correctOptionIndex: 2,
    explanation: '3 pencils × 10 shillings = 30 shillings.'
  },
  4: {
    questionId: 'tg-cbc-g4-sci-01',
    gradeId: 'grade-4',
    gradeNumber: 4,
    subjectName: 'Science and Technology',
    prompt: 'Which of the following animals is a vertebrate with scales and breathes through gills?',
    options: ['Frog', 'Tilapia fish', 'Eagle', 'Cheetah'],
    correctOptionIndex: 1,
    explanation: 'Tilapia is a bony fish with scales and gills.'
  },
  5: {
    questionId: 'tg-cbc-g5-agr-01',
    gradeId: 'grade-5',
    gradeNumber: 5,
    subjectName: 'Agriculture and Nutrition',
    prompt: 'Which soil type holds water the best and is sticky when wet?',
    options: ['Sandy soil', 'Clay soil', 'Loam soil', 'Rocky soil'],
    correctOptionIndex: 1,
    explanation: 'Clay soil has very fine particles and retains water the best.'
  },
  6: {
    questionId: 'tg-cbc-g6-math-01',
    gradeId: 'grade-6',
    gradeNumber: 6,
    subjectName: 'Mathematics',
    prompt: 'What is the perimeter of a rectangular farm measuring 15 metres long and 10 metres wide?',
    options: ['25 metres', '50 metres', '150 square metres', '60 metres'],
    correctOptionIndex: 1,
    explanation: 'Perimeter = 2 × (Length + Width) = 2 × (15 + 10) = 50 metres.'
  }
};

/**
 * Truncates text safely with ellipsis if needed.
 */
function truncate(text: string, maxLen: number): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.slice(0, maxLen - 3) + '...';
}

/**
 * Selects a CBC question for the given grade.
 */
export function getPublishedQuestionForGrade(grade: number): TelegramQuizQuestion {
  const normalizedGrade = Math.min(Math.max(grade, 3), 6);

  try {
    const allQuestions = cbeDb.getAllQuestions();
    const gradePrefix = `grade-${normalizedGrade}`;
    const gradeShortPrefix = `g${normalizedGrade}`;

    // Filter questions that match the target grade and are MULTIPLE_CHOICE
    const candidateQuestions = allQuestions.filter(q => {
      if (q.type !== 'MULTIPLE_CHOICE') return false;
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 10) return false;
      if (!q.correctOptionId) return false;

      // Check if substrand or id matches grade
      const subStrand = q.subStrandId?.toLowerCase() || '';
      const qId = q.id?.toLowerCase() || '';
      return subStrand.includes(gradePrefix) ||
             subStrand.includes(gradeShortPrefix) ||
             qId.includes(gradePrefix) ||
             qId.includes(gradeShortPrefix);
    });

    if (candidateQuestions.length > 0) {
      // Pick a random question from candidates
      const selected = candidateQuestions[Math.floor(Math.random() * candidateQuestions.length)];
      const resolvedIndex = resolveCorrectIndex(selected);

      if (resolvedIndex >= 0 && resolvedIndex < selected.options!.length) {
        const promptText = truncate(
          selected.storyScenario
            ? `${selected.storyScenario} ${selected.prompt}`
            : selected.prompt,
          300
        );

        const optionsText = selected.options!.map(opt => truncate(opt.text, 100));

        return {
          questionId: selected.id,
          gradeId: gradePrefix,
          gradeNumber: normalizedGrade,
          subjectName: `Grade ${normalizedGrade} CBC Quiz`,
          prompt: promptText,
          options: optionsText,
          correctOptionIndex: resolvedIndex,
          explanation: selected.explanation ? truncate(selected.explanation, 200) : undefined
        };
      }
    }
  } catch (err) {
    console.warn('[QuestionSelector] Error querying question bank, using verified fallback:', err);
  }

  // Guaranteed fallback
  return FALLBACK_CBC_QUESTIONS[normalizedGrade] || FALLBACK_CBC_QUESTIONS[4];
}
