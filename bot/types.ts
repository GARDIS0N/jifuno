/**
 * Exact schema matching live Supabase tables:
 * - telegram_subscribers(chat_id bigint, first_name text, grade_id text, active boolean, streak int, best_streak int, answered_total int, correct_total int, last_answered_date date, created_at timestamptz)
 * - telegram_polls(poll_id text, chat_id bigint, question_id text, correct_index int, answered boolean, sent_at timestamptz)
 */

export interface TelegramSubscriber {
  chat_id: number;
  first_name: string | null;
  grade_id: string; // 'grade-3', 'grade-4', 'grade-5', 'grade-6'
  active: boolean;
  streak: number;
  best_streak: number;
  answered_total: number;
  correct_total: number;
  last_answered_date: string | null; // 'YYYY-MM-DD'
  created_at: string;
}

export interface TelegramPollRecord {
  poll_id: string;
  chat_id: number;
  question_id: string;
  correct_index: number;
  answered: boolean;
  sent_at: string;
}

export interface TelegramQuizQuestion {
  questionId: string;
  gradeId: string;
  gradeNumber: number;
  subjectName: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  explanation?: string;
}

export interface DailyQuizDispatchResult {
  success: boolean;
  timestamp: string;
  subscribersEvaluated: number;
  pollsSent: number;
  failedCount: number;
  errors: { chatId: number; error: string }[];
}

/**
 * Maps numeric grade (>= 1) to authoritative Jifuno grade_id ('grade-N').
 * Configurable with no hardcoded upper cap.
 */
export function gradeNumberToGradeId(grade: number): string {
  const normalized = Number.isInteger(grade) && grade >= 1 ? grade : 4;
  return `grade-${normalized}`;
}

/**
 * Maps authoritative Jifuno grade_id ('grade-N') to integer (>= 1).
 */
export function gradeIdToGradeNumber(gradeId: string): number {
  const match = String(gradeId || '').match(/\d+/);
  if (match) {
    const num = parseInt(match[0], 10);
    if (num >= 1) return num;
  }
  return 4;
}
