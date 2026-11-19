export const CBC_COMPETENCY_TAGS = [
  'communication_and_collaboration',
  'critical_thinking_and_problem_solving',
  'creativity_and_imagination',
  'citizenship',
  'digital_literacy',
  'learning_to_learn',
  'self_efficacy'
] as const;

export type CbcCompetencyTag = (typeof CBC_COMPETENCY_TAGS)[number];

export interface BilingualText {
  en: string;
  sw: string;
}

export type CbcQuestionType =
  | 'multiple_choice'
  | 'match_pairs'
  | 'ordering'
  | 'listen_and_answer';

export interface CbcQuestion {
  id: string;
  type: CbcQuestionType;
  scenario: BilingualText;
  prompt: BilingualText;
  options: Array<{ id: string; text: BilingualText }>;
  correctAnswer: string | string[] | Record<string, string>;
  explanation: BilingualText;
  hint: BilingualText;
  audioRef?: string;
  difficulty: 1 | 2 | 3;
  grade: 3 | 4 | 5 | 6;
  subject: string;
  subStrandId: string;
  competencyTags: CbcCompetencyTag[];
  language: 'en' | 'sw' | 'bilingual';
  status: 'draft, needs teacher review' | 'approved' | 'seed';
}

export interface CbcStrand {
  id: string;
  learningAreaId: string;
  title: BilingualText;
}

export interface CbcSubStrand {
  id: string;
  strandId: string;
  title: BilingualText;
}

export interface CbcUnit {
  id: string;
  subStrandId: string;
  title: BilingualText;
  order: number;
}

export interface CbcLesson {
  id: string;
  unitId: string;
  title: BilingualText;
  questionIds: string[];
  estimatedMinutes: number;
  starThresholds: [number, number, number];
}

export interface CbcLearningArea {
  id: string;
  grade: 3 | 4 | 5 | 6;
  name: BilingualText;
}

export interface CbcGradeDataset {
  grade: 3 | 4 | 5 | 6;
  learningArea: CbcLearningArea;
  strands: CbcStrand[];
  subStrands: CbcSubStrand[];
  units: CbcUnit[];
  lessons: CbcLesson[];
  questions: CbcQuestion[];
}
