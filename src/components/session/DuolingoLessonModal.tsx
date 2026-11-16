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
import { CheckIcon, CloseIcon, StarIcon, TrophyIcon, FlameIcon, BoltIcon, CoinIcon, SparklesIcon, LightbulbIcon, ArrowRightIcon, SpeakerIcon, SpeakerMuteIcon, CelebrationBurst, HeartIcon } from '../common/JifunoIcons.js';
import { prefetchNextQuest } from '../../utils/perfCache.js';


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
    <div className={`fixed inset-0 z-50 flex flex-col select-none animate-fade-in overflow-hidden transition-colors ${
      gradeUI.isGrade3
        ? 'bg-[#FFD84D] text-[#1A1A2E]'
        : gradeUI.isGrade4
        ? 'bg-[#3A27B0] text-white'
        : gradeUI.isGrade5
        ? 'bg-[#14123A] text-white'
        : gradeUI.isGrade6
        ? 'bg-[#E3DEFF] text-[#161622]'
        : 'bg-background text-foreground'
    }`}>
      {/* 1. Full-Screen Focus Top Bar */}
      <div className={`px-4 md:px-8 py-3.5 flex items-center justify-between gap-4 shrink-0 transition-colors ${
        gradeUI.isGrade3
          ? 'bg-[#FFC21A] border-b-2 border-[#FF6A00] text-[#1A1A2E]'
          : gradeUI.isGrade4
          ? 'bg-[#4F3CD0] border-b-2 border-[#6A4DFF] text-white'
          : gradeUI.isGrade5
          ? 'bg-[#0D0D0D] border-b-[3px] border-[#0D0D0D] text-white shadow-[0_4px_12px_rgba(0,0,0,0.3)]'
          : gradeUI.isGrade6
          ? 'bg-white border-b border-[#D6D6E2] text-[#161622] shadow-xs'
          : 'border-b border-border bg-card/90 text-foreground'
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
        <div className={`flex-1 max-w-xl mx-2 rounded-full h-4 overflow-hidden border shadow-inner ${
          gradeUI.isGrade3
            ? 'bg-[#FFC21A] border-[#FF6A00]'
            : gradeUI.isGrade4
            ? 'bg-[#4F3CD0] border-[#6A4DFF]'
            : gradeUI.isGrade5
            ? 'bg-[#14123A] border-2 border-[#0D0D0D] rounded-[8px]'
            : gradeUI.isGrade6
            ? 'bg-[#CFC7FF] border border-[#D6D6E2]'
            : 'bg-surface border-border'
        }`}>
          <motion.div
            className={`h-full ${
              gradeUI.isGrade3
                ? 'bg-[#5B2EFF] rounded-full'
                : gradeUI.isGrade4
                ? 'bg-[#FFC400] rounded-full'
                : gradeUI.isGrade5
                ? 'bg-[#FFD60A] rounded-[6px]'
                : gradeUI.isGrade6
                ? 'bg-[#4A34E0] rounded-full'
                : 'bg-emerald-500 rounded-full'
            }`}
            style={
              gradeUI.isGrade5
                ? {
                    backgroundImage: 'repeating-linear-gradient(45deg, #FFD60A, #FFD60A 8px, #E5B220 8px, #E5B220 16px)'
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
            className={`flex items-center gap-2 px-4 py-2 border-2 font-black text-base transition-all min-h-[56px] ${
              gradeUI.isGrade3
                ? 'bg-white border-[#E2CFAE] text-[#1A1A2E] shadow-sm rounded-full'
                : gradeUI.isGrade4
                ? 'bg-white border-[#DCC9AC] text-[#1A1A2E] shadow-sm rounded-[18px]'
                : gradeUI.isGrade5
                ? 'bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D] rounded-[14px]'
                : gradeUI.isGrade6
                ? 'bg-white border border-[#D6D6E2] text-[#161622] shadow-xs rounded-[14px]'
                : hearts <= 1
                ? 'rounded-2xl bg-rose-950/70 border-rose-500 text-rose-300 animate-pulse'
                : 'rounded-2xl bg-rose-950/40 border-rose-700/60 text-rose-400'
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
              <div className="w-14 h-14 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-bold text-emerald-300">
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
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.18)] bg-white">
                  <StorybookScene sceneId="mtkenya" height={130} parallax />
                  <div className="p-4 -mt-3 relative z-10 flex flex-col items-center justify-center bg-white">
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
                    className="text-2xl font-black text-[#FFD60A] font-display uppercase tracking-wider"
                    style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                  >
                    MISSION COMPLETE
                  </div>
                  <div className="inline-block px-3 py-1 bg-[#FF3B1F] text-white font-black text-xs uppercase rounded-[6px] border border-white">
                    LEVEL UP! RANK #2 NAIROBI
                  </div>
                </motion.div>
              ) : gradeUI.isGrade6 ? (
                /* Grade 6 Clean Assessment Completion Card */
                <div className="rounded-[18px] bg-white border border-[#D6D6E2] shadow-xs p-5 space-y-3 text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#CFC7FF] border border-[#D6D6E2] flex items-center justify-center text-3xl shadow-xs">
                    🎓
                  </div>
                  <span className="text-[11px] font-bold text-[#4A34E0] bg-[#CFC7FF] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    CBC Formative Assessment Cleared
                  </span>
                </div>
              ) : (
                <div className="w-24 h-24 mx-auto rounded-3xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-6xl shadow-2xl shadow-amber-500/20 animate-bounce">
                  🏆
                </div>
              )}

              <div>
                <h2 className={`text-3xl font-black font-display ${gradeUI.isGrade5 ? 'text-white' : 'text-[#1E1B4B]'}`}>
                  {language === 'sw' ? 'Hongera Sana!' : 'Lesson Complete!'}
                </h2>
                <p className={`text-sm font-bold mt-1 ${
                  gradeUI.isGrade3 ? 'text-[#5B2EFF]' : gradeUI.isGrade4 ? 'text-[#FFC400]' : gradeUI.isGrade6 ? 'text-[#4A34E0]' : 'text-[#5B3FD9]'
                }`}>
                  {questTitle}
                </p>
              </div>

              {/* Star Rating */}
              <div className="flex items-center justify-center gap-2 text-3xl">
                {[1, 2, 3].map(st => (
                  <span key={st} className={st <= earnedStars ? (gradeUI.isGrade3 || gradeUI.isGrade4 || gradeUI.isGrade6 ? 'text-[#F2B705]' : 'text-amber-400') : 'text-gray-400 opacity-40'}>
                    ⭐
                  </span>
                ))}
              </div>

              {/* Rewards Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-2xl text-center border-2 ${
                  gradeUI.isGrade3
                    ? 'bg-white border-[#E2CFAE] shadow-sm'
                    : gradeUI.isGrade4
                    ? 'bg-white border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] rounded-[22px]'
                    : gradeUI.isGrade5
                    ? 'bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]'
                    : gradeUI.isGrade6
                    ? 'bg-white border border-[#D6D6E2] shadow-xs rounded-[16px]'
                    : 'bg-white border-2 border-[#E2CFAE] shadow-sm'
                }`}>
                  <span className="text-[10px] uppercase font-bold block text-[#6B6488]">
                    Total XP
                  </span>
                  <span className={`text-2xl font-black mt-1 block ${
                    gradeUI.isGrade3 ? 'text-[#5B3FD9]' : gradeUI.isGrade4 ? 'text-[#4F35C2]' : gradeUI.isGrade5 ? 'text-[#5A48D8]' : gradeUI.isGrade6 ? 'text-[#4B3FC4]' : 'text-[#5B3FD9]'
                  }`}>
                    +{xpReward} XP
                  </span>
                </div>
                <div className={`p-4 rounded-2xl text-center border-2 ${
                  gradeUI.isGrade3
                    ? 'bg-white border-[#E2CFAE] shadow-sm'
                    : gradeUI.isGrade4
                    ? 'bg-white border-[#DCC9AC] shadow-[0_10px_24px_rgba(79,53,194,0.10)] rounded-[22px]'
                    : gradeUI.isGrade5
                    ? 'bg-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]'
                    : gradeUI.isGrade6
                    ? 'bg-white border border-[#D6D6E2] shadow-xs rounded-[16px]'
                    : 'bg-white border-2 border-[#E2CFAE] shadow-sm'
                }`}>
                  <span className="text-[10px] uppercase font-bold block text-[#6B6488]">
                    Coins Earned
                  </span>
                  <span className={`text-2xl font-black mt-1 block ${
                    gradeUI.isGrade3 ? 'text-[#FF8A1F]' : gradeUI.isGrade4 ? 'text-[#F28C28]' : gradeUI.isGrade5 ? 'text-[#F5C437]' : gradeUI.isGrade6 ? 'text-[#E07A3C]' : 'text-[#FF8A1F]'
                  }`}>
                    +{coinReward} 🪙
                  </span>
                </div>
              </div>

              {/* Praise Dialogue */}
              <div className={`p-4 rounded-2xl border flex items-center gap-3.5 text-left ${
                gradeUI.isGrade3
                  ? 'bg-white border-2 border-[#E2CFAE] text-[#1A1A2E] shadow-sm'
                  : gradeUI.isGrade4
                  ? 'bg-white border-2 border-[#DCC9AC] text-[#1A1A2E] shadow-sm rounded-[22px]'
                  : gradeUI.isGrade5
                  ? 'bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[4px_4px_0_#0D0D0D] rounded-[14px]'
                  : gradeUI.isGrade6
                  ? 'bg-white border border-[#D6D6E2] text-[#161622] shadow-xs rounded-[16px]'
                  : 'bg-white border-2 border-[#DCC9AC] text-[#1E1B4B] shadow-sm'
              }`}>
                <span className="text-3xl shrink-0">{gradeUI.isGrade3 ? '🦜' : gradeUI.isGrade4 ? '🦊' : gradeUI.isGrade5 ? '⚡' : gradeUI.isGrade6 ? '🎓' : '🦉'}</span>
                <p className="text-xs font-semibold leading-relaxed text-[#1E1B4B]">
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
                  gradeUI.isGrade3
                    ? 'rounded-full bg-[#5B3FD9] hover:bg-[#3F28A8] text-white shadow-[#5B3FD9]/30'
                    : gradeUI.isGrade4
                    ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                    : gradeUI.isGrade5
                    ? 'rounded-[14px] bg-[#E9442F] hover:bg-[#D43824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]'
                    : gradeUI.isGrade6
                    ? 'rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-sm font-bold'
                    : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950'
                }`}
              >
                {language === 'sw' ? 'ENDELEA' : 'CONTINUE'}
              </button>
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
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrentTeachCardIdx(prev => prev + 1);
                    }}
                    className={`w-full py-4 font-black text-base shadow-xl cursor-pointer active:scale-98 transition-all min-h-[56px] ${
                      gradeUI.isGrade5
                        ? 'rounded-[14px] bg-[#F5C437] hover:bg-[#e4b52c] text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : gradeUI.isGrade4
                        ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                        : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950'
                    }`}
                  >
                    {language === 'sw' ? 'DOKEZO LIFUATALO' : 'NEXT TIP'}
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
                        ? 'rounded-[14px] bg-[#E9442F] hover:bg-[#d63824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : gradeUI.isGrade4
                        ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                        : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950'
                    }`}
                  >
                    {language === 'sw' ? 'ANZA MISSION' : 'START MISSION'}
                  </button>
                )}
              </div>
            </div>
          ) : currentQ ? (
            /* Active Question Challenge */
            <div className="space-y-4 animate-fade-in pb-24 w-full">
              {/* Grade Mascot / Companion Reaction Banner (Phase 2) */}
              {gradeUI.isGrade3 && (
                <div className="flex flex-col items-center justify-center -mb-1 gap-2">
                  {/* On fire chip after 3 correct */}
                  {solvedCount >= 3 && (
                    <motion.div
                      initial={{ scale: 0, y: -8 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FF8A1F] text-[#1A1A2E] font-black text-xs shadow-md border-2 border-[#1A1A2E]/10"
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white text-[#1A1A2E] font-black text-xs border-2 border-[#6A4DFF] shadow-sm"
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
                  <span className="px-3 py-1 bg-[#F5C437] text-[#0D0D0D] font-black text-xs rounded border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] uppercase tracking-wider">
                    <span className="flex items-center gap-1.5"><FlameIcon size={14} color="#FF5A1F" /> {solvedCount}X COMBO!</span>
                  </span>
                </div>
              )}

              {/* Question Header: Read Aloud + Single Hint Button with Coin Cost */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className={`flex items-center gap-2.5 px-5 py-3.5 rounded-2xl border-2 font-bold text-base transition-all cursor-pointer min-h-[56px] ${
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
                  <span>{isSpeaking ? (language === 'sw' ? 'Inasoma...' : 'Reading...') : (language === 'sw' ? 'Soma kwa Sauti' : 'Read Aloud')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseHint}
                  disabled={answerSubmitted || Boolean(activeHint)}
                  className={`flex items-center gap-2 px-5 py-3.5 border-2 font-black text-base transition-all min-h-[56px] ${
                    gradeUI.isGrade5
                      ? answerSubmitted || Boolean(activeHint)
                        ? 'bg-[#3A3A4D] border-[3px] border-[#0D0D0D] text-gray-400 cursor-not-allowed opacity-60 rounded-[14px]'
                        : 'bg-[#FFD60A] hover:bg-[#FFC400] text-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer'
                      : answerSubmitted || Boolean(activeHint)
                      ? 'bg-[#F3F4F6] border-[#D1D5DB] text-[#9CA3AF] cursor-not-allowed opacity-60 rounded-2xl shadow-none'
                      : 'bg-[#FFF3C4] hover:bg-[#FEEAA0] border-[#F5B301] text-[#92400E] rounded-2xl shadow-sm hover:shadow-md active:scale-95 cursor-pointer'
                  }`}
                  title={answerSubmitted || Boolean(activeHint) ? 'Hint unavailable or already used' : 'Spend 1 Coin for a hint'}
                >
                  <LightbulbIcon size={20} className="inline text-reward" />
                  <span>{language === 'sw' ? 'Dokezo (1 Sarafu)' : 'Hint (1 Coin)'}</span>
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
                    <span className={`font-black block uppercase tracking-wide ${gradeUI.isGrade5 ? 'text-[#FFD60A]' : 'text-[#92400E]'}`}>{
                      gradeUI.isGrade5 ? 'ARCADE HINT:' : gradeUI.isGrade3 ? "Kasuku's Hint:" : gradeUI.isGrade4 ? "Mbweha's Story Clue:" : gradeUI.isGrade6 ? 'CBC STUDY HINT:' : "Rafiki's Worked Hint:"
                    }</span>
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

              {/* Question Renderer Engine with Error Boundary */}
              <div className={
                gradeUI.isGrade3
                  ? 'bg-white rounded-3xl p-4 sm:p-5 border-2 border-[#E2CFAE] shadow-md text-[#1E1B4B]'
                  : gradeUI.isGrade4
                  ? 'bg-white rounded-[22px] p-4 sm:p-5 border-2 border-[#DCC9AC] shadow-md text-[#1E1B4B]'
                  : gradeUI.isGrade5
                  ? 'bg-white rounded-[16px] p-4 sm:p-5 border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#0D0D0D]'
                  : gradeUI.isGrade6
                  ? 'bg-white rounded-[18px] p-4 sm:p-5 border border-[#D6D6E2] shadow-sm text-[#161622]'
                  : 'bg-card rounded-2xl p-4 sm:p-5 border border-line shadow-sm text-[#1E1B4B]'
              }>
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
            gradeUI.isGrade5
              ? answerSubmitted
                ? isCurrentCorrect
                  ? 'bg-[#00B24C] border-t-[3px] border-[#0D0D0D] shadow-2xl text-white'
                  : 'bg-[#FF3B1F] border-t-[3px] border-[#0D0D0D] shadow-2xl text-white'
                : 'bg-[#FFD60A] border-t-[3px] border-[#0D0D0D] text-[#0D0D0D]'
              : gradeUI.isGrade3
              ? answerSubmitted
                ? isCurrentCorrect
                  ? 'bg-[#00A84F] border-[#00A84F] shadow-2xl text-white'
                  : 'bg-[#E0143C] border-[#E0143C] shadow-2xl text-white'
                : 'bg-white border-[#FFC21A] text-[#1A1A2E]'
              : gradeUI.isGrade4
              ? answerSubmitted
                ? isCurrentCorrect
                  ? 'bg-[#00A84F] border-[#00A84F] shadow-2xl text-white'
                  : 'bg-[#E0143C] border-[#E0143C] shadow-2xl text-white'
                : 'bg-white border-[#6A4DFF] text-[#1A1A2E]'
              : gradeUI.isGrade6
              ? answerSubmitted
                ? isCurrentCorrect
                  ? 'bg-white border-t-4 border-[#0E9F4F] text-[#161622] shadow-md'
                  : 'bg-white border-t-4 border-[#D61F3A] text-[#161622] shadow-md'
                : 'bg-white border-t border-[#D6D6E2] text-[#161622]'
              : answerSubmitted
              ? isCurrentCorrect
                ? 'bg-emerald-950/95 border-emerald-400 shadow-2xl'
                : 'bg-amber-950/95 border-amber-500 shadow-2xl'
              : 'bg-slate-950 border-slate-900'
          }`}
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
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg font-black relative overflow-hidden ${
                      gradeUI.isGrade5
                        ? 'bg-[#0D0D0D] text-[#F5C437] border-2 border-white rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
                        : gradeUI.isGrade3
                        ? 'bg-[#1FA85A] text-white'
                        : gradeUI.isGrade4
                        ? 'bg-[#1E9E52] text-white'
                        : gradeUI.isGrade6
                        ? 'bg-[#178F45] text-white rounded-[14px]'
                        : 'bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <CheckIcon size={24} color="#FFFFFF" animated />
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: [0.8, 1.08, 1] }}
                    transition={{ duration: 0.3 }}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-lg font-black ${
                      gradeUI.isGrade5
                        ? 'bg-[#0D0D0D] text-white border-2 border-white rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
                        : gradeUI.isGrade3
                        ? 'bg-[#FF8A1F] text-[#1A1A2E]'
                        : gradeUI.isGrade4
                        ? 'bg-[#D92D45] text-white'
                        : gradeUI.isGrade6
                        ? 'bg-[#D63A40] text-white rounded-[14px]'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    <LightbulbIcon size={24} color="#FFFFFF" />
                  </motion.div>
                )}

                <div className="text-left space-y-1.5">
                  {isCurrentCorrect ? (
                    <>
                      <div className="flex items-center gap-2">
                        <h4 className={`text-lg sm:text-xl font-black ${
                          gradeUI.isGrade5 ? 'text-white uppercase' : gradeUI.isGrade3 ? 'text-[#1FA85A]' : gradeUI.isGrade4 ? 'text-[#1E9E52]' : gradeUI.isGrade6 ? 'text-[#178F45]' : 'text-[#00A84F]'
                        }`}>
                          Hongera!
                        </h4>
                        <span className="text-base">🎉</span>
                      </div>
                      <p className={`text-sm sm:text-base font-medium leading-snug ${
                        gradeUI.isGrade5 ? 'text-white' : 'text-[#1E1B4B]'
                      }`}>
                        {getFirstSentence(currentQ?.explanation) || (language === 'sw' ? 'Umefanya vizuri sana! Endelea hivi!' : 'Great job! You found the right solution!')}
                      </p>
                      <p className={`text-xs font-bold ${
                        gradeUI.isGrade5 ? 'text-[#F5C437] font-black' : gradeUI.isGrade3 ? 'text-[#5B3FD9]' : gradeUI.isGrade4 ? 'text-[#4F35C2]' : gradeUI.isGrade6 ? 'text-[#4B3FC4]' : 'text-[#5B2EFF]'
                      }`}>
                        +10 XP
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 className={`text-lg sm:text-xl font-black ${
                        gradeUI.isGrade5 ? 'text-white uppercase' : gradeUI.isGrade3 ? 'text-[#FF8A1F]' : gradeUI.isGrade4 ? 'text-[#D92D45]' : gradeUI.isGrade6 ? 'text-[#D63A40]' : 'text-[#E0143C]'
                      }`}>
                        {language === 'sw' ? ENCOURAGING_WRONG_SW : ENCOURAGING_WRONG_EN}
                      </h4>
                      <p className={`text-base sm:text-lg font-bold ${
                        gradeUI.isGrade5 ? 'text-white' : 'text-[#1E1B4B]'
                      }`}>
                        {language === 'sw' ? 'Jibu Sahihi' : 'Correct Answer'}: {getCorrectAnswerLabel(currentQ)}
                      </p>
                      <p className={`text-xs sm:text-sm font-medium leading-relaxed max-w-md ${
                        gradeUI.isGrade5 ? 'text-white/90' : 'text-[#6B6488]'
                      }`}>
                        {getFirstSentence(currentQ?.explanation) || (language === 'sw' ? 'Kumbuka dokezo na jaribu tena mwishoni mwa somo.' : 'Think about the clues and try again at the end of the lesson.')}
                      </p>
                    </>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className={`hidden sm:block text-xs sm:text-sm font-medium ${
                gradeUI.isGrade5 ? 'text-[#1A1A1A] font-bold' : 'text-[#6B6488]'
              }`}>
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
                      ? 'rounded-[14px] bg-[#F5C437] hover:bg-[#e4b52c] text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                      : gradeUI.isGrade3
                      ? isCurrentCorrect
                        ? 'rounded-full bg-[#1FA85A] hover:bg-[#188c4b] text-white shadow-[#1FA85A]/30'
                        : 'rounded-full bg-[#5B3FD9] hover:bg-[#3F28A8] text-white shadow-[#5B3FD9]/30'
                      : gradeUI.isGrade4
                      ? isCurrentCorrect
                        ? 'rounded-[18px] bg-[#1E9E52] hover:bg-[#188c4b] text-white shadow-[0_10px_24px_rgba(30,158,82,0.22)]'
                        : 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                      : gradeUI.isGrade6
                      ? 'rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-sm font-bold'
                      : isCurrentCorrect
                      ? 'rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-emerald-500/30'
                      : 'rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30'
                  }`}
                >
                  {language === 'sw' ? 'ENDELEA' : 'CONTINUE'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={currentAnswer === null || currentAnswer === undefined || currentAnswer === ''}
                  onClick={handleCheckAnswer}
                  className={`w-full sm:w-56 py-4 px-6 font-black text-lg transition-all min-h-[56px] ${
                    gradeUI.isGrade5
                      ? currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                        ? 'rounded-[14px] bg-[#FFD60A] hover:bg-[#FFC400] text-[#0D0D0D] font-black border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D]'
                        : 'rounded-[14px] bg-[#26225E] text-white/50 border-[3px] border-[#0D0D0D] cursor-not-allowed'
                      : gradeUI.isGrade3
                      ? currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                        ? 'rounded-full bg-[#5B2EFF] hover:bg-[#3A14C9] text-white shadow-lg shadow-[#5B2EFF]/30 cursor-pointer active:scale-95'
                        : 'rounded-full bg-[#FFC21A] text-[#1A1A2E]/50 cursor-not-allowed'
                      : gradeUI.isGrade4
                      ? currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                        ? 'rounded-[18px] bg-[#FFC400] hover:bg-[#E5B220] text-[#1A1A2E] shadow-[0_10px_24px_rgba(255,196,0,0.3)] cursor-pointer active:scale-95'
                        : 'rounded-[18px] bg-[#4F3CD0] text-white/50 cursor-not-allowed'
                      : gradeUI.isGrade6
                      ? currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                        ? 'rounded-[14px] bg-[#4A34E0] hover:bg-[#2F1FB0] text-white shadow-sm cursor-pointer font-bold active:scale-98'
                        : 'rounded-[14px] bg-[#CFC7FF] text-[#3F3F5C] border border-[#D6D6E2] cursor-not-allowed'
                      : currentAnswer !== null && currentAnswer !== undefined && currentAnswer !== ''
                      ? 'rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/30 cursor-pointer active:scale-95'
                      : 'rounded-2xl bg-slate-800 text-gray-500 cursor-not-allowed opacity-60'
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
