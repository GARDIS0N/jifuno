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
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';
import { StorybookScene } from '../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../illustrations/KenyanAvatars.js';
import { HUDHeart } from '../illustrations/GameBadges.js';
import { prefetchNextQuest } from '../../utils/perfCache.js';
import { learningEventsService } from '../../services/learningEventsService.js';
import { adaptiveDifficultyService, AdaptiveSessionState } from '../../services/adaptiveDifficultyService.js';

interface Props {
  isOpen: boolean;
  missionId: string | null;
  studentId: string;
  studentName?: string;
  initialHearts?: number;
  onHeartsChange?: (hearts: number) => void;
  onClose: () => void;
  onMissionCompleted: (result: LearningSessionResult) => void;
  onOpenPractice?: () => void;
  language?: 'en' | 'sw';
}

export const DuolingoLessonModal: React.FC<Props> = ({
  isOpen,
  missionId,
  studentId,
  studentName = 'Amina',
  initialHearts = 5,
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

  // Question Queue (re-queues questions answered incorrectly)
  const [queue, setQueue] = useState<Question[]>([]);
  const [totalInitialCount, setTotalInitialCount] = useState(1);
  const [solvedCount, setSolvedCount] = useState(0);
  const [mistakesCount, setMistakesCount] = useState(0);

  // Current answering state
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [attemptId, setAttemptId] = useState<string>(() => `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const questionStartTime = React.useRef<number>(Date.now());

  // Hearts tracking (persisted and strictly consistent)
  const [hearts, setHearts] = useState<number>(getInitialHearts);
  const [isOutOfHearts, setIsOutOfHearts] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(false);

  // End of session summary state
  const [isComplete, setIsComplete] = useState(false);
  const [earnedStars, setEarnedStars] = useState(3);

  // Teach cards phase (for lessons with direct concept instructions)
  const [teachCards, setTeachCards] = useState<any[]>([]);
  const [adaptiveState, setAdaptiveState] = useState<AdaptiveSessionState>(() => adaptiveDifficultyService.initializeSession());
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
      setXpReward(data.mission.xpReward || 25);
      setCoinReward(data.mission.coinReward || 10);
      const normalizedQuestions = (data.questions || []).map(q => normalizeQuestion(q));
      setQueue(normalizedQuestions);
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
    sound.playLevelUp();
    setHearts(5);
    try {
      localStorage.setItem('jifuno_hearts', '5');
    } catch (e) {}
    if (onHeartsChange) {
      onHeartsChange(5);
    }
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

    // Adaptive Difficulty & Scaffolding Evaluation
    learningEventsService.trackLearningEvent({
      learnerId: studentId,
      eventType: 'QUESTION_ANSWERED',
      gradeId: gradeUI.grade,
      questId: missionId || undefined,
      questionId: currentQ.id,
      payload: {
        isCorrect: correct,
        timeMs,
        difficulty: (currentQ as any).difficulty || 1
      }
    }).catch(() => {});

    const adaptResult = adaptiveDifficultyService.evaluateAnswer({
      learnerId: studentId,
      gradeId: gradeUI.grade,
      questId: missionId || undefined,
      question: currentQ as any,
      isCorrect: correct,
      currentState: adaptiveState,
      availableTeachCards: teachCards
    });
    setAdaptiveState(adaptResult.updatedState);
    if (adaptResult.scaffoldingCard && !correct) {
      setTeachCards([adaptResult.scaffoldingCard]);
      setCurrentTeachCardIdx(0);
      setIsTeaching(true);
    }

    // Step 2: Invoke authoritative check-answer (Supabase Edge Function) & log attempt
    cbeApi.checkAnswer({
      learnerId: studentId,
      questionId: currentQ.id,
      selectedAnswer: currentAnswer,
      timeMs,
      questionData: currentQ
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

      // Lose one heart only on a wrong answer (5 max, persistent in Supabase)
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
    } else {
      // Re-queue the missed question at the end for mastery
      const reordered = [...queue.slice(1), currentQ];
      setQueue(reordered);
    }
    setIsCurrentCorrect(null);
  };

  // Stop speech and reset question timer when question changes or modal unmounts
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    questionStartTime.current = Date.now();
    setAttemptId(`att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  }, [currentQ?.id, isOpen]);

  const handleReadAloud = () => {
    if (!currentQ || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    sound.playClick();
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();

    // Prepare text to read aloud: scenario, prompt, and options
    const parts: string[] = [];
    if (currentQ.storyScenario) {
      parts.push(currentQ.storyScenario);
    }
    parts.push(currentQ.prompt);

    if (currentQ.options && currentQ.options.length > 0) {
      currentQ.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        parts.push(`Option ${letter}: ${opt.text}`);
      });
    }

    const fullText = parts.join('. ');
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.rate = 0.9;
    utterance.pitch = 1.0;

    const isKisw = Boolean(
      currentQ.subStrandId?.includes('kisw') ||
      currentQ.id?.includes('-kisw-')
    );
    utterance.lang = isKisw ? 'sw' : 'en-US';

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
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
    learningEventsService.trackLearningEvent({
      learnerId: studentId,
      eventType: 'HINT_REQUESTED',
      gradeId: gradeUI.grade,
      questId: missionId || undefined,
      questionId: currentQ.id,
      payload: {
        hintLevel: 1
      }
    }).catch(() => {});
  };

  const finishSession = () => {
    sound.playLevelUp();
    const stars = mistakesCount === 0 ? 3 : mistakesCount <= 2 ? 2 : 1;
    setEarnedStars(stars);
    setIsComplete(true);

    const result: LearningSessionResult = {
      sessionId: `session-${Date.now()}`,
      studentId,
      missionId: missionId!,
      scorePercentage: Math.max(70, Math.round(((totalInitialCount) / (totalInitialCount + mistakesCount)) * 100)),
      correctAnswersCount: totalInitialCount,
      totalQuestions: totalInitialCount,
      xpEarned: xpReward,
      coinsEarned: coinReward,
      heartsRemaining: hearts,
      streakMaintained: true,
      leveledUp: false,
      unlockedAchievements: [],
      completedAt: new Date().toISOString()
    };

    learningEventsService.trackLearningEvent({
      learnerId: studentId,
      eventType: 'LESSON_COMPLETED',
      gradeId: gradeUI.grade,
      questId: missionId || undefined,
      payload: {
        scorePercentage: result.scorePercentage,
        starsEarned: stars,
        mistakesCount
      }
    }).catch(() => {});
    onMissionCompleted(result);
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

  return (
    <div className={`fixed inset-0 z-50 flex flex-col select-none animate-fade-in overflow-hidden transition-colors ${gradeUI.isGrade4 ? "bg-navy-dark text-white" : "bg-background text-foreground"}`}>
      {/* 1. Full-Screen Focus Top Bar */}
      <div className={`px-4 md:px-8 py-3.5 flex items-center justify-between gap-4 shrink-0 transition-colors ${gradeUI.isGrade4 ? "bg-navy border-b border-navy-border text-white" : "bg-surface border-b border-line text-foreground"} ${
        gradeUI.isGrade5 ? 'border-b-[3px] border-[#0D0D0D] shadow-[0_4px_12px_rgba(0,0,0,0.3)]' : gradeUI.isGrade3 ? 'border-b-2' : ''
      }`}>
        {/* Close Button (56px touch target) */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            if (confirm(language === 'sw' ? 'Ungependa kutoka? Utapoteza maendeleo ya sasa.' : 'Quit session? You will lose current progress.')) {
              onClose();
            }
          }}
          className={`w-14 h-14 min-w-[56px] min-h-[56px] text-2xl font-black rounded-2xl transition-all cursor-pointer flex items-center justify-center focus:outline-none focus-visible:ring-2 ${gradeUI.isGrade4 ? "text-white hover:bg-white/10 focus-visible:ring-cta" : "text-foreground hover:bg-surface-hover focus-visible:ring-ring"} ${
            gradeUI.isGrade5 ? 'border-2 border-[#0D0D0D] rounded-[12px]' : ''
          }`}
          aria-label="Exit Lesson"
        >
          ✕
        </button>

        {/* Smooth Animated Progress Bar */}
        <div className={`flex-1 max-w-xl mx-2 rounded-full h-4 overflow-hidden shadow-inner ${gradeUI.isGrade4 ? "border border-navy-border bg-navy/80" : "border border-line bg-card/60"} ${
          gradeUI.isGrade5 ? 'border-2 border-[#0D0D0D] rounded-[8px]' : ''
        }`}>
          <motion.div
            className={`h-full bg-cta ${gradeUI.isGrade5 ? 'rounded-[6px]' : 'rounded-full'}`}
            style={
              gradeUI.isGrade5
                ? {
                    backgroundImage: 'repeating-linear-gradient(45deg, var(--cta), var(--cta) 8px, var(--accent) 8px, var(--accent) 16px)'
                  }
                : undefined
            }
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
          />
        </div>

        {/* Hearts HUD */}
        <span className="sr-only">❤️</span>
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 px-4 py-2 font-black text-base transition-all min-h-[56px] shadow-sm ${gradeUI.isGrade4 ? "border-2 border-navy-border bg-navy text-white" : "border-2 border-line bg-card text-foreground"} ${
              gradeUI.isGrade5 ? 'border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D] rounded-[14px]' : 'rounded-full'
            }`}
            aria-label={`❤️ ${hearts} hearts`}
          >
            <HUDHeart grade={gradeUI.grade} size={20} filled={true} />
            <span className="sr-only">❤️</span>
            <span className="text-base font-black">{hearts}</span>
          </div>
        </div>
      </div>

      {/* 2. Main Question Body (One question per screen, big tap targets) */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 pt-3 pb-8 flex flex-col items-center justify-start">
        <div className="w-full max-w-2xl mx-auto space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-bold text-primary">
                {language === 'sw' ? 'Inapakia somo la CBC...' : 'Preparing CBC Quest...'}
              </p>
            </div>
          ) : isComplete ? (
            /* 3. End of Lesson Celebration Screen */
            <div className="text-center space-y-6 py-6 animate-fade-in max-w-md mx-auto">
              {gradeUI.isGrade3 ? (
                <div className="flex flex-col items-center justify-center">
                  <Kasuku
                    mood="celebrating"
                    size={160}
                    speechText={language === 'sw' ? 'Hongera sana! Umemaliza somo!' : 'Great job! You finished the lesson!'}
                  />
                </div>
              ) : gradeUI.isGrade4 ? (
                <div className="rounded-card overflow-hidden border border-line shadow-card bg-card">
                  <StorybookScene sceneId="mtkenya" height={130} parallax />
                  <div className="p-4 -mt-3 relative z-10 flex flex-col items-center justify-center bg-card">
                    <Mbweha
                      mood="cheering"
                      size={120}
                      speechText={language === 'sw' ? 'Hongera sana! Safari imekamilika!' : 'Well done! Story quest complete!'}
                    />
                  </div>
                </div>
              ) : gradeUI.isGrade5 ? (
                /* Grade 5 Arcade "MISSION COMPLETE" Slam-In Banner */
                <motion.div
                  initial={{ scale: 1.35, y: -20, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                  className="rounded-[16px] bg-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white p-5 space-y-3"
                >
                  <div className="flex items-center justify-center gap-3">
                    <KenyanAvatar avatarId="amina" size={72} grade="5" level={2} />
                  </div>
                  <div
                    className="text-2xl font-black text-reward font-display uppercase tracking-wider"
                    style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                  >
                    ★ MISSION COMPLETE ★
                  </div>
                  <div className="inline-block px-3 py-1 bg-error text-white font-black text-xs uppercase rounded-[6px] border border-white">
                    LEVEL UP! RANK #2 NAIROBI
                  </div>
                </motion.div>
              ) : gradeUI.isGrade6 ? (
                /* Grade 6 Clean Assessment Completion Card */
                <div className="rounded-card bg-card border border-line shadow-xs p-5 space-y-3 text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-surface border border-line flex items-center justify-center text-3xl shadow-xs">
                    🎓
                  </div>
                  <span className="text-[11px] font-bold text-primary bg-surface px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    CBC Formative Assessment Cleared
                  </span>
                </div>
              ) : (
                <div className="w-24 h-24 mx-auto rounded-3xl bg-reward-soft border-2 border-reward-soft-border flex items-center justify-center text-6xl shadow-2xl shadow-reward/20 animate-bounce">
                  🏆
                </div>
              )}

              <div>
                <h2 className={`text-3xl font-black font-display ${gradeUI.isGrade4 ? "text-white" : "text-foreground"}`}>

                  {language === 'sw' ? 'Hongera Sana!' : 'Lesson Complete!'}
                </h2>
                <p className="text-sm font-bold mt-1 text-primary">
                  {questTitle}
                </p>
              </div>

              {/* Star Rating */}
              <div className="flex items-center justify-center gap-2 text-3xl">
                {[1, 2, 3].map(st => (
                  <span key={st} className={st <= earnedStars ? 'text-reward' : 'text-text-muted opacity-40'}>
                    ⭐
                  </span>
                ))}
              </div>

              {/* Rewards Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-card text-center border-2 border-line bg-card shadow-card ${
                  gradeUI.isGrade5 ? 'border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]' : ''
                }`}>
                  <span className="text-[10px] uppercase font-bold block text-text-muted">
                    Total XP
                  </span>
                  <span className="text-2xl font-black mt-1 block text-primary">
                    +{xpReward} ⚡
                  </span>
                </div>
                <div className={`p-4 rounded-card text-center border-2 border-line bg-card shadow-card ${
                  gradeUI.isGrade5 ? 'border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]' : ''
                }`}>
                  <span className="text-[10px] uppercase font-bold block text-text-muted">
                    Coins Earned
                  </span>
                  <span className="text-2xl font-black mt-1 block text-reward">
                    +{coinReward} 🪙
                  </span>
                </div>
              </div>

              {/* Praise Dialogue */}
              <div className={`p-4 rounded-card border-2 border-line bg-card text-foreground shadow-card flex items-center gap-3.5 text-left ${
                gradeUI.isGrade5 ? 'border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]' : ''
              }`}>
                <span className="text-3xl shrink-0">{gradeUI.isGrade3 ? '🦜' : gradeUI.isGrade4 ? '🦊' : gradeUI.isGrade5 ? '⚡' : gradeUI.isGrade6 ? '🎓' : '🦉'}</span>
                <p className="text-xs font-semibold leading-relaxed text-foreground">
                  {gradeUI.isGrade3
                    ? (language === 'sw'
                        ? `"Safi sana, ${studentName}! Kila somo linakufanya kuwa mjanja zaidi!"`
                        : `"Awesome work, ${studentName}! Every lesson makes you smarter!"`)
                    : gradeUI.isGrade4
                    ? (language === 'sw'
                        ? `"Hongera, ${studentName}! Kila ukurasa unakufanya kuwa stadi zaidi!"`
                        : `"Well done, ${studentName}! Every story step expands your knowledge and skills!"`)
                    : gradeUI.isGrade5
                    ? (language === 'sw'
                        ? `"Ushindi mkubwa, ${studentName}! Alama zako zimeongezwa kwenye msimu wa 1!"`
                        : `"Legendary run, ${studentName}! Your score has been ranked in Season 1!"`)
                    : gradeUI.isGrade6
                    ? (language === 'sw'
                        ? `"Kazi nzuri sana, ${studentName}! Umekidhi viwango vya umahiri vya mada hii ya CBC!"`
                        : `"Exemplary focus, ${studentName}! Formative CBC benchmarks and competencies met for this module."`)
                    : `"Safi sana, ${studentName}! Every step on the savanna builds your confidence. Keep your streak flame burning!"`}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`w-full py-4 font-black text-lg shadow-xl cursor-pointer active:scale-98 transition-all min-h-[56px] ${
                  gradeUI.isGrade5
                    ? 'rounded-[14px] bg-error hover:opacity-90 text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]'
                    : 'gradeUI.isGrade4 ? "rounded-[16px] bg-cta hover:bg-cta-hover text-on-cta shadow-[0_5px_0_var(--color-cta-shadow)]" : "rounded-button bg-cta hover:opacity-95 text-on-cta shadow-md"'
                }`}
              >
                {language === 'sw' ? 'ENDELEA' : 'CONTINUE'} ➔
              </button>
            </div>
          ) : isTeaching && teachCards.length > 0 ? (
            /* Teach Card Intro Phase */
            <div className="space-y-6 animate-fade-in max-w-xl mx-auto py-2 text-left">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-mono font-bold px-3 py-1 rounded-xl border ${
                  gradeUI.isGrade5
                    ? 'text-[#0D0D0D] bg-reward border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] font-black uppercase'
                    : 'text-primary-soft-text bg-primary-soft border-primary-soft-border'
                }`}>
                  {gradeUI.isGrade5 ? 'MISSION BRIEFING' : (language === 'sw' ? 'Dokezo la Somo' : 'Lesson Concept')} • {currentTeachCardIdx + 1} / {teachCards.length}
                </span>
                <button
                  type="button"
                  onClick={() => setIsTeaching(false)}
                  className="text-xs font-bold underline cursor-pointer text-text-muted hover:text-foreground"
                >
                  {language === 'sw' ? 'Ruka kwa maswali ➔' : 'Skip to questions ➔'}
                </button>
              </div>

              {/* Teach Card Content */}
              <div className={`overflow-hidden ${
                gradeUI.isGrade5
                  ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground'
                  : 'rounded-card border-2 shadow-card bg-card border-line text-foreground'
              }`}>
                {gradeUI.isGrade5 && (
                  <div className="bg-[#0D0D0D] text-white px-4 py-3 flex items-center justify-between border-b-[3px] border-[#0D0D0D]">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🕹️</span>
                      <span className="font-black text-sm uppercase tracking-wider text-reward">
                        {language === 'sw' ? 'MAELEZO YA MISSION' : 'MISSION BRIEFING'}
                      </span>
                    </div>
                    <span className="text-xs font-bold bg-error px-2 py-0.5 rounded text-white border border-white/20">
                      STAGE {currentTeachCardIdx + 1}
                    </span>
                  </div>
                )}
                {gradeUI.isGrade4 && (
                  <StorybookScene sceneId="classroom" height={130} parallax />
                )}

                <div className="space-y-5 p-6 bg-card">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                        gradeUI.isGrade5
                          ? 'bg-reward text-[#0D0D0D] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
                          : 'bg-primary-soft text-primary-soft-text border border-primary-soft-border'
                      }`}>
                        💡
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-foreground">
                          {isKisw
                            ? (teachCards[currentTeachCardIdx]?.heading?.sw || teachCards[currentTeachCardIdx]?.heading?.en)
                            : (teachCards[currentTeachCardIdx]?.heading?.en || (teachCards[currentTeachCardIdx]?.heading as any))}
                        </h3>
                        <p className="text-xs font-bold text-primary">
                          {questTitle}
                        </p>
                      </div>
                    </div>

                    {gradeUI.isGrade5 && (
                      <div className="shrink-0">
                        <KenyanAvatar characterId="amina" size={56} level={5} />
                      </div>
                    )}
                    {gradeUI.isGrade4 && (
                      <div className="shrink-0">
                        <Mbweha mood="thinking" size={96} speechText={language === 'sw' ? 'Uko tayari?' : 'Ready to explore?'} />
                      </div>
                    )}
                  </div>

                  <p className="text-base leading-relaxed font-medium text-foreground">
                    {isKisw
                      ? (teachCards[currentTeachCardIdx]?.body?.sw || teachCards[currentTeachCardIdx]?.body?.en)
                      : (teachCards[currentTeachCardIdx]?.body?.en || (teachCards[currentTeachCardIdx]?.body as any))}
                  </p>

                  {/* Worked Example */}
                  {teachCards[currentTeachCardIdx]?.workedExample && (
                    <div className={`rounded-2xl p-4 space-y-2 border ${
                      gradeUI.isGrade5
                        ? 'bg-surface border-2 border-[#0D0D0D] text-foreground shadow-[2px_2px_0_#0D0D0D]'
                        : 'bg-primary-soft border border-primary-soft-border text-foreground'
                    }`}>
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-primary">
                        <span>📝</span>
                        <span>{language === 'sw' ? 'Mfano Uliofanywa' : 'Worked Example'}</span>
                      </span>
                      <p className="text-sm font-mono leading-relaxed text-foreground">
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
                        ? 'bg-surface border-2 border-[#0D0D0D] text-foreground'
                        : 'bg-reward-soft border border-reward-soft-border text-reward-soft-text'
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
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrentTeachCardIdx(prev => prev + 1);
                    }}
                    className={`w-full py-4 font-black text-base shadow-xl cursor-pointer active:scale-98 transition-all min-h-[56px] ${
                      gradeUI.isGrade5
                        ? 'rounded-[14px] bg-reward hover:opacity-90 text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : 'rounded-button bg-cta hover:opacity-95 text-on-cta shadow-md'
                    }`}
                  >
                    {language === 'sw' ? 'DOKEZO LIFUATALO' : 'NEXT TIP'} ➔
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setIsTeaching(false);
                    }}
                    className={`w-full py-4 font-black text-base shadow-xl cursor-pointer active:scale-98 transition-all min-h-[56px] ${
                      gradeUI.isGrade5
                        ? 'rounded-[14px] bg-error hover:opacity-90 text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : 'rounded-button bg-cta hover:opacity-95 text-on-cta shadow-md'
                    }`}
                  >
                    {language === 'sw' ? 'ANZA MISSION' : 'START MISSION'} ➔
                  </button>
                )}
              </div>
            </div>
          ) : currentQ ? (
            /* Active Question Challenge */
            <div className="space-y-4 animate-fade-in pb-24 w-full">
              {/* Grade Mascot / Companion Reaction Banner */}
              {gradeUI.isGrade3 && (
                <div className="flex flex-col items-center justify-center -mb-1 gap-2">
                  {/* On fire chip after 3 correct */}
                  {solvedCount >= 3 && (
                    <motion.div
                      initial={{ scale: 0, y: -8 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent text-on-cta font-black text-base shadow-md border-2 border-border"
                    >
                      <motion.span
                        animate={{ scale: [1, 1.25, 1], rotate: [-6, 6, -6] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                      >
                        🔥
                      </motion.span>
                      <span>{language === 'sw' ? 'Uko moto!' : 'On fire!'} ({solvedCount} {language === 'sw' ? 'mfululizo' : 'in a row'})</span>
                    </motion.div>
                  )}

                  <Kasuku
                    mood={answerSubmitted ? (isCurrentCorrect ? 'cheering' : 'oops') : 'happy'}
                    size={72}
                    speechText={
                      answerSubmitted
                        ? isCurrentCorrect
                          ? (language === 'sw' ? 'Safi sana! Umepatia!' : 'Awesome job!')
                          : (language === 'sw' ? 'Jaribu tena! Unaweza!' : "Keep trying! You've got this!")
                        : undefined
                    }
                  />
                </div>
              )}

              {gradeUI.isGrade4 && (
                <div className="flex items-center justify-between -mb-1 px-1">
                  {/* Streak milestone chip */}
                  {solvedCount >= 3 ? (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-card text-foreground font-black text-xs border-2 border-line shadow-sm"
                    >
                      <span>⭐</span>
                      <span>{language === 'sw' ? 'Mfululizo wa Masomo:' : 'Story Streak:'} {solvedCount}</span>
                    </motion.div>
                  ) : <div />}

                  {/* Corner Fox (56px) - Cheers only on streak milestones */}
                  <div className="shrink-0">
                    <Mbweha
                      mood={
                        answerSubmitted
                          ? isCurrentCorrect && solvedCount >= 3
                            ? 'cheering'
                            : isCurrentCorrect
                            ? 'waving'
                            : 'curious'
                          : 'calm'
                      }
                      size={56}
                    />
                  </div>
                </div>
              )}

              {gradeUI.isGrade5 && solvedCount >= 2 && (
                <div className="flex items-center justify-center -mb-1">
                  <span className="px-3 py-1 bg-reward text-[#0D0D0D] font-black text-xs rounded border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] uppercase tracking-wider">
                    🔥 {solvedCount}X COMBO!
                  </span>
                </div>
              )}

              {/* Question Header: Read Aloud + Single Hint Button with Coin Cost */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className={`flex items-center gap-2.5 px-5 py-3.5 border-2 font-bold text-base transition-all cursor-pointer min-h-[56px] ${
                    gradeUI.isGrade5
                      ? isSpeaking
                        ? 'bg-primary text-white border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] animate-pulse ring-2 ring-primary/40'
                        : 'bg-card hover:bg-reward text-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                      : isSpeaking
                      ? 'bg-primary text-white border-primary-dark rounded-full animate-pulse ring-2 ring-ring/40'
                      : 'bg-card hover:bg-surface-hover text-foreground border-line rounded-full shadow-sm'
                  }`}
                  title={language === 'sw' ? 'Soma swali kwa sauti' : 'Read question aloud'}
                  aria-label="Read question aloud"
                >
                  <span className="text-xl">{isSpeaking ? '🔊' : '🔉'}</span>
                  <span>{isSpeaking ? (language === 'sw' ? 'Inasoma...' : 'Reading...') : (language === 'sw' ? 'Soma kwa Sauti' : 'Read Aloud')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseHint}
                  disabled={answerSubmitted || Boolean(activeHint)}
                  className={`flex items-center gap-2 px-5 py-3.5 border-2 font-black text-base transition-all min-h-[56px] ${
                    gradeUI.isGrade5
                      ? answerSubmitted || Boolean(activeHint)
                        ? 'bg-surface border-[3px] border-[#0D0D0D] text-text-muted cursor-not-allowed opacity-60 rounded-[14px]'
                        : 'bg-reward hover:opacity-90 text-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer'
                      : answerSubmitted || Boolean(activeHint)
                      ? 'bg-[#F3F4F6] border-[#D1D5DB] text-[#9CA3AF] cursor-not-allowed opacity-60 rounded-2xl shadow-none'
                      : 'bg-[#FFF3C4] hover:opacity-90 border-[#F5B301] text-[#92400E] rounded-2xl shadow-sm hover:shadow-md active:scale-95 cursor-pointer'
                  }`}
                  title={answerSubmitted || Boolean(activeHint) ? 'Hint unavailable or already used' : 'Spend 1 Coin for a hint'}
                >
                  <span className="text-xl">💡</span>
                  <span>{language === 'sw' ? 'Dokezo (1 🪙)' : 'Hint (1 🪙)'}</span>
                </button>
              </div>

              {/* Hint Drawer */}
              {activeHint && (
                <div className={`p-4 rounded-2xl border-2 text-xs leading-relaxed flex items-start gap-3 animate-fade-in shadow-sm ${
                  gradeUI.isGrade5
                    ? 'bg-surface border-[3px] border-[#0D0D0D] text-foreground shadow-[4px_4px_0_#0D0D0D] rounded-[14px]'
                    : 'bg-[#FFF3C4] border-[#F5B301] text-[#1E1B4B]'
                }`}>
                  <span className="text-xl shrink-0">{gradeUI.isGrade5 ? '🕹️' : '💡'}</span>
                  <div>
                    <span className={`font-black block uppercase tracking-wide ${gradeUI.isGrade5 ? 'text-reward' : 'text-[#92400E]'}`}>{
                      gradeUI.isGrade5 ? 'ARCADE HINT:' : gradeUI.isGrade3 ? "Kasuku's Hint:" : gradeUI.isGrade4 ? "Mbweha's Story Clue:" : gradeUI.isGrade6 ? 'CBC STUDY HINT:' : "Rafiki's Worked Hint:"
                    }</span>
                    <p className="mt-1 font-medium">{activeHint}</p>
                  </div>
                </div>
              )}

              {/* Content Integrity: Notice if previous question was invalid and skipped */}
              {skippedNotice && (
                <div className="p-3.5 bg-[#FFF8EB] border-2 border-[#F5B301] rounded-2xl flex items-center gap-3 text-[#1E1B4B] text-xs sm:text-sm font-bold animate-fade-in shadow-sm">
                  <span className="text-xl shrink-0">🦉</span>
                  <span>{skippedNotice}</span>
                </div>
              )}

              {/* Question Renderer Engine with Error Boundary */}
              <div className={`p-4 sm:p-5 border-2 border-line bg-card text-foreground shadow-card rounded-card ${
                gradeUI.isGrade5 ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]' : ''
              }`}>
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
                    attemptId={attemptId}
                    language={language}
                  />
                </QuestionErrorBoundary>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* 4. Bottom Action & Feedback Drawer (Duolingo Style: Green for Correct, Red for Wrong) */}
      {!isComplete && !loading && !isTeaching && (
        <div
          className={`shrink-0 border-t-4 px-4 sm:px-8 py-4 sm:py-5 transition-all ${
            answerSubmitted
              ? isCurrentCorrect
                ? 'bg-success border-success text-white shadow-2xl'
                : 'bg-error border-error text-white shadow-2xl'
              : gradeUI.isGrade4 ? 'bg-navy border-navy-border text-white' : 'bg-surface border-line text-foreground'
          } ${gradeUI.isGrade5 ? 'border-t-[3px] border-[#0D0D0D]' : ''}`}
        >
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Feedback Message */}
            {answerSubmitted ? (
              <motion.div
                animate={
                  gradeUI.isGrade3 && !isCurrentCorrect
                    ? { x: [-6, 6, -4, 4, -2, 2, 0] }
                    : undefined
                }
                transition={{ duration: 0.4 }}
                className="flex items-start gap-3.5 w-full sm:w-auto"
              >
                {isCurrentCorrect ? (
                  <motion.div
                    initial={{ scale: 0.5, rotate: -20 }}
                    animate={{ scale: [0.5, 1.25, 1], rotate: [-20, 15, 0] }}
                    transition={{ type: 'spring', damping: 12, stiffness: 200 }}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg font-black relative overflow-hidden bg-white/20 text-white border border-white/40"
                  >
                    <span>✓</span>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: [0.8, 1.08, 1] }}
                    transition={{ duration: 0.3 }}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg font-black bg-white/20 text-white border border-white/40"
                  >
                    <span>💡</span>
                  </motion.div>
                )}

                <div className="text-left space-y-1.5">
                  {isCurrentCorrect ? (
                    <>
                      <div className="flex items-center gap-2">
                        <h4 className="text-lg sm:text-xl font-black text-white">
                          Hongera!
                        </h4>
                        <span className="text-base">🎉</span>
                      </div>
                      <p className="text-sm sm:text-base font-medium leading-snug text-white">
                        {getFirstSentence(currentQ?.explanation) || (language === 'sw' ? 'Umefanya vizuri sana! Endelea hivi!' : 'Great job! You found the right solution!')}
                      </p>
                      <p className="text-xs font-bold text-reward">
                        +10 XP ⚡
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 className="text-lg sm:text-xl font-black text-white">
                        {language === 'sw' ? 'Karibu upate!' : 'Almost!'}
                      </h4>
                      <p className="text-base sm:text-lg font-bold text-white">
                        {language === 'sw' ? 'Jibu Sahihi' : 'Correct Answer'}: {getCorrectAnswerLabel(currentQ)}
                      </p>
                      <p className="text-xs sm:text-sm font-medium leading-relaxed max-w-md text-white/90">
                        {getFirstSentence(currentQ?.explanation) || (language === 'sw' ? 'Kumbuka dokezo na jaribu tena mwishoni mwa somo.' : 'Think about the clues and try again at the end of the lesson.')}
                      </p>
                    </>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="hidden sm:block text-xs sm:text-sm font-medium text-text-muted">
                {language === 'sw' ? 'Chagua jibu kisha kagua' : 'Select an answer to continue'}
              </div>
            )}

            {/* Main Action Button (Min 56px height, 18px+ text) */}
            <div className="w-full sm:w-auto shrink-0">
              {answerSubmitted ? (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className={`w-full sm:w-56 py-4 px-6 font-black text-lg shadow-xl transition-all cursor-pointer active:scale-95 min-h-[56px] ${
                    gradeUI.isGrade5
                      ? 'rounded-[14px] bg-reward hover:opacity-90 text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D]'
                      : 'rounded-button bg-cta text-on-cta shadow-md hover:opacity-95'
                  }`}
                >
                  {language === 'sw' ? 'ENDELEA' : 'CONTINUE'} ➔
                </button>
              ) : (
                <button
                  type="button"
                  disabled={currentAnswer === null || currentAnswer === undefined || currentAnswer === ''}
                  onClick={handleCheckAnswer}
                  className={`w-full sm:w-56 py-4 px-6 font-black text-lg transition-all min-h-[56px] ${
                    currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                      ? gradeUI.isGrade5
                        ? 'rounded-[14px] bg-reward hover:opacity-95 text-[#0D0D0D] font-black border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : 'rounded-button bg-cta hover:opacity-90 text-on-cta shadow-md cursor-pointer active:scale-95'
                      : gradeUI.isGrade5
                      ? 'rounded-[14px] bg-surface text-text-muted border-[3px] border-[#0D0D0D] cursor-not-allowed'
                      : 'rounded-button bg-surface border border-line text-text-muted cursor-not-allowed opacity-60'
                  }`}
                >
                  {language === 'sw' ? 'KAGUA JIBU' : 'CHECK ANSWER'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. Out of Hearts Emergency Sheet (With Refill & Practice Mode Options) */}
      <AnimatePresence>
        {isOutOfHearts && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card border-2 border-line rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl text-foreground"
            >
              <div className="w-18 h-18 mx-auto rounded-3xl bg-reward-soft border-2 border-reward-soft-border flex items-center justify-center text-4xl shadow-lg">
                💖
              </div>
              <div>
                <h3 className="text-xl font-black text-foreground">
                  {language === 'sw' ? 'Mioyo Imeisha!' : 'Out of Hearts!'}
                </h3>
                <p className="text-xs text-primary font-bold mt-1">
                  Don't worry, mistakes help our brains grow!
                </p>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Refill your hearts instantly with a quick review, or continue in Practice Mode with infinite hearts.
              </p>
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleQuickRefill}
                  className="w-full py-3.5 rounded-button bg-cta hover:opacity-90 text-on-cta font-black text-sm cursor-pointer shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 min-h-[56px]"
                >
                  <span>✨</span>
                  <span>QUICK REVIEW TO REFILL (+5 ❤️)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setIsPracticeMode(true);
                    setIsOutOfHearts(false);
                  }}
                  className="w-full py-3.5 rounded-button bg-surface hover:bg-surface-hover border-2 border-line text-foreground font-black text-xs cursor-pointer shadow-md active:scale-98 transition-all flex items-center justify-center gap-2 min-h-[56px]"
                >
                  <span>♾️</span>
                  <span>{language === 'sw' ? 'ENDELEA KWENYE HALI YA MAZOEZI (∞ Uhai)' : 'CONTINUE IN PRACTICE MODE (∞ Hearts)'}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-button bg-transparent hover:bg-surface-hover text-text-muted hover:text-foreground font-bold text-xs cursor-pointer transition-all min-h-[56px] flex items-center justify-center"
                >
                  {language === 'sw' ? 'RUDI NYUMBANI 🏠' : 'RETURN TO HOME 🏠'}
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
