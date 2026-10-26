import { getSupabaseAdminClient } from './supabaseAdmin.js';
import { TelegramQuizQuestion } from './types.js';

function truncate(text: string, maxLen: number): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.slice(0, maxLen - 3) + '...';
}

function resolveCorrectIndex(options: any[], correctOptionId: string | null | undefined): number {
  if (!Array.isArray(options) || options.length === 0) return 0;
  const targetId = String(correctOptionId || '').toLowerCase().trim();
  if (!targetId) return 0;

  // 1. Direct match on option id (e.g. 'opt-1' or 'opt_1')
  const idIdx = options.findIndex((opt: any) => String(opt?.id || '').toLowerCase().trim() === targetId);
  if (idIdx >= 0) return idIdx;

  // 2. Direct match on option text
  const textIdx = options.findIndex((opt: any) =>
    String(typeof opt === 'string' ? opt : opt?.text || '').toLowerCase().trim() === targetId
  );
  if (textIdx >= 0) return textIdx;

  // 3. Match numeric index (0-indexed or 1-indexed)
  const numMatch = targetId.match(/\d+/);
  if (numMatch) {
    const num = parseInt(numMatch[0], 10);
    if (num >= 0 && num < options.length) return num;
    if (num - 1 >= 0 && num - 1 < options.length) return num - 1;
  }

  return 0;
}

// Verified fallback questions if Supabase errors or returns no rows
export const FALLBACK_CBC_QUESTIONS: Record<number, TelegramQuizQuestion> = {
  3: {
    questionId: 'tg-cbc-g3-math-01',
    gradeId: 'grade-3',
    gradeNumber: 3,
    subjectName: 'Grade 3 CBC Quiz',
    prompt: 'Amina bought 3 pencils for 10 shillings each. How much money did she spend in total?',
    options: ['KES 15', 'KES 20', 'KES 30', 'KES 40'],
    correctOptionIndex: 2,
    explanation: '3 pencils × 10 shillings = 30 shillings.'
  },
  4: {
    questionId: 'tg-cbc-g4-sci-01',
    gradeId: 'grade-4',
    gradeNumber: 4,
    subjectName: 'Grade 4 CBC Quiz',
    prompt: 'Which of the following animals is a vertebrate with scales and breathes through gills?',
    options: ['Frog', 'Tilapia fish', 'Eagle', 'Cheetah'],
    correctOptionIndex: 1,
    explanation: 'Tilapia is a bony fish with scales and gills.'
  },
  5: {
    questionId: 'tg-cbc-g5-agr-01',
    gradeId: 'grade-5',
    gradeNumber: 5,
    subjectName: 'Grade 5 CBC Quiz',
    prompt: 'Which soil type holds water the best and is sticky when wet?',
    options: ['Sandy soil', 'Clay soil', 'Loam soil', 'Rocky soil'],
    correctOptionIndex: 1,
    explanation: 'Clay soil has very fine particles and retains water the best.'
  },
  6: {
    questionId: 'tg-cbc-g6-math-01',
    gradeId: 'grade-6',
    gradeNumber: 6,
    subjectName: 'Grade 6 CBC Quiz',
    prompt: 'What is the perimeter of a rectangular farm measuring 15 metres long and 10 metres wide?',
    options: ['25 metres', '50 metres', '150 square metres', '60 metres'],
    correctOptionIndex: 1,
    explanation: 'Perimeter = 2 × (Length + Width) = 2 × (15 + 10) = 50 metres.'
  }
};

/**
 * Selects a CBC multiple-choice question for the given grade by querying
 * the live Supabase public.questions table with the service-role client.
 *
 * Filters:
 * - grade_id = 'grade-N'
 * - content_status = 'PUBLISHED'
 * - type = 'MULTIPLE_CHOICE'
 *
 * Falls back to verified static questions only when Supabase errors or returns no rows.
 */
export async function getPublishedQuestionForGrade(
  grade: number | string,
  clientOverride?: any
): Promise<TelegramQuizQuestion> {
  let normalizedGrade: number;
  let gradeId: string;

  if (typeof grade === 'number') {
    normalizedGrade = Math.min(Math.max(grade, 3), 6);
    gradeId = `grade-${normalizedGrade}`;
  } else {
    const match = String(grade || '').match(/\d+/);
    normalizedGrade = match ? parseInt(match[0], 10) : 4;
    normalizedGrade = Math.min(Math.max(normalizedGrade, 3), 6);
    gradeId = `grade-${normalizedGrade}`;
  }

  const supabase = clientOverride || getSupabaseAdminClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('id, grade_id, type, prompt, story_scenario, options, correct_option_id, explanation')
        .eq('grade_id', gradeId)
        .eq('content_status', 'PUBLISHED')
        .eq('type', 'MULTIPLE_CHOICE');

      if (!error && Array.isArray(data) && data.length > 0) {
        // Pick a random row
        const selected = data[Math.floor(Math.random() * data.length)];

        let rawOptions = selected.options;
        if (typeof rawOptions === 'string') {
          try {
            rawOptions = JSON.parse(rawOptions);
          } catch {}
        }

        if (Array.isArray(rawOptions) && rawOptions.length >= 2) {
          const correctIndex = resolveCorrectIndex(rawOptions, selected.correct_option_id);
          const optionsText = rawOptions.map((opt: any) =>
            truncate(typeof opt === 'string' ? opt : opt?.text || '', 100)
          );
          const promptText = truncate(
            selected.story_scenario ? `${selected.story_scenario} ${selected.prompt}` : selected.prompt,
            300
          );

          return {
            questionId: selected.id,
            gradeId: selected.grade_id || gradeId,
            gradeNumber: normalizedGrade,
            subjectName: `Grade ${normalizedGrade} CBC Quiz`,
            prompt: promptText,
            options: optionsText,
            correctOptionIndex: correctIndex,
            explanation: selected.explanation ? truncate(selected.explanation, 200) : undefined
          };
        }
      } else if (error) {
        console.warn(`[QuestionSelector] Supabase query error for ${gradeId}:`, error.message);
      }
    } catch (err: any) {
      console.warn(`[QuestionSelector] Error querying Supabase public.questions for ${gradeId}:`, err?.message || err);
    }
  }

  // Guaranteed verified fallback questions when Supabase errors or returns no questions
  return FALLBACK_CBC_QUESTIONS[normalizedGrade] || FALLBACK_CBC_QUESTIONS[4];
}
