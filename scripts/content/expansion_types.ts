export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | 'SHORT_ANSWER'
  | 'MATCHING'
  | 'PROBLEM_SOLVING'
  | 'APPLICATION_REASONING'
  | 'SCENARIO';

export type DifficultyLevel = 'FOUNDATION' | 'CORE' | 'CHALLENGE';

export type VerificationStatus =
  | 'KICD_VERIFIED'
  | 'BACKFILLED_UNVERIFIED_CITATION'
  | 'OER_SCOPE_ONLY'
  | 'UNVERIFIED';

export interface WorkedExample {
  problem: string;
  steps: string[];
  answer: string;
}

export interface PracticeActivity {
  title: string;
  instructions: string;
  expectedOutcome: string;
}

export interface ExpansionQuestion {
  id: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  outcomeCode: string;
  prompt: string;
  options?: string[];
  matchingPairs?: Array<{ left: string; right: string }>;
  correctAnswer: string;
  /** Optional per-question accepted alternative answers for free-text word questions (never exposed to learners). */
  acceptedAnswers?: string[];
  explanation: string;
  commonMisconception: string;
  /** Optional independent recomputation expression/key checked by qa_validate_expansion.ts */
  oracleKey?: string;
}

export interface ExpansionLesson {
  id: string;
  inventoryRecordId: string;
  gradeId: string;
  learningAreaCode: string;
  learningArea: string;
  strand: string;
  subStrandCode: string;
  subStrand: string;
  learningOutcome: string;
  title: string;
  introduction: string;
  explanation: string;
  workedExamples: WorkedExample[];
  kenyanContext: string;
  guidedPractice: PracticeActivity;
  independentPractice: PracticeActivity;
  keyTakeaways: string[];
  estimatedDurationMinutes: number;
  difficulty: DifficultyLevel;
  provenance: {
    verificationStatus: VerificationStatus;
    sourceTitle: string;
    sourceUrlOrDocId: string;
    licence: 'JIFUNO-ORIGINAL';
    authorType: 'curated_expansion_pipeline';
    generatedAt: string;
  };
  practiceQuestions: ExpansionQuestion[];
}

export interface ExpansionBatch {
  batchId: string;
  batchTitle: string;
  gradeIds: string[];
  verificationStatus: VerificationStatus;
  generatedAt: string;
  lessons: ExpansionLesson[];
}
