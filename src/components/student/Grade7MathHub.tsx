import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StudentProfile } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';

export interface Grade7PublishedLesson {
  id: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  title: string;
  difficulty: string;
  learningObjectives: string[];
  outcomeMappings: Array<{ outcomeCode: string; summary: string }>;
  prerequisites: string[];
  kenyanContext?: string;
  explanation: string;
  workedExamples: Array<{ problem: string; steps: string[]; answer: string }>;
  interactiveActivities: Array<{ type: string; instructions: string; mobileFriendlyTip?: string }>;
  practiceQuestions: Array<{
    id: string;
    type: string;
    prompt: string;
    options: string[];
    difficulty: string;
    inputMode?: 'OPTIONS' | 'TEXT' | 'MATCHING';
    matchingItems?: {
      left: Array<{ id: string; text: string }>;
      right: Array<{ id: string; text: string }>;
    };
  }>;
  publishedVersionId: string;
  publishedVersion: number;
  publishedAt: string;
  governanceOrigin: string;
}

export interface Grade7LessonProgress {
  learnerId: string;
  lessonId: string;
  gradeId: string;
  completed: boolean;
  scorePercentage: number;
  stars: number;
  attemptsCount: number;
  completedAt: string | null;
  lastAttemptedAt: string;
}

interface AnswerCheckResult {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  difficulty: string;
}

interface CompletionSummary {
  lessonId: string;
  correctCount: number;
  totalQuestions: number;
  scorePercentage: number;
  stars: number;
  xpEarned: number;
  questionResults: AnswerCheckResult[];
}

export interface Grade7MathHubProps {
  student: StudentProfile;
  language?: 'en' | 'sw';
  isGuestMode?: boolean;
  onStudentUpdated?: (student: StudentProfile) => void;
  onRequestSignUp?: () => void;
}

