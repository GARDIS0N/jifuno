import seedData from './grade4-mathematics.seed.json' with { type: 'json' };
import type { CbcGradeDataset, CbcUnit, CbcLesson, CbcQuestion } from './types.js';

export const grade4MathSeedDataset = seedData as CbcGradeDataset;

export function getSeedUnitsAndLessons(): Array<{
  unit: CbcUnit;
  lessons: Array<{ lesson: CbcLesson; questions: CbcQuestion[] }>;
}> {
  return grade4MathSeedDataset.units.map(unit => ({
    unit,
    lessons: grade4MathSeedDataset.lessons
      .filter(l => l.unitId === unit.id)
      .map(lesson => ({
        lesson,
        questions: lesson.questionIds
          .map(qId => grade4MathSeedDataset.questions.find(q => q.id === qId))
          .filter((q): q is CbcQuestion => Boolean(q))
      }))
  }));
}
