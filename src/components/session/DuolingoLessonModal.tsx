import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Question, LearningSessionResult } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { QuestionRenderer } from '../questions/QuestionRenderer.js';
import { evaluateAnswer, resolveCorrectAnswerText, normalizeQuestion, hasUsableAnswerKey } from '../../utils/answerValidation.js';
import { validateQuestion } from '../../utils/questionValidator.js';
import { QuestionErrorBoundary } from '../common/QuestionErrorBoundary.js';
import { ReportProblemModal } from '../common/ReportProblemModal.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { triggerGradeCelebration } from '../../motion/motionPresets.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { Buddy, BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../mascot/Buddy.js';
import { JifunoMascot } from '../mascot/JifunoMascot.js';
import { StorybookScene } from '../illustrations/StorybookScenes.js';
import { getOnboardingState } from '../../services/onboardingStorage.js';
import {
  getQuestionCountForGrade,
  XP_PER_CORRECT_ANSWER,
  XP_PERFECT_LESSON_BONUS
} from '../../utils/lessonStateMachine.js';
import { QuizSkeleton } from '../common/Skeletons.js';
import { CheckIcon, CloseIcon, StarIcon, TrophyIcon, FlameIcon, BoltIcon, CoinIcon, SparklesIcon, LightbulbIcon, ArrowRightIcon, SpeakerIcon, SpeakerMuteIcon, CelebrationBurst, HeartIcon } from '../common/JifunoIcons.js';
import { AnswerFeedback } from '../common/AnswerFeedback.js';
import { ChunkyButton, LessonProgressBar, StatChip } from '../ui/index.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { prefetchNextQuest } from '../../utils/perfCache.js';
import {
  readAloudController,
  getReadAloudPolicy,
  ReadAloudPart,
  ReadAloudSpeed,
  ReadAloudStatus
} from '../../utils/readAloud.js';


const ENCOURAGING_CORRECT_EN = ['Correct!', 'Great work!', 'You nailed it!', 'Brilliant thinking!'];
const ENCOURAGING_CORRECT_SW = ['Hongera!', 'Kazi nzuri!', 'Umeipata!', 'Fikra nzuri sana!'];
const ENCOURAGING_WRONG_EN = "Almost! Let's learn this one.";
const ENCOURAGING_WRONG_SW = 'Karibu upate! Tujifunze hili.';

interface Props {
  isOpen: boolean;
  missionId: string | null;
  studentId: string;
  studentName?: string;
  initialHearts?: number;
  maxQuestions?: number;
  fixedRewards?: { xp: number; coins: number };
  onHeartsChange?: (hearts: number) => void;
  onClose: () => void;
  onMissionCompleted: (result: LearningSessionResult, serverStudent?: any) => void;
  onOpenPractice?: () => void;
  language?: 'en' | 'sw';
}

export const DuolingoLessonModal: React.FC<Props> = ({
  isOpen,
  missionId,
  studentId,
  studentName = 'Amina',
  initialHearts = 5,
  maxQuestions,
  fixedRewards,
  onHeartsChange,
  onClose,
  onMissionCompleted,
  onOpenPractice,
  language = 'en'
}) => {
  const gradeUI = useGradeUI();
  const reducedMotion = useReducedMotionPreference();

  const getInitialHearts = (): number => {
    return Math.min(5, Math.max(1, initialHearts ?? 5));
  };

  const [loading, setLoading] = useState(true);
  const [questTitle, setQuestTitle] = useState('Learning Mission');
  const [questSwahiliTitle, setQuestSwahiliTitle] = useState('');
  const [xpReward, setXpReward] = useState(25);
  const [coinReward, setCoinReward] = useState(10);

  // Question Queue (re-queues wrong questions at most once at the end)
  const [queue, setQueue] = useState<Question[]>([]);
  const [retriedIds, setRetriedIds] = useState<string[]>([]);
  const [totalInitialCount, setTotalInitialCount] = useState(1);
  const [solvedCount, setSolvedCount] = useState(0);
  const [mistakesCount, setMistakesCount] = useState(0);

  const buddyId = getBuddyForGrade(gradeUI.grade);
  const buddyMeta = BUDDY_META[buddyId];
  let buddyAccessory: BuddyAccessory = 'none';
  try {
    buddyAccessory = getOnboardingState().guestProgress?.buddyAccessory || 'none';
  } catch {
    buddyAccessory = 'none';
  }

  // Current answering state
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [readStatus, setReadStatus] = useState<ReadAloudStatus>('idle');
  const [activeReadPart, setActiveReadPart] = useState<ReadAloudPart>(null);
  const [readSpeed, setReadSpeed] = useState<ReadAloudSpeed>(() =>
    getReadAloudPolicy(gradeUI.grade).defaultSpeed
  );
  const [audioFallbackNotice, setAudioFallbackNotice] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [attemptId, setAttemptId] = useState<string>(() => `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const questionStartTime = React.useRef<number>(Date.now());
  const lessonStartTime = React.useRef<number>(Date.now());
  const submittedAnswersRef = React.useRef<{
    questionId: string;
    selectedAnswer: any;
    timeSpentSeconds: number;
    usedHint: boolean;
  }[]>([]);
  const sessionNonceRef = React.useRef<string>(`sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const sessionSubmittedRef = React.useRef<boolean>(false);

  // Hearts tracking (persisted and strictly consistent)
  const [hearts, setHearts] = useState<number>(getInitialHearts);
  const [isOutOfHearts, setIsOutOfHearts] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(false);

  // End of session summary state
  const [isComplete, setIsComplete] = useState(false);
  const [earnedStars, setEarnedStars] = useState(3);

  // Teach cards phase (for lessons with direct concept instructions)
  const [teachCards, setTeachCards] = useState<any[]>([]);
  const [currentTeachCardIdx, setCurrentTeachCardIdx] = useState(0);
  const [isTeaching, setIsTeaching] = useState(false);

  useEffect(() => {
    if (isOpen && missionId) {
      loadQuestData(missionId);
    }
  }, [isOpen, missionId]);

  // Phase 1 Optimization: Prefetch next quest when user reaches last remaining question
  useEffect(() => {
    if (isOpen && missionId && queue.length === 1) {
      const match = missionId.match(/^(.*?)(\d+)$/);
      if (match) {
        const prefix = match[1];
        const num = parseInt(match[2], 10);
        const nextId = `${prefix}${String(num + 1).padStart(match[2].length, '0')}`;
        prefetchNextQuest(nextId, () => cbeApi.getMissionDetails(nextId));
      }
    }
  }, [isOpen, missionId, queue.length]);

  const loadQuestData = async (mId: string) => {
    setLoading(true);
    setAnswerSubmitted(false);
    setIsCurrentCorrect(null);
    setActiveHint(null);
    setIsComplete(false);
    setSolvedCount(0);
    setMistakesCount(0);
    submittedAnswersRef.current = [];
    sessionNonceRef.current = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionSubmittedRef.current = false;
    const initH = getInitialHearts();
    setHearts(initH);
    if (onHeartsChange) onHeartsChange(initH);
    setIsOutOfHearts(initH === 0);
    setCurrentTeachCardIdx(0);

    try {
      const data = await cbeApi.getMissionDetails(mId);
      const isKisw = Boolean(mId.includes('kisw') || data.mission.subStrandId?.includes('kisw'));
      setQuestTitle(isKisw && data.mission.swahiliTitle ? data.mission.swahiliTitle : data.mission.title);
      setQuestSwahiliTitle('');
      setXpReward(fixedRewards?.xp ?? (data.mission.xpReward || 25));
      setCoinReward(fixedRewards?.coins ?? (data.mission.coinReward || 10));
      const allNormalized = (data.questions || []).map(q => normalizeQuestion(q));
      const questionLimit =
        maxQuestions && maxQuestions > 0 ? maxQuestions : getQuestionCountForGrade(gradeUI.grade);
      const normalizedQuestions = allNormalized.slice(0, Math.max(1, questionLimit));
      setQueue(normalizedQuestions);
      setRetriedIds([]);
      setTotalInitialCount(normalizedQuestions.length);

      if (data.lesson?.teachCards && data.lesson.teachCards.length > 0) {
        setTeachCards(data.lesson.teachCards);
        setIsTeaching(true);
      } else {
        setTeachCards([]);
        setIsTeaching(false);
      }
    } catch (err) {
      console.error('Failed to load quest questions:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !missionId) return null;

  const currentQ = queue[0];
  const isKisw = language === 'sw' || Boolean(missionId?.includes('kisw') || currentQ?.subStrandId?.includes('kisw'));

  // Answer validation and human-readable answer label from universal evaluator
  const checkIsCorrect = (q: Question, ans: any): boolean => {
    return evaluateAnswer(q, ans);
  };

  const getCorrectAnswerLabel = (q: Question): string => {
    return resolveCorrectAnswerText(q);
  };

  const getFirstSentence = (text?: string): string => {
    if (!text) return '';
    const cleaned = text.trim();
    const match = cleaned.match(/^.*?[.!?](?:\s|$)/);
    return match ? match[0].trim() : cleaned;
  };

  const handleQuickRefill = () => {
    // Switch into no-heart-loss Practice Mode rather than granting an un-earned 5-heart refill
    sound.playClick();
    setIsPracticeMode(true);
    setIsOutOfHearts(false);
  };

  const handleCheckAnswer = () => {
    if (!currentQ || currentAnswer === null || currentAnswer === undefined || currentAnswer === '') return;
    sound.playClick();

    if (!hasUsableAnswerKey(currentQ)) {
      console.error(`[Grading Error] Question ${currentQ.id} has no usable answer key! Skipping.`);
      setSkippedNotice(`Question ${currentQ.id} had an invalid answer key and was skipped.`);
      handleNextQuestion();
      return;
    }

    const timeMs = Math.max(100, Date.now() - questionStartTime.current);
    const correct = evaluateAnswer(currentQ, currentAnswer);
    setIsCurrentCorrect(correct);
    setAnswerSubmitted(true);
    if (!reducedMotion && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }

    // Record answer for authoritative session submission at lesson end
    const timeSpentSeconds = Math.max(1, Math.round(timeMs / 1000));
    const existingIdx = submittedAnswersRef.current.findIndex(a => a.questionId === currentQ.id);
    const answerEntry = {
      questionId: currentQ.id,
      selectedAnswer: currentAnswer,
      timeSpentSeconds,
      usedHint: Boolean(activeHint)
    };
    if (existingIdx >= 0) {
      submittedAnswersRef.current[existingIdx] = answerEntry;
    } else {
      submittedAnswersRef.current.push(answerEntry);
    }

    // Step 2: Invoke authoritative check-answer (server resolves canonical question) & log attempt
    cbeApi.checkAnswer({
      learnerId: studentId,
      questionId: currentQ.id,
      selectedAnswer: currentAnswer,
      timeMs
    }).catch(err => {
      console.warn('[Check Answer Service Notice]:', err);
      cbeApi.logAttempt({
        learnerId: studentId,
        questionId: currentQ.id,
        isCorrect: correct,
        timeMs
      }).catch(logErr => {
        console.warn('[Attempts Logging]: Background attempt logging deferred:', logErr);
      });
    });

    if (correct) {
      sound.playCorrect();
      setSolvedCount(prev => prev + 1);
      triggerGradeCelebration(gradeUI.grade, reducedMotion);
    } else {
      sound.playIncorrect();
      setMistakesCount(prev => prev + 1);

      // Lose one heart only on a wrong answer in normal mode (practice mode never deducts hearts)
      if (!isPracticeMode) {
        const nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        try {
          localStorage.setItem('jifuno_hearts', String(nextHearts));
        } catch (e) {}
        if (onHeartsChange) {
          onHeartsChange(nextHearts);
        }
        if (studentId) {
          cbeApi.updateStudentHearts(studentId, nextHearts).catch(() => {});
        }

        if (nextHearts === 0) {
          setIsOutOfHearts(true);
        }
      }
    }
  };

  const handleNextQuestion = () => {
    sound.playClick();
    setAnswerSubmitted(false);
    setActiveHint(null);
    setCurrentAnswer(null);

    if (isCurrentCorrect) {
      // Dequeue finished question
      const remaining = queue.slice(1);
      if (remaining.length === 0) {
        // All questions completed!
        finishSession();
      } else {
        setQueue(remaining);
      }
    } else if (currentQ && !retriedIds.includes(currentQ.id)) {
      // Wrong answer returns AT MOST ONCE at the end so every child finishes cleanly
      setRetriedIds(prev => [...prev, currentQ.id]);
      const reordered = [...queue.slice(1), currentQ];
      setQueue(reordered);
    } else {
      const remaining = queue.slice(1);
      if (remaining.length === 0) {
        finishSession();
      } else {
        setQueue(remaining);
      }
    }
    setIsCurrentCorrect(null);
  };

  // Stop speech cleanly on question change/unmount; Grade 3 auto-reads new question
  useEffect(() => {
    readAloudController.stop();
    setIsSpeaking(false);
    setReadStatus('idle');
    setActiveReadPart(null);
    setAudioFallbackNotice(null);
    questionStartTime.current = Date.now();
    setAttemptId(`att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);

    const policy = getReadAloudPolicy(gradeUI.grade);
    if (isOpen && currentQ && !isComplete && !loading && !isTeaching && policy.autoPlay) {
      readAloudController.speakQuestionParts({
        lessonId: missionId || undefined,
        scenario: currentQ.storyScenario,
        question: currentQ.prompt,
        options: (currentQ.options || []).map(o => o.text),
        lang: currentQ.subStrandId?.includes('kisw') || currentQ.id?.includes('-kisw-') ? 'sw' : language,
        speed: readSpeed,
        onPartChange: setActiveReadPart,
        onStateChange: st => {
          setReadStatus(st);
          setIsSpeaking(st === 'speaking');
        },
        onFallbackNotice: setAudioFallbackNotice
      });
    }

    return () => {
      readAloudController.stop();
    };
  }, [currentQ?.id, isOpen, isComplete, loading, isTeaching]);

  const handleReadAloud = () => {
    if (!currentQ) return;
    sound.playClick();
    if (readStatus === 'speaking') {
      readAloudController.stop();
      setIsSpeaking(false);
      setReadStatus('idle');
      return;
    }

    const useSw =
      language === 'sw' ||
      Boolean(currentQ.subStrandId?.includes('kisw') || currentQ.id?.includes('-kisw-'));

    readAloudController.speakQuestionParts({
      lessonId: missionId || undefined,
      scenario: currentQ.storyScenario,
      question: currentQ.prompt,
      options: (currentQ.options || []).map(o => o.text),
      lang: useSw ? 'sw' : 'en',
      speed: readSpeed,
      onPartChange: setActiveReadPart,
      onStateChange: st => {
        setReadStatus(st);
        setIsSpeaking(st === 'speaking');
      },
      onFallbackNotice: setAudioFallbackNotice
    });
  };

  const handleUseHint = () => {
    if (!currentQ || activeHint) return;
    sound.playClick();
    const isKisw = Boolean(
      currentQ.subStrandId?.includes('kisw') ||
      currentQ.id?.includes('-kisw-')
    );
    const hintText = (isKisw && currentQ.swahiliSocraticHint)
      ? currentQ.swahiliSocraticHint
      : (currentQ.socraticHint || 'Think carefully about the clues in the problem.');
    setActiveHint(hintText);
  };

  const finishSession = async () => {
    if (sessionSubmittedRef.current) return;
    sessionSubmittedRef.current = true;

    sound.playLevelUp();
    const stars = mistakesCount === 0 ? 3 : mistakesCount <= 2 ? 2 : 1;
    const computedXp =
      fixedRewards?.xp ??
      totalInitialCount * XP_PER_CORRECT_ANSWER + (mistakesCount === 0 ? XP_PERFECT_LESSON_BONUS : 0);
    setXpReward(computedXp);
    setEarnedStars(stars);
    setIsComplete(true);

    const localFallbackResult: LearningSessionResult = {
      sessionId: sessionNonceRef.current || `session-${Date.now()}`,
      studentId,
      missionId: missionId!,
      scorePercentage: Math.max(0, Math.min(100, Math.round((totalInitialCount / Math.max(1, totalInitialCount + mistakesCount)) * 100))),
      correctAnswersCount: totalInitialCount,
      totalQuestions: totalInitialCount,
      xpEarned: computedXp,
      coinsEarned: coinReward,
      heartsRemaining: hearts,
      streakMaintained: true,
      leveledUp: false,
      unlockedAchievements: [],
      completedAt: new Date().toISOString()
    };

    if (studentId && missionId) {
      try {
        const res = await cbeApi.submitSession({
          studentId,
          missionId,
          answers: submittedAnswersRef.current,
          heartsRemaining: hearts,
          sessionNonce: sessionNonceRef.current
        });
        if (res?.success && !res.fromFallback && res.result) {
          setXpReward(res.result.xpEarned);
          setCoinReward(res.result.coinsEarned);
          onMissionCompleted(res.result, res.student);
          return;
        }
      } catch (err) {
        console.warn('[Session Submission] Falling back to local session summary:', err);
      }
    }

    onMissionCompleted(localFallbackResult);
  };

  // Content Integrity: Handle invalid question skipping safely
  const [skippedNotice, setSkippedNotice] = useState<string | null>(null);

  const handleSkipInvalidQuestion = (qId: string, reason?: string) => {
    console.warn(`[Content Integrity] Skipping invalid question ${qId}: ${reason || 'unspecified'}`);
    const noticeText = language === 'sw' ? 'Hebu tujaribu swali lifuatalo' : "Let's try the next one";
    setSkippedNotice(noticeText);
    setTimeout(() => {
      setSkippedNotice(null);
    }, 3000);

    sound.playClick();
    setCurrentAnswer(null);
    setAnswerSubmitted(false);
    setIsCurrentCorrect(null);
    setActiveHint(null);

    setQueue(prev => {
      const remaining = prev.filter(q => q.id !== qId);
      if (remaining.length === 0) {
        finishSession();
      }
      return remaining;
    });
  };

  // Pre-validate current question: if invalid, automatically skip so learner is never stuck
  useEffect(() => {
    if (currentQ && !isComplete && !loading && !isTeaching) {
      const validationError = validateQuestion(currentQ);
      if (validationError) {
        handleSkipInvalidQuestion(currentQ.id, validationError);
      }
    }
  }, [currentQ?.id, isComplete, loading, isTeaching]);

  // Progress Bar: Fills smoothly on each correct answer
  const progressPercent = Math.min(
    100,
    Math.max(8, Math.round((solvedCount / Math.max(1, totalInitialCount)) * 100))
  );

  const modalTokens = getGradeUiTokens(gradeUI.grade);

  return (
    <div
      style={{ backgroundColor: modalTokens.pageBg, color: modalTokens.headingText }}
      className="fixed inset-0 z-50 flex flex-col select-none animate-fade-in overflow-hidden transition-colors"
    >
      {/* 1. Full-Screen Focus Top Bar */}
      <div
        style={{
          backgroundColor: modalTokens.surfaceBg,
          borderBottomColor: modalTokens.neutralBorder,
          color: modalTokens.headingText
        }}
        className="px-4 md:px-8 py-3.5 flex items-center justify-between gap-4 shrink-0 border-b-2 transition-colors"
      >
        {/* Close Button (56px touch target) */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            if (confirm(language === 'sw' ? 'Ungependa kutoka? Utapoteza maendeleo ya sasa.' : 'Quit session? You will lose current progress.')) {
              onClose();
            }
          }}
          className={`w-14 h-14 min-w-[56px] min-h-[56px] text-2xl font-black rounded-2xl transition-all cursor-pointer flex items-center justify-center focus:outline-none focus-visible:ring-2 ${
            gradeUI.isGrade3
              ? 'text-[#1A1A2E] hover:bg-[#FFD84D] focus-visible:ring-[#5B2EFF]'
              : gradeUI.isGrade4
              ? 'text-white hover:bg-[#6A4DFF] focus-visible:ring-[#FFC400]'
              : gradeUI.isGrade5
              ? 'text-white hover:bg-[#26225E] border-2 border-[#0D0D0D] rounded-[12px]'
              : gradeUI.isGrade6
              ? 'text-[#161622] hover:bg-[#CFC7FF] border border-[#D6D6E2] rounded-[14px]'
              : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover focus-visible:ring-primary'
          }`}
          aria-label="Exit Lesson"
        >
          ✕
        </button>

        {/* Smooth Animated Progress Bar */}
        <div className="flex-1 max-w-xl mx-2">
          <LessonProgressBar
            progress={progressPercent}
            grade={gradeUI.grade}
            label={language === 'sw' ? 'Maendeleo ya somo' : 'Lesson progress'}
          />
        </div>

        {/* Hearts HUD */}
        <span className="sr-only">❤️</span>
        <div className="flex items-center gap-2" aria-label={`❤️ ${hearts} hearts`}>
          <StatChip type="hearts" value={hearts} grade={gradeUI.grade} label={`${hearts} hearts`} />
        </div>
      </div>

      {/* 2. Main Question Body (One question per screen, big tap targets, centered max-w-[720px] column) */}
      <div
        className="flex-1 overflow-y-auto px-4 md:px-6 pt-3 pb-8 flex flex-col items-center justify-start"
        style={{ scrollbarGutter: 'stable' }}
      >
        <div className="w-full max-w-[720px] mx-auto space-y-4">
          {loading ? (
            <div className="w-full py-4"><QuizSkeleton /></div>
          ) : isComplete ? (
            /* 3. End of Lesson Celebration Screen (<2s animation, 3 stat tiles: XP, Accuracy, Shilingi) */
            <div className="text-center space-y-5 py-5 max-w-md mx-auto">
              <motion.div
                initial={reducedMotion ? undefined : { scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45 }}
                className="flex flex-col items-center justify-center gap-2"
              >
                <Buddy
                  character={buddyId}
                  emotion="celebrating"
                  size="lg"
                  accessory={buddyAccessory}
                  ariaLabel={`${buddyMeta.name} celebrating`}
                />
                <span
                  className="px-3.5 py-1 rounded-full text-xs font-extrabold border-2"
                  style={{
                    backgroundColor: modalTokens.chipBg,
                    borderColor: modalTokens.chipBorder,
                    color: modalTokens.chipText
                  }}
                >
                  {language === 'sw' ? 'Kazi ya Siku +1 ✓' : 'Daily Quest +1 ✓'}
                </span>
              </motion.div>

              <div>
                <h2
                  className="text-3xl font-black font-display"
                  style={{ color: modalTokens.headingText }}
                >
                  {language === 'sw' ? 'Hongera Sana!' : 'Lesson Complete!'}
                </h2>
                <p className="text-sm font-bold mt-1" style={{ color: modalTokens.mutedText }}>
                  {questTitle}
                </p>
              </div>

              {/* Star Rating */}
              <div className="flex items-center justify-center gap-3 text-3xl py-1 px-4 rounded-full bg-white/95 border border-line inline-flex mx-auto shadow-xs">
                {[1, 2, 3].map(st => (
                  <span
                    key={st}
                    aria-label={st <= earnedStars ? `Star ${st} earned` : `Star ${st} not earned`}
                    className={
                      st <= earnedStars
                        ? 'text-[#FF8A00]'
                        : 'text-[#64748B]'
                    }
                  >
                    ★
                  </span>
                ))}
              </div>

              {/* Three Stat Tiles: XP Earned, Accuracy, Shilingi Earned */}
              {(() => {
                const uiTokens = getGradeUiTokens(gradeUI.grade);
                const accuracyPct = Math.max(
                  0,
                  Math.min(100, Math.round((totalInitialCount / Math.max(1, totalInitialCount + mistakesCount)) * 100))
                );

                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div
                        style={{ backgroundColor: uiTokens.neutralBg, borderColor: uiTokens.neutralBorder, color: uiTokens.neutralText }}
                        className="p-3.5 rounded-2xl border-2 border-b-4 text-center"
                      >
                        <span className="text-[10px] uppercase font-extrabold block" style={{ color: uiTokens.cardMutedText }}>
                          {language === 'sw' ? 'XP' : 'XP Earned'}
                        </span>
                        <span className="text-xl font-black tabular-nums num-lining mt-1 block">+{xpReward}</span>
                      </div>

                      <div
                        style={{ backgroundColor: uiTokens.neutralBg, borderColor: uiTokens.neutralBorder, color: uiTokens.neutralText }}
                        className="p-3.5 rounded-2xl border-2 border-b-4 text-center"
                      >
                        <span className="text-[10px] uppercase font-extrabold block" style={{ color: uiTokens.cardMutedText }}>
                          {language === 'sw' ? 'Usahihi' : 'Accuracy'}
                        </span>
                        <span className="text-xl font-black tabular-nums num-lining mt-1 block">{accuracyPct}%</span>
                      </div>

                      <div
                        style={{ backgroundColor: uiTokens.neutralBg, borderColor: uiTokens.neutralBorder, color: uiTokens.neutralText }}
                        className="p-3.5 rounded-2xl border-2 border-b-4 text-center"
                      >
                        <span className="text-[10px] uppercase font-extrabold block" style={{ color: uiTokens.cardMutedText }}>
                          Shilingi
                        </span>
                        <span className="text-xl font-black tabular-nums num-lining mt-1 block">+{coinReward}</span>
                      </div>
                    </div>

                    {/* Streak Update Pill (animated flame < 1.5s if motion allowed) */}
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <motion.div
                        initial={reducedMotion ? undefined : { scale: 0.9 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.4 }}
                      >
                        <StatChip
                          type="streak"
                          value={language === 'sw' ? 'Mfululizo +1' : 'Streak +1'}
                          grade={gradeUI.grade}
                        />
                      </motion.div>
                    </div>
                  </div>
                );
              })()}

              {/* Praise Dialogue */}
              <div
                style={{
                  backgroundColor: modalTokens.neutralBg,
                  borderColor: modalTokens.neutralBorder,
                  color: modalTokens.neutralText
                }}
                className="p-4 rounded-[20px] border-2 flex items-center gap-3.5 text-left"
              >
                <span className="shrink-0 flex items-center justify-center">
                  <Buddy
                    character={buddyId}
                    emotion="happy"
                    size="sm"
                    accessory={buddyAccessory}
                    ariaLabel={buddyMeta.name}
                  />
                </span>
                <p className="text-sm font-bold leading-relaxed">
                  {language === 'sw'
                    ? `"${buddyMeta.name} anajivunia nawe, ${studentName}! Kila somo linakujenga zaidi!"`
                    : `"${buddyMeta.name} is proud of you, ${studentName}! Every lesson builds your skills!"`}
                </p>
              </div>

              <ChunkyButton grade={gradeUI.grade} variant="primary" onClick={onClose}>
                {language === 'sw' ? 'ENDELEA' : 'CONTINUE'}
              </ChunkyButton>
            </div>
          ) : isTeaching && teachCards.length > 0 ? (
            /* Teach Card Intro Phase */
            <div className="space-y-6 animate-fade-in max-w-xl mx-auto py-2 text-left">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-mono font-bold px-3 py-1 rounded-xl border ${
                  gradeUI.isGrade5
                    ? 'text-[#0D0D0D] bg-[#FFD60A] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] font-black uppercase'
                    : gradeUI.isGrade4
                    ? 'text-white bg-[#4F3CD0] border-[#6A4DFF]'
                    : 'text-emerald-400 bg-emerald-950 border-emerald-800'
                }`}>
                  {gradeUI.isGrade5 ? 'MISSION BRIEFING' : (language === 'sw' ? 'Dokezo la Somo' : 'Lesson Concept')} • {currentTeachCardIdx + 1} / {teachCards.length}
                </span>
                <button
                  type="button"
                  onClick={() => setIsTeaching(false)}
                  className={`text-xs font-bold underline cursor-pointer ${
                    gradeUI.isGrade5 ? 'text-[#0D0D0D] hover:text-[#6B4DFF]' : gradeUI.isGrade4 ? 'text-white/80 hover:text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {language === 'sw' ? 'Ruka kwa maswali' : 'Skip to questions'}
                </button>
              </div>

              {/* Teach Card Content */}
              <div className={`overflow-hidden ${
                gradeUI.isGrade5
                  ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A]'
                  : gradeUI.isGrade4
                  ? 'rounded-[22px] border-2 shadow-[0_10px_24px_rgba(79,53,194,0.18)] bg-white border-[#6A4DFF] text-[#1A1A2E]'
                  : 'rounded-[22px] border-2 shadow-[0_10px_24px_rgba(79,53,194,0.18)] bg-slate-900 border-emerald-500/40 p-6 space-y-5'
              }`}>
                {gradeUI.isGrade5 && (
                  <div className="bg-[#0D0D0D] text-white px-4 py-3 flex items-center justify-between border-b-[3px] border-[#0D0D0D]">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🕹️</span>
                      <span className="font-black text-sm uppercase tracking-wider text-[#FFD60A]">
                        {language === 'sw' ? 'MAELEZO YA MISSION' : 'MISSION BRIEFING'}
                      </span>
                    </div>
                    <span className="text-xs font-bold bg-[#FF3B1F] px-2 py-0.5 rounded text-white border border-white/20">
                      STAGE {currentTeachCardIdx + 1}
                    </span>
                  </div>
                )}
                {gradeUI.isGrade4 && (
                  <StorybookScene sceneId="classroom" height={130} parallax />
                )}

                <div className={`space-y-5 ${gradeUI.isGrade5 ? 'p-6 bg-white' : gradeUI.isGrade4 ? 'p-6 -mt-2 relative z-10 bg-white' : ''}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                        gradeUI.isGrade5
                          ? 'bg-[#FFD60A] text-[#0D0D0D] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
                          : gradeUI.isGrade4
                          ? 'bg-[#4F3CD0] text-white border border-[#6A4DFF]'
                          : 'bg-emerald-950 border border-emerald-500/60'
                      }`}>
                        💡
                      </div>
                      <div>
                        <h3 className={`text-xl font-black ${gradeUI.isGrade5 ? 'text-[#0D0D0D] uppercase' : gradeUI.isGrade4 ? 'text-[#1A1A2E]' : 'text-white'}`}>
                          {isKisw
                            ? (teachCards[currentTeachCardIdx]?.heading?.sw || teachCards[currentTeachCardIdx]?.heading?.en)
                            : (teachCards[currentTeachCardIdx]?.heading?.en || (teachCards[currentTeachCardIdx]?.heading as any))}
                        </h3>
                        <p className={`text-xs font-bold ${gradeUI.isGrade5 ? 'text-[#6B4DFF] uppercase tracking-wider' : gradeUI.isGrade4 ? 'text-[#4F3CD0]' : 'text-emerald-400'}`}>
                          {questTitle}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <Buddy
                        character={buddyId}
                        emotion="happy"
                        size="sm"
                        accessory={buddyAccessory}
                        ariaLabel={buddyMeta.name}
                      />
                    </div>
                  </div>

                  <p className={`text-base leading-relaxed font-medium ${gradeUI.isGrade5 || gradeUI.isGrade4 ? 'text-[#1A1A2E]' : 'text-gray-200'}`}>
                    {isKisw
                      ? (teachCards[currentTeachCardIdx]?.body?.sw || teachCards[currentTeachCardIdx]?.body?.en)
                      : (teachCards[currentTeachCardIdx]?.body?.en || (teachCards[currentTeachCardIdx]?.body as any))}
                  </p>

                  {/* Worked Example */}
                  {teachCards[currentTeachCardIdx]?.workedExample && (
                    <div className={`rounded-2xl p-4 space-y-2 border ${
                      gradeUI.isGrade5
                        ? 'bg-[#26225E] border-2 border-[#0D0D0D] text-white shadow-[2px_2px_0_#0D0D0D]'
                        : gradeUI.isGrade4
                        ? 'bg-white border-2 border-[#4F3CD0] text-[#1A1A2E]'
                        : 'bg-slate-950 border-emerald-500/30'
                    }`}>
                      <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                        gradeUI.isGrade5 ? 'text-[#FFD60A] font-black' : gradeUI.isGrade4 ? 'text-[#4F3CD0]' : 'text-emerald-400'
                      }`}>
                        <span>📝</span>
                        <span>{language === 'sw' ? 'Mfano Uliofanywa' : 'Worked Example'}</span>
                      </span>
                      <p className={`text-sm font-mono leading-relaxed ${
                        gradeUI.isGrade5 ? 'text-white' : gradeUI.isGrade4 ? 'text-[#1A1A2E]' : 'text-emerald-200'
                      }`}>
                        {isKisw
                          ? (teachCards[currentTeachCardIdx]?.workedExample?.sw || teachCards[currentTeachCardIdx]?.workedExample?.en)
                          : (teachCards[currentTeachCardIdx]?.workedExample?.en || (teachCards[currentTeachCardIdx]?.workedExample as any))}
                      </p>
                    </div>
                  )}

                  {/* Illustration Context Prompt */}
                  {teachCards[currentTeachCardIdx]?.imagePrompt && (
                    <div className={`rounded-2xl p-3 flex items-start gap-2.5 text-xs border ${
                      gradeUI.isGrade5
                        ? 'bg-[#26225E] border-2 border-[#0D0D0D] text-white'
                        : gradeUI.isGrade4
                        ? 'bg-white border border-[#6A4DFF] text-[#1A1A2E]'
                        : 'bg-amber-950/30 border-amber-600/30 text-amber-200'
                    }`}>
                      <span className="text-base shrink-0">🎨</span>
                      <span>{teachCards[currentTeachCardIdx]?.imagePrompt}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress & Next/Start Button */}
              <div className="flex items-center gap-3 pt-2">
                {currentTeachCardIdx < teachCards.length - 1 ? (
                  <ChunkyButton
                    grade={gradeUI.grade}
                    variant="primary"
                    onClick={() => {
                      sound.playClick();
                      setCurrentTeachCardIdx(prev => prev + 1);
                    }}
                  >
                    {language === 'sw' ? 'DOKEZO LIFUATALO' : 'NEXT TIP'}
                  </ChunkyButton>
                ) : (
                  <ChunkyButton
                    grade={gradeUI.grade}
                    variant="primary"
                    onClick={() => {
                      sound.playClick();
                      setIsTeaching(false);
                    }}
                  >
                    {language === 'sw' ? 'ANZA MISSION' : 'START MISSION'}
                  </ChunkyButton>
                )}
              </div>
            </div>
          ) : currentQ ? (
            /* Active Question Challenge */
            <motion.div
              key={`${currentQ.id}-${answerSubmitted ? (isCurrentCorrect ? 'ok' : 'err') : 'idle'}`}
              animate={
                reducedMotion || !answerSubmitted
                  ? { x: 0, y: 0 }
                  : isCurrentCorrect
                  ? { y: [0, -6, 0] }
                  : { x: [0, -8, 8, -5, 5, 0] }
              }
              transition={{ duration: 0.32 }}
              className="space-y-4 pb-36 w-full"
            >
              {/* Streak banner after 3 correct answers in a row */}
              {solvedCount >= 3 && (
                <div className="flex justify-center">
                  <motion.div
                    initial={reducedMotion ? undefined : { scale: 0.85, y: -6 }}
                    animate={{ scale: 1, y: 0 }}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FF8A1F] text-[#1A1A2E] font-black text-xs border-2 border-[#1A1A2E]/15"
                  >
                    <FlameIcon size={14} color="#1A1A2E" />
                    <span>
                      {language === 'sw' ? 'Uko moto!' : 'On fire!'} ({solvedCount} {language === 'sw' ? 'mfululizo' : 'in a row'})
                    </span>
                  </motion.div>
                </div>
              )}

              {/* Friendly Grade Buddy + Speech Bubble Guide above the question */}
              <div className="flex items-center gap-3 px-1">
                <div className="shrink-0">
                  <JifunoMascot
                    mascot={buddyId}
                    grade={gradeUI.grade}
                    state={
                      answerSubmitted
                        ? isCurrentCorrect
                          ? 'celebrating'
                          : 'encouraging'
                        : solvedCount >= 3
                        ? 'surprised'
                        : 'thinking'
                    }
                    size={56}
                    accessory={buddyAccessory}
                    ariaLabel={buddyMeta.name}
                  />
                </div>
                <div
                  className="relative flex-1 rounded-2xl border-2 px-4 py-2.5 text-sm font-bold leading-snug"
                  style={{
                    backgroundColor: getGradeUiTokens(gradeUI.grade).neutralBg,
                    borderColor: getGradeUiTokens(gradeUI.grade).neutralBorder,
                    color: getGradeUiTokens(gradeUI.grade).neutralText
                  }}
                >
                  {answerSubmitted
                    ? isCurrentCorrect
                      ? (language === 'sw' ? 'Safi sana! Umepatia!' : 'Awesome job! Keep going!')
                      : (language === 'sw' ? 'Karibu upate! Soma dokezo hapa chini.' : 'Almost! Check the tip below.')
                    : (language === 'sw' ? 'Soma swali kwa makini kisha chagua jibu.' : 'Read carefully and pick the best answer!')}
                </div>
              </div>

              {/* Question Header: Read Aloud + Single Hint Button with Coin Cost */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className={`flex items-center gap-2 px-3.5 sm:px-5 py-3.5 rounded-2xl border-2 font-bold text-sm sm:text-base transition-all cursor-pointer min-h-[56px] whitespace-nowrap ${
                    gradeUI.isGrade5
                      ? isSpeaking
                        ? 'bg-[#6B4DFF] text-white border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] animate-pulse ring-2 ring-[#6B4DFF]/40'
                        : 'bg-white hover:bg-[#FFD60A] text-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                      : gradeUI.isGrade3
                      ? isSpeaking
                        ? 'bg-[#5B2EFF] text-white border-[#3A14C9] rounded-full animate-pulse ring-2 ring-[#5B2EFF]/40'
                        : 'bg-white hover:bg-[#FFC21A] text-[#1A1A2E] border-2 border-[#FFC21A] rounded-full shadow-sm'
                      : gradeUI.isGrade4
                      ? isSpeaking
                        ? 'bg-[#6A4DFF] text-white border-[#4429C7] rounded-[18px] animate-pulse ring-2 ring-[#6A4DFF]/40'
                        : 'bg-white hover:bg-[#4F3CD0] hover:text-white text-[#1A1A2E] border-2 border-[#6A4DFF] rounded-[18px] shadow-sm'
                      : gradeUI.isGrade6
                      ? isSpeaking
                        ? 'bg-[#4A34E0] text-white border border-[#2F1FB0] rounded-[14px] animate-pulse ring-2 ring-[#4A34E0]/30'
                        : 'bg-white hover:bg-[#CFC7FF] text-[#161622] border border-[#D6D6E2] rounded-[14px] shadow-xs'
                      : isSpeaking
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 rounded-2xl animate-pulse ring-2 ring-emerald-400/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700 hover:border-emerald-500 rounded-2xl'
                  }`}
                  title={language === 'sw' ? 'Soma swali kwa sauti' : 'Read question aloud'}
                  aria-label="Read question aloud"
                >
                  <span className="text-xl">{isSpeaking ? <SpeakerIcon size={18} className="inline" /> : <SpeakerIcon size={18} className="inline opacity-70" />}</span>
                  <span>{isSpeaking ? (language === 'sw' ? 'Zima Sauti' : 'Stop Reading') : (language === 'sw' ? 'Soma kwa Sauti' : 'Read Aloud')}</span>
                </button>

                {/* Read Aloud Speed & Pause Controls */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['slow', 'normal', 'fast'] as ReadAloudSpeed[]).map(spd => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setReadSpeed(spd)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        readSpeed === spd
                          ? 'bg-primary text-on-cta border-line'
                          : 'bg-card text-foreground border-line opacity-80'
                      }`}
                    >
                      {spd === 'slow'
                        ? language === 'sw'
                          ? 'Polepole'
                          : 'Slow'
                        : spd === 'normal'
                        ? language === 'sw'
                          ? 'Kawaida'
                          : 'Normal'
                        : language === 'sw'
                        ? 'Haraka'
                        : 'Fast'}
                    </button>
                  ))}
                  {readStatus !== 'idle' && (
                    <button
                      type="button"
                      onClick={() =>
                        readStatus === 'speaking'
                          ? readAloudController.pause()
                          : readAloudController.resume()
                      }
                      className="min-h-[36px] px-2.5 py-1 rounded-xl border bg-card text-foreground border-line text-xs font-extrabold cursor-pointer"
                    >
                      {readStatus === 'speaking'
                        ? language === 'sw'
                          ? 'Sitisha'
                          : 'Pause'
                        : language === 'sw'
                        ? 'Endelea'
                        : 'Resume'}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleUseHint}
                  disabled={answerSubmitted || Boolean(activeHint)}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-3.5 border-2 font-black text-sm sm:text-base transition-all min-h-[56px] whitespace-nowrap ${
                    gradeUI.isGrade5
                      ? answerSubmitted || Boolean(activeHint)
                        ? 'bg-[#3A3A4D] border-[3px] border-[#0D0D0D] text-gray-400 cursor-not-allowed opacity-60 rounded-[14px]'
                        : 'bg-[#FFD60A] hover:bg-[#FFC400] text-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer'
                      : answerSubmitted || Boolean(activeHint)
                      ? 'bg-[#F3F4F6] border-[#D1D5DB] text-[#9CA3AF] cursor-not-allowed opacity-60 rounded-2xl shadow-none'
                      : 'bg-[#FFF3C4] hover:bg-[#FEEAA0] border-[#F5B301] text-[#92400E] rounded-2xl shadow-sm hover:shadow-md active:scale-95 cursor-pointer'
                  }`}
                  title={answerSubmitted || Boolean(activeHint) ? 'Hint unavailable or already used' : 'Spend 1 Shilingi for a hint'}
                >
                  <LightbulbIcon size={20} className="inline shrink-0 text-reward" />
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <span>{language === 'sw' ? 'Dokezo (1' : 'Hint (1'}</span>
                    <CoinIcon size={16} />
                    <span>Shilingi)</span>
                  </span>
                </button>
              </div>

              {/* Hint Drawer */}
              {activeHint && (
                <div className={`p-4 rounded-2xl border-2 text-xs leading-relaxed flex items-start gap-3 animate-fade-in shadow-sm ${
                  gradeUI.isGrade5
                    ? 'bg-[#26225E] border-[3px] border-[#0D0D0D] text-white shadow-[4px_4px_0_#0D0D0D] rounded-[14px]'
                    : 'bg-[#FFF3C4] border-[#F5B301] text-[#1E1B4B]'
                }`}>
                  <LightbulbIcon size={20} className="inline shrink-0 text-reward" />
                  <div>
                    <span className={`font-black block uppercase tracking-wide ${gradeUI.isGrade5 ? 'text-[#FFD60A]' : 'text-[#92400E]'}`}>
                      {language === 'sw' ? `Dokezo la ${buddyMeta.name}:` : `${buddyMeta.name}'s Hint:`}
                    </span>
                    <p className="mt-1 font-medium">{activeHint}</p>
                  </div>
                </div>
              )}

              {/* Content Integrity: Notice if previous question was invalid and skipped */}
              {skippedNotice && (
                <div className="p-3.5 bg-[#FFF8EB] border-2 border-[#F5B301] rounded-2xl flex items-center gap-3 text-[#1E1B4B] text-xs sm:text-sm font-bold animate-fade-in shadow-sm">
                  <SparklesIcon size={20} className="inline shrink-0 text-reward" />
                  <span>{skippedNotice}</span>
                </div>
              )}

              {/* Active Read Aloud Highlight + Kiswahili Voice Fallback Banner */}
              {(activeReadPart || audioFallbackNotice) && (
                <div
                  role="status"
                  className="p-3 rounded-2xl border-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2"
                  style={{
                    backgroundColor: modalTokens.selectedBg,
                    borderColor: modalTokens.selectedBorder,
                    color: modalTokens.selectedText
                  }}
                >
                  <span>
                    {activeReadPart === 'scenario'
                      ? language === 'sw'
                        ? 'Inasoma hadithi...'
                        : 'Reading story scenario...'
                      : activeReadPart === 'question'
                      ? language === 'sw'
                        ? 'Inasoma swali...'
                        : 'Reading question...'
                      : activeReadPart?.startsWith('option-')
                      ? `${language === 'sw' ? 'Inasoma chaguo' : 'Reading option'} ${String.fromCharCode(
                          65 + parseInt(activeReadPart.split('-')[1] || '0', 10)
                        )}...`
                      : audioFallbackNotice}
                  </span>
                  {audioFallbackNotice && (
                    <button
                      type="button"
                      onClick={() => {
                        readAloudController.cacheLessonAudio([`/audio/cbc/${missionId || 'lesson'}.mp3`]);
                        setAudioFallbackNotice(
                          language === 'sw'
                            ? 'Sauti za somo zimehifadhiwa kwa matumizi ya nje ya mtandao.'
                            : 'Offline lesson audio saved to device cache.'
                        );
                      }}
                      className="underline font-black cursor-pointer"
                    >
                      {language === 'sw' ? 'Pakua Sauti' : 'Download Offline Audio'}
                    </button>
                  )}
                </div>
              )}

              {/* Question Renderer Engine with Error Boundary */}
              <div className="bg-white rounded-[20px] p-4 sm:p-5 border-2 border-line text-[#1E1B4B]">
                <QuestionErrorBoundary
                  key={currentQ.id}
                  questionId={currentQ.id}
                  language={language}
                  onSkip={() => handleSkipInvalidQuestion(currentQ.id, 'Runtime rendering exception')}
                >
                  <QuestionRenderer
                    question={currentQ}
                    selectedAnswer={currentAnswer}
                    onSelectAnswer={setCurrentAnswer}
                    disabled={answerSubmitted}
                    showResult={answerSubmitted}
                    attemptId={attemptId}
                    language={language}
                  />
                </QuestionErrorBoundary>
              </div>
            </motion.div>
          ) : null}
        </div>
      </div>

      {/* 4. Bottom Action & Feedback Drawer (Green for Correct, Soft Orange for Wrong) */}
      {!isComplete && !loading && !isTeaching && (() => {
        const uiTokens = getGradeUiTokens(gradeUI.grade);
        const sheetStyle: React.CSSProperties = answerSubmitted
          ? {
              backgroundColor: isCurrentCorrect ? uiTokens.correctBg : uiTokens.wrongBg,
              borderTopColor: isCurrentCorrect ? uiTokens.correctBorder : uiTokens.wrongBorder,
              color: isCurrentCorrect ? uiTokens.correctText : uiTokens.wrongText
            }
          : {
              backgroundColor: uiTokens.surfaceBg,
              borderTopColor: uiTokens.neutralBorder,
              color: uiTokens.headingText
            };

        return (
          <motion.div
            key={answerSubmitted ? (isCurrentCorrect ? 'sheet-correct' : 'sheet-wrong') : 'sheet-idle'}
            initial={reducedMotion || !answerSubmitted ? false : { y: 28, opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.22 }}
            style={sheetStyle}
            className="shrink-0 border-t-4 px-4 sm:px-8 py-4 sm:py-5"
          >
            <div className="max-w-[720px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Feedback Message */}
              {answerSubmitted ? (
                <AnswerFeedback
                  isCorrect={Boolean(isCurrentCorrect)}
                  correctAnswerText={getCorrectAnswerLabel(currentQ)}
                  explanation={
                    (() => {
                      const baseExp =
                        language === 'sw' && currentQ?.swahiliExplanation
                          ? currentQ.swahiliExplanation
                          : currentQ?.explanation;
                      if (!isCurrentCorrect && Array.isArray(currentQ?.options)) {
                        const picked = currentQ.options.find(o => o.id === currentAnswer);
                        if (picked?.explanation && picked.explanation.trim()) {
                          return baseExp ? `${picked.explanation.trim()} ${baseExp}` : picked.explanation.trim();
                        }
                      }
                      return baseExp;
                    })()
                  }
                  language={language}
                  gradeNum={gradeUI.grade}
                  xpAmount={XP_PER_CORRECT_ANSWER}
                  showMascot={true}
                  buddyAccessory={buddyAccessory}
                  variant="drawer"
                />
              ) : (
                <div className="hidden sm:block text-base font-bold" style={{ color: uiTokens.headingText }}>
                  {language === 'sw' ? 'Chagua jibu kisha kagua' : 'Select an answer to continue'}
                </div>
              )}

              {/* Main Action Button (Min 56px height, 18px+ text) */}
              <div className="w-full sm:w-56 shrink-0">
                {answerSubmitted ? (
                  <ChunkyButton
                    grade={gradeUI.grade}
                    variant={isCurrentCorrect ? 'success' : 'danger'}
                    onClick={handleNextQuestion}
                    className="font-black text-lg min-h-[56px]"
                  >
                    {isCurrentCorrect
                      ? language === 'sw'
                        ? 'ENDELEA'
                        : 'CONTINUE'
                      : language === 'sw'
                      ? 'NIMEELEWA'
                      : 'GOT IT'}
                  </ChunkyButton>
                ) : (
                  <ChunkyButton
                    grade={gradeUI.grade}
                    variant={currentAnswer === null || currentAnswer === undefined || currentAnswer === '' ? 'disabled' : 'primary'}
                    disabled={currentAnswer === null || currentAnswer === undefined || currentAnswer === ''}
                    onClick={handleCheckAnswer}
                    className="font-black text-lg min-h-[56px]"
                  >
                    {language === 'sw' ? 'KAGUA JIBU' : 'CHECK ANSWER'}
                  </ChunkyButton>
                )}
              </div>
            </div>
          </motion.div>
        );
      })()}

      {/* 5. Out of Hearts Emergency Sheet (With Refill & Practice Mode Options) */}
      <AnimatePresence>
        {isOutOfHearts && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-900 border-2 border-amber-500 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl"
            >
              <div className="w-18 h-18 mx-auto rounded-3xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-4xl shadow-lg">
                <HeartIcon state="full" size={48} />
              </div>
              <div>
                <h3 className="text-xl font-black text-white">
                  {language === 'sw' ? 'Mioyo Imeisha!' : 'Out of Hearts!'}
                </h3>
                <p className="text-xs text-amber-300 font-bold mt-1">
                  Don't worry, mistakes help our brains grow!
                </p>
              </div>
              <p className="text-xs text-slate-100 leading-relaxed">
                Refill your hearts instantly with a quick review, or continue in Practice Mode with infinite hearts.
              </p>
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleQuickRefill}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm cursor-pointer shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 min-h-[56px]"
                >
                  <span>✨</span>
                  <span>QUICK REVIEW TO REFILL (+5 Hearts)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsPracticeMode(true);
                    setIsOutOfHearts(false);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border-2 border-emerald-500/60 text-emerald-300 font-black text-xs cursor-pointer shadow-md active:scale-98 transition-all flex items-center justify-center gap-2 min-h-[56px]"
                >
                  <span>♾️</span>
                  <span>{language === 'sw' ? 'ENDELEA KWENYE HALI YA MAZOEZI (∞ Uhai)' : 'CONTINUE IN PRACTICE MODE (∞ Hearts)'}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl bg-transparent hover:bg-slate-800 text-gray-400 hover:text-white font-bold text-xs cursor-pointer transition-all min-h-[56px] flex items-center justify-center"
                >
                  {language === 'sw' ? 'RUDI NYUMBANI' : 'RETURN TO HOME'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report a Problem Modal */}
      {currentQ && (
        <ReportProblemModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          questionId={currentQ.id}
          learnerId={studentId}
          language={language}
        />
      )}
    </div>
  );
};
