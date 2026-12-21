import React from 'react';
import { LearningSessionResult } from '../../../types/cbe.js';
import { QuizSkeleton } from '../../common/Skeletons.js';
import { lazyWithRetry } from '../../../utils/chunkRecovery.js';

const DuolingoLessonModal = lazyWithRetry(() =>
  import('../../session/DuolingoLessonModal.js').then(m => ({ default: m.DuolingoLessonModal }))
);

export interface FirstLessonStepProps {
  missionId: string;
  gradeId?: string;
  learnerName: string;
  language: 'en' | 'sw';
  onClose: () => void;
  onCompleted: (result: LearningSessionResult) => void;
}

export const FirstLessonStep: React.FC<FirstLessonStepProps> = ({
  missionId,
  gradeId,
  learnerName,
  language,
  onClose,
  onCompleted
}) => (
  <div className="fixed inset-0 z-50 bg-background flex flex-col justify-between">
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <QuizSkeleton />
        </div>
      }
    >
      <DuolingoLessonModal
        isOpen={true}
        missionId={missionId}
        gradeId={gradeId}
        studentId="guest-learner"
        studentName={learnerName || 'Learner'}
        initialHearts={5}
        maxQuestions={5}
        fixedRewards={{ xp: 25, coins: 10 }}
        onClose={onClose}
        onMissionCompleted={onCompleted}
        language={language}
      />
    </React.Suspense>
  </div>
);