export const Grade7MathHub: React.FC<Grade7MathHubProps> = ({
  student,
  language = 'en',
  isGuestMode = false,
  onStudentUpdated,
  onRequestSignUp
}) => {
  const [lessons, setLessons] = useState<Grade7PublishedLesson[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, Grade7LessonProgress>>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedStrand, setSelectedStrand] = useState<string>('ALL');

  // Active lesson player state
  const [activeLesson, setActiveLesson] = useState<Grade7PublishedLesson | null>(null);
  const [playerStep, setPlayerStep] = useState<'LEARN' | 'PRACTICE' | 'COMPLETE'>('LEARN');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [matchingSelection, setMatchingSelection] = useState<Record<string, string>>({});
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<AnswerCheckResult | null>(null);
  const [checkedResults, setCheckedResults] = useState<Record<string, AnswerCheckResult>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<Array<{ questionId: string; selectedAnswer: any }>>([]);
  const [completing, setCompleting] = useState(false);
  const [completionSummary, setCompletionSummary] = useState<CompletionSummary | null>(null);
  const [isLocalGuestCompletion, setIsLocalGuestCompletion] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const targetGradeId = student.gradeId || 'grade-7';
  const gradeNumber = targetGradeId.replace(/^grade-/i, '') || '7';
  const gradeLabel = `Grade ${gradeNumber}`;
  const isGrade7 = targetGradeId === 'grade-7';

  const loadPublishedContent = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const isDemoOrLocalLearner =
        isGuestMode ||
        !student.id ||
        student.id.startsWith('demo-') ||
        student.id.startsWith('guest-') ||
        student.id.startsWith('local-') ||
        student.id.startsWith('student-');

      const [lessonsRes, progressRes] = await Promise.all([
        cbeApi.getPublishedLessons(targetGradeId, isGrade7 ? 'Mathematics' : undefined),
        isDemoOrLocalLearner
          ? Promise.resolve({ learnerId: student.id, progress: [] })
          : cbeApi.getPublishedLessonProgress(targetGradeId).catch(() => ({ learnerId: student.id, progress: [] }))
      ]);
      const publishedOnly = (lessonsRes.lessons || []).filter(
        l => l.governanceOrigin === 'ADMIN_PUBLISHED_GOVERNED'
      );
      setLessons(publishedOnly);
      const nextMap: Record<string, Grade7LessonProgress> = {};
      for (const p of progressRes.progress || []) {
        nextMap[p.lessonId] = p;
      }
      setProgressMap(nextMap);
    } catch (err: any) {
      setErrorMsg(err?.message || `Could not load ${gradeLabel} published lessons.`);
    } finally {
      setLoading(false);
    }
  }, [student.id, targetGradeId, isGrade7, gradeLabel, isGuestMode]);

  useEffect(() => {
    loadPublishedContent();
  }, [loadPublishedContent]);

  const strands = useMemo(() => {
    return Array.from(new Set(lessons.map(l => l.strand))).sort();
  }, [lessons]);

  const filteredLessons = useMemo(() => {
    if (selectedStrand === 'ALL') return lessons;
    return lessons.filter(l => l.strand === selectedStrand);
  }, [lessons, selectedStrand]);

  const completedCount = useMemo(() => {
    return lessons.filter(l => progressMap[l.id]?.completed).length;
  }, [lessons, progressMap]);

  const totalStars = useMemo(() => {
    return lessons.reduce((sum, l) => sum + (progressMap[l.id]?.stars || 0), 0);
  }, [lessons, progressMap]);

  const openLesson = (lesson: Grade7PublishedLesson) => {
    sound.playClick();
    setActiveLesson(lesson);
    setPlayerStep('LEARN');
    setQuestionIndex(0);
    setSelectedOption(null);
    setMatchingSelection({});
    setCurrentFeedback(null);
    setCheckedResults({});
    setSubmittedAnswers([]);
    setCompletionSummary(null);
    setIsLocalGuestCompletion(false);
    setPlayerError(null);
  };

  const closeLesson = () => {
    sound.playClick();
    setActiveLesson(null);
    setPlayerError(null);
  };

  const handleStartPractice = () => {
    sound.playClick();
    if (!activeLesson || activeLesson.practiceQuestions.length === 0) {
      handleFinishLesson([]);
      return;
    }
    setQuestionIndex(0);
    setSelectedOption(null);
    setMatchingSelection({});
    setCurrentFeedback(null);
    setCheckedResults({});
    setSubmittedAnswers([]);
    setIsLocalGuestCompletion(false);
    setPlayerError(null);
    setPlayerStep('PRACTICE');
  };

  const handleCheckAnswer = async () => {
    if (!activeLesson) return;
    const currentQ = activeLesson.practiceQuestions[questionIndex];
    if (!currentQ) return;

    const isMatching = currentQ.inputMode === 'MATCHING' || (currentQ.type === 'MATCHING' && Boolean(currentQ.matchingItems));
    let answerPayload: any = selectedOption;
    if (isMatching && currentQ.matchingItems) {
      const pairs = currentQ.matchingItems.left
        .map(l => ({ leftId: l.id, rightId: matchingSelection[l.id] || '' }))
        .filter(p => Boolean(p.rightId));
      if (pairs.length !== currentQ.matchingItems.left.length) return;
      answerPayload = pairs;
    } else if (!selectedOption || !selectedOption.trim()) {
      return;
    }

    setCheckingAnswer(true);
    setPlayerError(null);
    try {
      const result = await cbeApi.checkPublishedLessonAnswer(activeLesson.id, currentQ.id, answerPayload);
      setCurrentFeedback(result);
      setCheckedResults(prev => ({ ...prev, [currentQ.id]: result }));
      setSubmittedAnswers(prev => [
        ...prev.filter(a => a.questionId !== currentQ.id),
        { questionId: currentQ.id, selectedAnswer: answerPayload }
      ]);
      if (result.isCorrect) sound.playCorrect();
      else sound.playClick();
    } catch (err: any) {
      setPlayerError(err?.message || 'Unable to verify your answer right now. Please try again.');
    } finally {
      setCheckingAnswer(false);
    }
  };

  const buildLocalGuestSummary = (lesson: Grade7PublishedLesson): CompletionSummary => {
    const questionResults: AnswerCheckResult[] = lesson.practiceQuestions.map(q => {
      const existing = checkedResults[q.id];
      if (existing) return existing;
      return {
        questionId: q.id,
        isCorrect: false,
        correctAnswer: '',
        explanation: 'Sign up to save and review full lesson history.',
        difficulty: q.difficulty || 'CORE'
      };
    });
    const totalQuestions = questionResults.length;
    const correctCount = questionResults.filter(r => r.isCorrect).length;
    const scorePercentage =
      totalQuestions === 0 ? 100 : Math.round((correctCount / totalQuestions) * 100);
    const stars = scorePercentage >= 90 ? 3 : scorePercentage >= 60 ? 2 : scorePercentage > 0 ? 1 : 0;
    const xpEarned = 10 + correctCount * 10;
    return {
      lessonId: lesson.id,
      correctCount,
      totalQuestions,
      scorePercentage,
      stars,
      xpEarned,
      questionResults
    };
  };

  const applyLocalCompletion = (lesson: Grade7PublishedLesson) => {
    const summary = buildLocalGuestSummary(lesson);
    const now = new Date().toISOString();
    setCompletionSummary(summary);
    setIsLocalGuestCompletion(true);
    setProgressMap(prev => ({
      ...prev,
      [lesson.id]: {
        learnerId: student.id || 'guest',
        lessonId: lesson.id,
        gradeId: lesson.gradeId,
        completed: true,
        scorePercentage: summary.scorePercentage,
        stars: summary.stars,
        attemptsCount: (prev[lesson.id]?.attemptsCount || 0) + 1,
        completedAt: now,
        lastAttemptedAt: now
      }
    }));
    setPlayerStep('COMPLETE');
    sound.playCorrect();
  };

  const handleFinishLesson = async (finalAnswers: Array<{ questionId: string; selectedAnswer: string }>) => {
    if (!activeLesson) return;
    setCompleting(true);
    setPlayerError(null);

    const isDemoOrLocalLearner =
      isGuestMode ||
      !student.id ||
      student.id.startsWith('demo-') ||
      student.id.startsWith('guest-') ||
      student.id.startsWith('local-') ||
      student.id.startsWith('student-');

    if (isDemoOrLocalLearner) {
      applyLocalCompletion(activeLesson);
      setCompleting(false);
      return;
    }

    try {
      const res = await cbeApi.completePublishedLesson(activeLesson.id, finalAnswers);
      setCompletionSummary(res.summary);
      setIsLocalGuestCompletion(false);
      setProgressMap(prev => ({ ...prev, [activeLesson.id]: res.progress }));
      setPlayerStep('COMPLETE');
      sound.playCorrect();

      if (onStudentUpdated) {
        const alreadyCompleted = (student.completedMissionIds || []).includes(activeLesson.id);
        onStudentUpdated({
          ...student,
          xp: (student.xp || 0) + res.summary.xpEarned,
          completedMissionIds: alreadyCompleted
            ? student.completedMissionIds
            : [...(student.completedMissionIds || []), activeLesson.id]
        });
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (/401|auth|unauthorized|sign in|login/i.test(msg)) {
        applyLocalCompletion(activeLesson);
      } else {
        setPlayerError(msg || 'Could not save your lesson completion. Please try again.');
      }
    } finally {
      setCompleting(false);
    }
  };

  const handleNextQuestion = () => {
    if (!activeLesson) return;
    sound.playClick();
    if (questionIndex + 1 < activeLesson.practiceQuestions.length) {
      setQuestionIndex(i => i + 1);
      setSelectedOption(null);
      setMatchingSelection({});
      setCurrentFeedback(null);
      setPlayerError(null);
    } else {
      handleFinishLesson(submittedAnswers);
    }
  };

  // --- Full Interactive Lesson Player ---
  if (activeLesson) {
    const currentQ = activeLesson.practiceQuestions[questionIndex];
    const totalQ = activeLesson.practiceQuestions.length;

    return (
      <section
        data-testid="grade7-lesson-player"
        className="mb-6 bg-card border-2 border-line rounded-3xl p-4 sm:p-6 space-y-5 text-left shadow-sm"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <button
            type="button"
            onClick={closeLesson}
            className="px-3.5 py-2 rounded-xl bg-surface border border-line text-xs font-bold text-foreground hover:border-primary cursor-pointer min-h-[44px]"
          >
            ← {language === 'sw' ? `Rudi Masomo Gredi ya ${gradeNumber}` : `Back to ${gradeLabel} ${activeLesson.learningArea}`}
          </button>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary font-bold">
              {activeLesson.strand} · {activeLesson.subStrand}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface border border-line font-bold text-muted-foreground">
              {playerStep === 'LEARN' && 'Step 1: Learn'}
              {playerStep === 'PRACTICE' && `Step 2: Practice (${questionIndex + 1}/${totalQ})`}
              {playerStep === 'COMPLETE' && 'Step 3: Completed'}
            </span>
          </div>
        </div>

        {playerError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-bold">
            {playerError}
          </div>
        )}

        {/* STEP 1: LEARN */}
        {playerStep === 'LEARN' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-foreground">{activeLesson.title}</h2>
              <p className="text-xs text-muted-foreground mt-1">
                {gradeLabel} {activeLesson.learningArea} · Published v{activeLesson.publishedVersion}
              </p>
            </div>

            {activeLesson.learningObjectives.length > 0 && (
              <div className="bg-surface border border-line rounded-2xl p-4 space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wide text-primary">
                  {language === 'sw' ? 'Malengo ya Somo' : 'Learning Objectives'}
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                  {activeLesson.learningObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            {activeLesson.kenyanContext && (
              <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300/70 dark:border-emerald-800 rounded-2xl p-4 space-y-1">
                <h3 className="text-xs font-black uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                  Kenyan Real-Life Context
                </h3>
                <p className="text-sm text-foreground leading-relaxed">{activeLesson.kenyanContext}</p>
              </div>
            )}

            <div className="bg-surface border border-line rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wide text-foreground">
                Lesson Explanation
              </h3>
              <p className="text-sm sm:text-base text-foreground leading-relaxed whitespace-pre-line">
                {activeLesson.explanation}
              </p>
            </div>

            {activeLesson.workedExamples.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wide text-foreground">
                  Worked Examples
                </h3>
                {activeLesson.workedExamples.map((ex, idx) => (
                  <div key={idx} className="bg-surface border border-line rounded-2xl p-4 space-y-2">
                    <p className="text-sm font-bold text-foreground">{ex.problem}</p>
                    <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground">
                      {ex.steps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                    <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 pt-1">
                      Answer: {ex.answer}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeLesson.interactiveActivities.length > 0 && (
              <div className="bg-surface border border-line rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wide text-foreground">
                  Try It Yourself
                </h3>
                {activeLesson.interactiveActivities.map((act, idx) => (
                  <div key={idx} className="space-y-1 text-sm">
                    <p className="text-foreground">{act.instructions}</p>
                    {act.mobileFriendlyTip && (
                      <p className="text-xs text-muted-foreground">Tip: {act.mobileFriendlyTip}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                data-testid="start-grade7-practice-btn"
                onClick={handleStartPractice}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-cta text-on-cta font-black text-sm hover:opacity-95 cursor-pointer min-h-[48px]"
              >
                {totalQ > 0
                  ? `Start Practice (${totalQ} Questions) →`
                  : 'Complete Lesson →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PRACTICE QUESTIONS */}
        {playerStep === 'PRACTICE' && currentQ && (
          <div className="space-y-4">
            {/* Progress bar */}
            <div className="w-full h-2.5 bg-surface rounded-full overflow-hidden border border-line">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${Math.round(((questionIndex + (currentFeedback ? 1 : 0)) / Math.max(1, totalQ)) * 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-muted-foreground">
                Question {questionIndex + 1} of {totalQ}
              </span>
              <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-surface border border-line text-foreground">
                {currentQ.difficulty}
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-foreground leading-snug">
              {currentQ.prompt}
            </h3>

            {currentQ.inputMode === 'MATCHING' && currentQ.matchingItems ? (
              <div className="space-y-2.5" data-testid="grade7-matching-input">
                {currentQ.matchingItems.left.map(leftItem => (
                  <div
                    key={leftItem.id}
                    className="p-3 rounded-2xl border-2 border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <span className="font-bold text-sm text-foreground">{leftItem.text}</span>
                    <select
                      aria-label={`Match for ${leftItem.text}`}
                      disabled={Boolean(currentFeedback) || checkingAnswer}
                      value={matchingSelection[leftItem.id] || ''}
                      onChange={e =>
                        setMatchingSelection(prev => ({ ...prev, [leftItem.id]: e.target.value }))
                      }
                      className="bg-card border border-line rounded-xl px-3 py-2 text-sm font-semibold text-foreground min-h-[44px]"
                    >
                      <option value="">Select match...</option>
                      {currentQ.matchingItems!.right.map(rightItem => (
                        <option key={rightItem.id} value={rightItem.id}>
                          {rightItem.text}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ) : currentQ.options.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQ.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = selectedOption === opt;
                  const isCorrectOption = currentFeedback && opt === currentFeedback.correctAnswer;
                  const isWrongSelection = currentFeedback && isSelected && !currentFeedback.isCorrect;

                  let stateClasses = 'bg-surface border-line text-foreground hover:border-primary';
                  if (isCorrectOption) {
                    stateClasses = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                  } else if (isWrongSelection) {
                    stateClasses = 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200';
                  } else if (isSelected) {
                    stateClasses = 'bg-primary/10 border-primary text-foreground ring-2 ring-primary/30';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(currentFeedback) || checkingAnswer}
                      onClick={() => {
                        sound.playClick();
                        setSelectedOption(opt);
                      }}
                      className={`p-3.5 rounded-2xl border-2 text-left font-bold text-sm transition-all cursor-pointer min-h-[52px] flex items-center gap-3 disabled:cursor-default ${stateClasses}`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-card border border-line flex items-center justify-center text-xs font-black shrink-0">
                        {letter}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2" data-testid="grade7-text-answer-wrapper">
                <input
                  type="text"
                  data-testid="grade7-text-answer-input"
                  disabled={Boolean(currentFeedback) || checkingAnswer}
                  value={selectedOption || ''}
                  onChange={e => setSelectedOption(e.target.value)}
                  placeholder="Type your answer..."
                  aria-label="Type your answer"
                  className="w-full p-3.5 rounded-2xl border-2 border-line bg-surface text-foreground font-bold text-sm min-h-[52px] focus:outline-none focus:border-primary"
                />
              </div>
            )}

            {currentFeedback && (
              <div
                data-testid="grade7-answer-feedback"
                className={`p-4 rounded-2xl border-2 space-y-1 ${
                  currentFeedback.isCorrect
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="text-sm font-black">
                  {currentFeedback.isCorrect ? '✓ Correct! Well done!' : `Not quite — Correct answer: ${currentFeedback.correctAnswer}`}
                </div>
                <p className="text-xs leading-relaxed">{currentFeedback.explanation}</p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              {!currentFeedback ? (
                <button
                  type="button"
                  data-testid="submit-grade7-answer-btn"
                  disabled={
                    checkingAnswer ||
                    (currentQ.inputMode === 'MATCHING' && currentQ.matchingItems
                      ? currentQ.matchingItems.left.some(l => !matchingSelection[l.id])
                      : !selectedOption || !selectedOption.trim())
                  }
                  onClick={handleCheckAnswer}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-cta text-on-cta font-black text-sm cursor-pointer disabled:opacity-40 min-h-[48px]"
                >
                  {checkingAnswer ? 'Checking...' : 'Check Answer'}
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="next-grade7-question-btn"
                  disabled={completing}
                  onClick={handleNextQuestion}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-primary text-white font-black text-sm cursor-pointer disabled:opacity-40 min-h-[48px]"
                >
                  {completing
                    ? 'Saving Progress...'
                    : questionIndex + 1 < totalQ
                      ? 'Next Question →'
                      : 'Finish & Save Progress →'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: LESSON COMPLETE */}
        {playerStep === 'COMPLETE' && completionSummary && (
          <div data-testid="grade7-lesson-complete" className="space-y-4 text-center py-2">
            <div className="text-4xl">
              {'★'.repeat(completionSummary.stars)}
              {'☆'.repeat(Math.max(0, 3 - completionSummary.stars))}
            </div>
            <h3 className="text-2xl font-black text-foreground">Lesson Complete!</h3>
            <p className="text-sm text-muted-foreground">
              You scored <strong className="text-foreground">{completionSummary.correctCount}/{completionSummary.totalQuestions}</strong> ({completionSummary.scorePercentage}%) and earned{' '}
              <strong className="text-primary">+{completionSummary.xpEarned} XP</strong>.
            </p>

            <div className="text-left space-y-2 max-w-xl mx-auto">
              {completionSummary.questionResults.map((qr, idx) => (
                <div key={qr.questionId} className="bg-surface border border-line rounded-xl p-3 text-xs">
                  <div className="font-bold text-foreground">
                    Q{idx + 1} ({qr.difficulty}):{' '}
                    <span className={qr.isCorrect ? 'text-emerald-600' : 'text-rose-600'}>
                      {qr.isCorrect ? 'Correct' : `Incorrect (Answer: ${qr.correctAnswer})`}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-0.5">{qr.explanation}</p>
                </div>
              ))}
            </div>

            {isLocalGuestCompletion && (
              <div
                data-testid="guest-signup-cta"
                className="max-w-xl mx-auto rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 text-left space-y-2"
              >
                <div className="font-black text-sm text-foreground">
                  {language === 'sw'
                    ? 'Hifadhi matokeo yako kwa kufungua akaunti!'
                    : 'Save your progress by signing up!'}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {language === 'sw'
                    ? 'Umekamilisha somo hili kama mgeni. Fungua akaunti ya bure ili kuhifadhi nyota zako, XP, na maendeleo ya masomo.'
                    : 'You finished this lesson in guest mode. Create a free account to save your stars, XP, and progress across devices.'}
                </p>
                {onRequestSignUp && (
                  <button
                    type="button"
                    data-testid="guest-signup-btn"
                    onClick={() => {
                      sound.playClick();
                      onRequestSignUp();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-primary text-white font-black text-xs cursor-pointer min-h-[40px]"
                  >
                    {language === 'sw' ? 'Jisajili Kuhifadhi Maendeleo' : 'Sign Up to Save Progress'}
                  </button>
                )}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={closeLesson}
                className="px-6 py-3 rounded-2xl bg-cta text-on-cta font-black text-sm cursor-pointer min-h-[48px]"
              >
                Back to {gradeLabel} {activeLesson.learningArea}
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  // Hide hub cleanly on non-Grade-7 grades when no published lessons exist yet
  if (!isGrade7 && !loading && !errorMsg && lessons.length === 0) {
    return null;
  }

  // --- Published Curriculum Discovery & Lesson Catalogue ---
  return (
    <section
      data-testid="grade7-math-hub"
      className="mb-6 bg-[#FFFDF2] dark:bg-slate-900 border-2 border-[#14532D]/25 dark:border-slate-700 rounded-3xl p-4 sm:p-6 space-y-4 text-left shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#14532D] text-[#FFFDF2]">
              {isGrade7 ? 'Junior School · Grade 7' : `CBC Curriculum · ${gradeLabel}`}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#14532D]">
              {isGrade7 ? 'KICD Mathematics' : 'Published Lessons'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1.5">
            {isGrade7
              ? (language === 'sw' ? 'Hisabati — Gredi ya 7' : 'Grade 7 Mathematics')
              : (language === 'sw' ? `Masomo Yaliyochapishwa — Gredi ya ${gradeNumber}` : `${gradeLabel} Published Lessons`)}
          </h2>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5">
            {lessons.length > 0
              ? `${completedCount} of ${lessons.length} published lesson(s) completed · ${totalStars} ★ earned`
              : 'Published KICD Grade 7 Mathematics lessons appear here as soon as administrators approve and publish them.'}
          </p>
        </div>

        {lessons.length > 0 && (
          <div className="w-full sm:w-44 space-y-1">
            <div className="flex justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
              <span>Progress</span>
              <span>{Math.round((completedCount / lessons.length) * 100)}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#14532D] dark:bg-[#FACC15] transition-all"
                style={{ width: `${Math.round((completedCount / lessons.length) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="grade7-math-loading">
          {[1, 2].map(n => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-900 dark:text-rose-200 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={loadPublishedContent}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !errorMsg && lessons.length === 0 && (
        <div
          data-testid="grade7-math-empty"
          className="p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-[#14532D]/20 dark:border-slate-700 text-center space-y-2"
        >
          <div className="text-sm font-black text-[#14532D] dark:text-[#FACC15]">
            {language === 'sw'
              ? 'Masomo ya Hisabati ya Gredi ya 7 Yanakaguliwa'
              : 'Grade 7 Mathematics Lessons Are Under Review'}
          </div>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 max-w-lg mx-auto leading-relaxed">
            {language === 'sw'
              ? 'Walimu na wakaguzi wa Jifuno wanakagua masomo mapya ya KICD ya Gredi ya 7 ili kuhakikisha usahihi wa hali ya juu. Yataonekana hapa pindi yatakapochapishwa rasmi.'
              : 'Jifuno curriculum reviewers are verifying the new KICD Grade 7 Mathematics lessons before publication. Once published, your lessons, practice questions, and progress tracker will appear right here.'}
          </p>
        </div>
      )}

      {!loading && !errorMsg && lessons.length > 0 && (
        <>
          {strands.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedStrand('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  selectedStrand === 'ALL'
                    ? 'bg-primary text-white'
                    : 'bg-surface border border-line text-muted-foreground hover:text-foreground'
                }`}
              >
                All Strands ({lessons.length})
              </button>
              {strands.map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStrand(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedStrand === st
                      ? 'bg-primary text-white'
                      : 'bg-surface border border-line text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="grade7-lesson-list">
            {filteredLessons.map(lesson => {
              const prog = progressMap[lesson.id];
              return (
                <div
                  key={lesson.id}
                  className="bg-surface border border-line rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-primary/60 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase">
                      <span className="text-primary">{lesson.strand} · {lesson.subStrand}</span>
                      {prog?.completed ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          ✓ {prog.scorePercentage}% · {'★'.repeat(prog.stars)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{lesson.practiceQuestions.length} Qs</span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-foreground leading-snug">{lesson.title}</h3>
                    {lesson.learningObjectives[0] && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {lesson.learningObjectives[0]}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openLesson(lesson)}
                    className="w-full py-2.5 px-4 rounded-xl bg-cta text-on-cta text-xs font-black hover:opacity-95 cursor-pointer min-h-[44px]"
                  >
                    {prog?.completed ? 'Review & Practise Again →' : 'Start Lesson →'}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
