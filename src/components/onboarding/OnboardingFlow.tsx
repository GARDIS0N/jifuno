import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import {
  getOnboardingState,
  setOnboardingStep,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingInterests,
  setOnboardingGoal,
  recordPlacementResult,
  recordFirstLessonCompletion,
  setParentContactInfo,
  mergeGuestProgressIntoProfile,
  markOnboardingCompleted,
  OnboardingStep
} from '../../services/onboardingStorage.js';
import {
  ONBOARDING_STEPS_CONFIG,
  INTEREST_SUBJECTS,
  DAILY_GOAL_OPTIONS,
  OnboardingStepId
} from '../../config/onboardingConfig.js';
import { getPlacementQuestionsForGrade } from '../../services/placementQuestions.js';
import { getShuffledOptions } from '../../utils/optionShuffler.js';
import { trackEvent } from '../../services/analytics.js';
import { evaluateAnswer } from '../../utils/answerValidation.js';
import { Question, User, StudentProfile, LearningSessionResult } from '../../types/cbe.js';
import { getRecommendedNextQuest } from '../../data/curriculum/index.js';
import { cbeApi } from '../../services/cbeApi.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { applyGradeTheme, GradeTheme } from '../../utils/themeManager.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';
import { StorybookScene } from '../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../illustrations/KenyanAvatars.js';
import { SubjectIcon } from '../illustrations/SubjectIcons.js';
import { StudentPencilIllustration } from '../illustrations/StudentPencilIllustration.js';
import { CircularColorWipe } from './CircularColorWipe.js';
import { GradeOnboardingHeader } from './GradeOnboardingHeader.js';
import { Grade6WeeklyChart } from './Grade6WeeklyChart.js';
import { triggerGradeCelebration, getTapAnimation } from '../../motion/motionPresets.js';

const DuolingoLessonModal = React.lazy(() =>
  import('../session/DuolingoLessonModal.js').then(m => ({ default: m.DuolingoLessonModal }))
);

interface Props {
  onCompleteOnboarding: (user: User, studentProfile: StudentProfile) => void;
  onOpenLogin: () => void;
  language?: 'en' | 'sw';
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
}

type ParentSubStep = 'PHONE' | 'PIN' | 'CONSENT';

const PIN_LENGTH = 4;

const GRADES = [
  {
    id: 'grade-3',
    num: '3' as GradeTheme,
    name: 'Grade 3',
    ageRange: 'Age 8–9',
    levelGroup: 'Lower Primary',
    icon: '🌱',
    themeColor: '#07835C',
    badge: 'Playground & Kasuku',
    descEn: 'Foundational Math, Literacy & Environment',
    descSw: 'Hesabu za Msingi, Kusoma na Mazingira'
  },
  {
    id: 'grade-4',
    num: '4' as GradeTheme,
    name: 'Grade 4',
    ageRange: 'Age 9–10',
    levelGroup: 'Upper Primary',
    icon: '🐆',
    themeColor: '#4F35C2',
    badge: 'Story World & Mbweha',
    descEn: 'Multiplication arrays, Science & Agriculture',
    descSw: 'Kuzidisha, Sayansi na Kilimo'
  },
  {
    id: 'grade-5',
    num: '5' as GradeTheme,
    name: 'Grade 5',
    ageRange: 'Age 10–11',
    levelGroup: 'Upper Primary',
    icon: '🌾',
    themeColor: '#5A48D8',
    badge: 'Arcade XP Arena',
    descEn: 'Fractions, Decimals & Intermediate Tech',
    descSw: 'Sehemu, Desimali na Teknolojia'
  },
  {
    id: 'grade-6',
    num: '6' as GradeTheme,
    name: 'Grade 6',
    ageRange: 'Age 11–12',
    levelGroup: 'Upper Primary',
    icon: '🏆',
    themeColor: '#4B3FC4',
    badge: 'CBC Focus & Analytics',
    descEn: 'Algebra, Geometry & CBC Assessment',
    descSw: 'Aljebra, Jiometria na Maandalizi ya CBC'
  }
];

export const OnboardingFlow: React.FC<Props> = ({
  onCompleteOnboarding,
  onOpenLogin,
  language = 'en',
  onNavigateLegal
}) => {
  const reducedMotion = useReducedMotionPreference();

  // Load existing or resumed state
  const persistedState = useMemo(() => getOnboardingState(), []);
  const [currentStep, setCurrentStep] = useState<OnboardingStepId>(() => {
    const s = persistedState.step;
    const validSteps: OnboardingStepId[] = [
      'WELCOME', 'GRADE', 'NAME', 'INTERESTS', 'LEVEL_CHECK',
      'FIRST_LESSON', 'DAILY_GOAL', 'SAVE_PROGRESS', 'PARENT_STEP', 'HOME'
    ];
    if (validSteps.includes(s as OnboardingStepId)) {
      return s as OnboardingStepId;
    }
    return 'WELCOME';
  });

  const [selectedGradeId, setSelectedGradeId] = useState<string>(persistedState.gradeId || 'grade-3');
  const gradeNum: GradeTheme = (selectedGradeId.replace('grade-', '') as GradeTheme) || '3';

  // Wipe transition state
  const [wipeState, setWipeState] = useState<{
    active: boolean;
    x: number;
    y: number;
    color: string;
  } | null>(null);

  const [selectedInterests, setSelectedInterestsState] = useState<string[]>(
    persistedState.selectedInterests?.length ? persistedState.selectedInterests : ['math', 'science']
  );
  const religiousStream: 'CRE' | 'IRE' | 'HRE' =
    persistedState.guestProgress?.religiousStream || persistedState.religiousStream || 'CRE';
  const [selectedGoal, setSelectedGoal] = useState<number>(persistedState.dailyGoalMinutes || 10);

  // Level check diagnostic state
  const [placementQuestions, setPlacementQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [isOptionCorrect, setIsOptionCorrect] = useState<boolean | null>(null);
  const [placementScore, setPlacementScore] = useState(0);

  // Learner name (collected early, child-facing)
  const [learnerName, setLearnerName] = useState(persistedState.guestProgress?.learnerName || '');

  // Parent guardian handoff state. The parent step is split into three
  // one-question screens: PHONE -> PIN (create, then confirm) -> CONSENT.
  const [parentSubStep, setParentSubStep] = useState<ParentSubStep>('PHONE');
  const [parentPhone, setParentPhone] = useState(persistedState.guestProgress?.parentPhone || '');
  const [parentPin, setParentPin] = useState('');
  const [parentPinConfirm, setParentPinConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parentStepError, setParentStepError] = useState<string | null>(null);

  // Track lesson duration
  const lessonStartTimeRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);

  // Top interest determines level check and first quest
  const topInterest = selectedInterests[0] || 'math';

  // Determine real first curriculum quest for chosen grade and interest
  const firstQuest = useMemo(() => {
    return getRecommendedNextQuest(selectedGradeId, [], [], topInterest);
  }, [selectedGradeId, topInterest]);

  // Load level check questions when grade or interest changes
  useEffect(() => {
    const questions = getPlacementQuestionsForGrade(selectedGradeId, topInterest);
    setPlacementQuestions(questions);
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsAnswerChecked(false);
    setIsOptionCorrect(null);
  }, [selectedGradeId, topInterest]);

  // Track abandonment on unload if onboarding not completed
  useEffect(() => {
    const handleUnload = () => {
      if (!completedRef.current && currentStep !== 'HOME') {
        trackEvent('onboarding_abandoned', { step: currentStep, gradeId: selectedGradeId });
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [currentStep, selectedGradeId]);

  // Config-driven enabled steps list
  const enabledSteps = useMemo(
    () => ONBOARDING_STEPS_CONFIG.filter(s => s.enabled),
    []
  );

  const getNextStepId = (fromStep: OnboardingStepId): OnboardingStepId => {
    const currentIndex = enabledSteps.findIndex(s => s.id === fromStep);
    if (currentIndex !== -1 && currentIndex + 1 < enabledSteps.length) {
      return enabledSteps[currentIndex + 1].id;
    }
    return 'HOME';
  };

  const getPrevStepId = (fromStep: OnboardingStepId): OnboardingStepId | null => {
    const currentIndex = enabledSteps.findIndex(s => s.id === fromStep);
    if (currentIndex > 0) {
      return enabledSteps[currentIndex - 1].id;
    }
    return null;
  };

  // Step progression helper
  const goToStep = (nextStep: OnboardingStepId) => {
    sound.playClick();
    setCurrentStep(nextStep);
    setOnboardingStep(nextStep);
  };

  // Step 1: Start -> Grade Picker
  const handleStart = () => {
    trackEvent('onboarding_started');
    goToStep(getNextStepId('WELCOME'));
  };

  // Step 2: Choose Grade -> Circular Ripple -> Name
  const handleSelectGrade = (gradeId: string, event?: React.MouseEvent) => {
    sound.playClick();
    setSelectedGradeId(gradeId);
    applyGradeTheme(gradeId);
    setOnboardingGrade(gradeId);
    trackEvent('grade_selected', { gradeId });

    const wipeColors: Record<string, string> = {
      'grade-3': '#07835C',
      'grade-4': '#3D5A40',
      'grade-5': '#E9442F',
      'grade-6': '#5B4FD1'
    };

    const x = event ? event.clientX : (typeof window !== 'undefined' ? window.innerWidth / 2 : 200);
    const y = event ? event.clientY : (typeof window !== 'undefined' ? window.innerHeight / 2 : 300);

    setWipeState({
      active: true,
      x,
      y,
      color: wipeColors[gradeId] || '#6C5CE7'
    });

    setTimeout(() => {
      goToStep(getNextStepId('GRADE'));
    }, 450);
  };

  // Step 3: Name (optional) -> Interests
  const handleConfirmName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = learnerName.trim();
    setLearnerName(cleanName);
    setOnboardingLearnerName(cleanName);
    goToStep(getNextStepId('NAME'));
  };

  const handleSkipName = () => {
    setLearnerName('');
    setOnboardingLearnerName('');
    goToStep(getNextStepId('NAME'));
  };

  // Step 4: Pick ONE starting subject -> Level Check
  const handleSelectInterest = (id: string) => {
    sound.playClick();
    setSelectedInterestsState([id]);
    setOnboardingInterests([id]);
    trackEvent('interests_selected', {
      interests: [id],
      topInterest: id
    });
    goToStep(getNextStepId('INTERESTS'));
  };

  // Step 5: Level Check Quiz
  const handleSelectLevelOption = (optionId: string) => {
    if (isAnswerChecked) return;
    sound.playClick();
    setSelectedOption(optionId);
  };

  const handleCheckLevelAnswer = () => {
    if (!selectedOption || isAnswerChecked) return;
    const currentQ = placementQuestions[currentQIndex];
    if (!currentQ) return;

    const isCorrect = evaluateAnswer(currentQ, selectedOption);
    setIsOptionCorrect(isCorrect);
    setIsAnswerChecked(true);

    if (isCorrect) {
      sound.playCorrect();
      setPlacementScore(prev => prev + 1);
    } else {
      sound.playIncorrect();
    }
  };

  const handleNextLevelQuestion = () => {
    sound.playClick();
    if (currentQIndex + 1 < placementQuestions.length) {
      setCurrentQIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswerChecked(false);
      setIsOptionCorrect(null);
    } else {
      finishLevelCheck(placementScore + (isOptionCorrect ? 1 : 0), false);
    }
  };

  const finishLevelCheck = (finalScore: number, skipped: boolean) => {
    recordPlacementResult(finalScore);
    trackEvent('level_check_completed', {
      score: finalScore,
      total: placementQuestions.length,
      skipped
    });
    lessonStartTimeRef.current = Date.now();
    trackEvent('first_lesson_started', {
      questId: firstQuest.id,
      gradeId: selectedGradeId,
      topInterest
    });
    goToStep(getNextStepId('LEVEL_CHECK'));
  };

  const handleSkipLevelCheck = () => {
    sound.playClick();
    finishLevelCheck(0, true);
  };

  // Step 6: First Lesson Modal Handlers
  const handleFirstLessonCompleted = (result: LearningSessionResult) => {
    const duration = Math.round((Date.now() - lessonStartTimeRef.current) / 1000);
    recordFirstLessonCompletion(firstQuest.id, result.xpEarned || 25, result.coinsEarned || 10);
    trackEvent('first_lesson_completed', {
      questId: firstQuest.id,
      earnedXp: result.xpEarned || 25,
      earnedCoins: result.coinsEarned || 10,
      durationSeconds: duration
    });
  };

  const handleFirstLessonClose = () => {
    goToStep(getNextStepId('FIRST_LESSON'));
  };

  // Step 7: Daily Goal -> Save Progress Prompt
  const handleSelectGoal = (minutes: number) => {
    sound.playClick();
    setSelectedGoal(minutes);
    setOnboardingGoal(minutes);
    trackEvent('daily_goal_set', { dailyGoalMinutes: minutes });
    const nextStep = getNextStepId('DAILY_GOAL');
    if (nextStep === 'SAVE_PROGRESS') {
      trackEvent('save_progress_shown');
    }
    if (nextStep === 'HOME') {
      finishOnboardingAsGuest();
    } else {
      goToStep(nextStep);
    }
  };

  // Step 8: Save Progress Prompt Choice
  const handleAcceptSaveProgress = () => {
    sound.playClick();
    const nextStep = getNextStepId('SAVE_PROGRESS');
    if (nextStep === 'HOME') {
      finishOnboardingAsGuest();
    } else {
      goToStep(nextStep);
    }
  };

  const handleSkipSaveProgress = () => {
    sound.playClick();
    trackEvent('save_progress_skipped');
    if (!DEMO_MODE_ENABLED) {
      goToStep('PARENT_STEP');
    } else {
      finishOnboardingAsGuest();
    }
  };

  // Step 9: Parent Guardian handoff
  const handleParentPhoneContinue = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!learnerName.trim()) {
      setParentStepError(language === 'sw' ? 'Tafadhali ingiza jina la mwanafunzi' : "Please enter the child's name or nickname");
      return;
    }

    const cleanPhone = parentPhone.replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      setParentStepError(language === 'sw' ? 'Tafadhali ingiza nambari sahihi ya simu (mfano 0712...)' : 'Please enter a valid Kenyan phone number (e.g. 0712...)');
      return;
    }

    sound.playClick();
    setParentStepError(null);
    setParentSubStep('PIN');
  };

  const isConfirmingPin = parentPin.length === PIN_LENGTH;
  const activePin = isConfirmingPin ? parentPinConfirm : parentPin;

  const handlePinDigit = (digit: string) => {
    if (parentSubStep !== 'PIN') return;
    sound.playClick();
    setParentStepError(null);

    if (!isConfirmingPin) {
      setParentPin(prev => (prev.length < PIN_LENGTH ? prev + digit : prev));
      return;
    }

    const nextConfirm = parentPinConfirm.length < PIN_LENGTH ? parentPinConfirm + digit : parentPinConfirm;
    setParentPinConfirm(nextConfirm);

    if (nextConfirm.length === PIN_LENGTH) {
      if (nextConfirm === parentPin) {
        setParentSubStep('CONSENT');
      } else {
        sound.playIncorrect();
        setParentPinConfirm('');
        setParentStepError(
          language === 'sw'
            ? 'PIN hazilingani. Jaribu tena.'
            : "The PINs didn't match. Please try again."
        );
      }
    }
  };

  const handlePinBackspace = () => {
    if (parentSubStep !== 'PIN') return;
    sound.playClick();
    setParentStepError(null);
    if (isConfirmingPin) {
      if (parentPinConfirm.length > 0) {
        setParentPinConfirm(prev => prev.slice(0, -1));
      } else {
        setParentPin(prev => prev.slice(0, -1));
      }
    } else {
      setParentPin(prev => prev.slice(0, -1));
    }
  };

  useEffect(() => {
    if (currentStep !== 'PARENT_STEP' || parentSubStep !== 'PIN') return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (/^[0-9]$/.test(ev.key)) handlePinDigit(ev.key);
      else if (ev.key === 'Backspace') handlePinBackspace();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleParentSave = async () => {
    const cleanPhone = parentPhone.replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 9 || parentPin.length < PIN_LENGTH || !learnerName.trim()) {
      setParentSubStep('PHONE');
      setParentStepError(language === 'sw' ? 'Tafadhali kamilisha hatua za awali' : 'Please finish the earlier steps first');
      return;
    }

    setIsSubmitting(true);
    setParentStepError(null);

    try {
      setParentContactInfo(cleanPhone, parentPin, learnerName.trim());

      const fakeEmail = `${cleanPhone.replace(/[^0-9]/g, '')}@parent.jifuno.ke`;
      const regRes = await cbeApi.register({
        name: learnerName.trim(),
        email: fakeEmail,
        role: 'STUDENT',
        gradeId: selectedGradeId,
        consentAgreedAt: new Date().toISOString(),
        consentVersion: LEGAL_VERSION,
        parentPhone: cleanPhone,
        parentPin
      }, { strict: true });

      trackEvent('save_progress_completed', {
        hasPhone: true,
        hasPin: true
      });

      completedRef.current = true;
      markOnboardingCompleted();

      const baseStudent: StudentProfile = {
        id: `student-${Date.now()}`,
        userId: regRes.user.id,
        fullName: learnerName.trim(),
        gradeId: selectedGradeId,
        schoolName: 'Simba Primary Academy',
        county: 'Nairobi',
        avatar: 'cheetah',
        level: 1,
        xp: 0,
        coins: 0,
        hearts: 5,
        maxHearts: 5,
        streakDays: 1,
        lastActiveDate: new Date().toISOString().split('T')[0],
        streakFrozen: false,
        unlockedWorldIds: ['world-math-kingdom'],
        completedMissionIds: [],
        badges: [],
        equippedTitle: 'CBC Explorer'
      };

      const mergedProfile = mergeGuestProgressIntoProfile(baseStudent);
      if (mergedProfile.completedMissionIds.includes(firstQuest.id)) {
        mergedProfile.badges = Array.from(new Set([...(mergedProfile.badges || []), 'badge-seedling-starter']));
      }

      // Celebrate onboarding completion respecting grade personality
      triggerGradeCelebration(gradeNum, reducedMotion);

      onCompleteOnboarding(regRes.user, mergedProfile);
    } catch (err: any) {
      console.warn('[ParentSave] Registration failed:', err);
      const msg = String(err?.message || '');
      const alreadyExists = msg.includes('already exists');
      setParentStepError(
        alreadyExists
          ? (language === 'sw'
              ? 'Nambari hii tayari ina akaunti. Tafadhali ingia badala yake.'
              : 'This phone number already has an account. Please log in instead.')
          : (language === 'sw'
              ? 'Hatukuweza kuhifadhi sasa. Angalia mtandao wako kisha ujaribu tena.'
              : "We couldn't save right now. Check your connection and try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishOnboardingAsGuest = () => {
    if (!DEMO_MODE_ENABLED) {
      goToStep('PARENT_STEP');
      return;
    }
    completedRef.current = true;
    markOnboardingCompleted();

    const guestUser: User = {
      id: `user-guest-${Date.now()}`,
      name: learnerName.trim() || 'Safari Explorer',
      email: 'guest@jifuno.ke',
      role: 'STUDENT',
      avatar: 'cheetah',
      createdAt: new Date().toISOString()
    };

    const baseStudent: StudentProfile = {
      id: `student-guest-${Date.now()}`,
      userId: guestUser.id,
      fullName: learnerName.trim() || 'Safari Explorer',
      gradeId: selectedGradeId,
      schoolName: 'Jifuno Learning Lab',
      county: 'Kenya',
      avatar: 'cheetah',
      level: 1,
      xp: 0,
      coins: 0,
      hearts: 5,
      maxHearts: 5,
      streakDays: 1,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFrozen: false,
      unlockedWorldIds: ['world-math-kingdom'],
      completedMissionIds: [],
      badges: [],
      equippedTitle: 'CBC Explorer',
      religiousStream
    };

    const merged = mergeGuestProgressIntoProfile(baseStudent);
    if (merged.completedMissionIds.includes(firstQuest.id)) {
      merged.badges = Array.from(new Set([...(merged.badges || []), 'badge-seedling-starter']));
    }

    triggerGradeCelebration(gradeNum, reducedMotion);
    onCompleteOnboarding(guestUser, merged);
  };

  // Back button navigation
  const handleBack = () => {
    sound.playClick();
    if (currentStep === 'PARENT_STEP' && parentSubStep !== 'PHONE') {
      setParentStepError(null);
      setParentPin('');
      setParentPinConfirm('');
      setParentSubStep(parentSubStep === 'CONSENT' ? 'PIN' : 'PHONE');
      return;
    }

    const prev = getPrevStepId(currentStep);
    if (prev) {
      goToStep(prev);
    }
  };

  // Calculate step progress percentage based on enabled steps
  const progressIndex = enabledSteps.findIndex(s => s.id === currentStep);
  const maxStepIndex = Math.max(1, enabledSteps.length - 2);
  const progressPercent = Math.min(100, Math.round((Math.max(0, progressIndex) / maxStepIndex) * 100));

  // If in FIRST_LESSON step, render DuolingoLessonModal full screen
  if (currentStep === 'FIRST_LESSON') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between">
        <React.Suspense
          fallback={
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 text-emerald-400">
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <div className="text-center">
                <h2 className="text-lg font-bold text-white">Loading your first quest...</h2>
                <p className="text-xs text-emerald-300">Rafiki is preparing your questions</p>
              </div>
            </div>
          }
        >
          <DuolingoLessonModal
            isOpen={true}
            missionId={firstQuest.id}
            studentId="guest-learner"
            studentName={learnerName || 'Learner'}
            initialHearts={5}
            onClose={handleFirstLessonClose}
            onMissionCompleted={handleFirstLessonCompleted}
            language={language}
          />
        </React.Suspense>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto select-none safe-area-pt safe-area-pb transition-colors duration-400">
      {/* Immersive Circular Color Wipe Ripple on Grade Selection */}
      <CircularColorWipe
        active={Boolean(wipeState?.active)}
        x={wipeState?.x ?? 0}
        y={wipeState?.y ?? 0}
        color={wipeState?.color ?? '#07835C'}
        onComplete={() => setWipeState(null)}
      />

      {/* 1. Grade-Tailored Header with Back and Progress */}
      <GradeOnboardingHeader
        currentStep={currentStep}
        grade={gradeNum}
        progressPercent={progressPercent}
        onBack={handleBack}
        onSkip={() => {
          if (currentStep === 'LEVEL_CHECK') handleSkipLevelCheck();
          else if (currentStep === 'SAVE_PROGRESS' || currentStep === 'PARENT_STEP') handleSkipSaveProgress();
        }}
        language={language}
      />

      {/* 2. Main Step Screen Container */}
      <main className="flex-1 flex flex-col justify-center py-2">
        <AnimatePresence mode="wait">
          {/* STEP 1: WELCOME */}
          {currentStep === 'WELCOME' && (
            <motion.div
              key="welcome-step"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={springTransition}
              className="text-center space-y-6 max-w-sm mx-auto"
            >
              {gradeNum === '3' ? (
                <motion.div
                  initial={{ opacity: 0, x: -100, y: -30, rotate: -15, scale: 0.7 }}
                  animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', damping: 14, stiffness: 120 }}
                  className="flex flex-col items-center justify-center -mb-2"
                >
                  <Kasuku
                    mood="waving"
                    size={180}
                    speechText={language === 'sw' ? 'Habari rafiki! Karibu Jifuno!' : "Welcome to Jifuno! Let's play!"}
                  />
                </motion.div>
              ) : gradeNum === '4' ? (
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] text-left">
                  <div className="relative">
                    <StorybookScene sceneId="savannah" height={150} parallax waveColor="#FFFFFF" />
                    <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                      <Mbweha mood="peeking" size={140} />
                    </div>
                  </div>
                  <div className="p-5 pt-2 space-y-4 text-center bg-white">
                    <div className="space-y-1.5">
                      <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A2E] font-display">
                        {language === 'sw' ? 'Jambo! Mimi ni Mbweha.' : "Jambo! I'm Mbweha."}
                      </h1>
                      <p className="text-xs sm:text-sm font-semibold text-[#4A4A6A] leading-relaxed">
                        {language === 'sw'
                          ? 'Ingia katika ulimwengu wa hadithi na masomo ya CBC ya Gredi ya 4!'
                          : "Step into an illustrated Kenyan storybook to explore Grade 4 CBC quests!"}
                      </p>
                    </div>

                    <div className="pt-2 space-y-2.5">
                      <button
                        type="button"
                        onClick={handleStart}
                        className="w-full min-h-[58px] py-4 px-6 font-black text-lg tracking-wide uppercase shadow-[0_10px_24px_rgba(79,53,194,0.22)] rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white active:scale-98 cursor-pointer flex items-center justify-center gap-2 transition-all"
                      >
                        <span>{language === 'sw' ? 'Anza Safari' : 'Start Journey'}</span>
                        <span className="text-xl">➔</span>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className="text-xs sm:text-sm font-bold text-[#4A4A6A] hover:text-[#4F35C2] py-2 px-4 rounded-[14px] cursor-pointer min-h-[44px] transition-colors"
                      >
                        {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : gradeNum === '5' ? (
                /* Grade 5 Arcade "PRESS START" Title Screen */
                <div className="rounded-[16px] bg-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white p-5 sm:p-6 space-y-4 text-center relative overflow-hidden">
                  {/* Arcade Header Tag */}
                  <div className="inline-block px-3 py-1 bg-[#FFD60A] text-[#0D0D0D] font-black text-xs uppercase tracking-wider rounded-[6px] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]">
                    INSERT COIN • 1 PLAYER
                  </div>

                  {/* Player Identity Avatar Preview */}
                  <div className="flex justify-center items-center py-2">
                    <KenyanAvatar avatarId="amina" size={88} grade="5" level={1} />
                  </div>

                  <div className="space-y-1.5">
                    <h1
                      className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider font-display"
                      style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                    >
                      {language === 'sw' ? 'JIFUNO ARCADE: GREDI YA 5' : 'JIFUNO ARCADE: GRADE 5'}
                    </h1>
                    <p className="text-xs sm:text-sm text-white/90 font-bold leading-relaxed">
                      {language === 'sw'
                        ? 'Cheza masomo kama mchezo wa video! Pata XP, fungua beji na shinda kila ngazi.'
                        : 'Level up your CBC skills! Earn XP, unlock loot, and top the leaderboard.'}
                    </p>
                  </div>

                  {/* Blinking Prompt */}
                  <motion.div
                    animate={reducedMotion ? {} : { opacity: [1, 0.2, 1] }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    className="text-xs font-mono font-black text-[#FFD60A] tracking-widest uppercase"
                  >
                    ★ PRESS START TO PLAY ★
                  </motion.div>

                  <div className="pt-2 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleStart}
                      className="w-full min-h-[58px] py-4 px-6 rounded-[14px] bg-[#FFD60A] hover:bg-[#E5C008] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_#0D0D0D] text-[#0D0D0D] font-black text-xl border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] transition-all cursor-pointer flex items-center justify-center gap-2"
                      style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                    >
                      <span>{language === 'sw' ? 'ANZA MCHEZO' : 'PRESS START'}</span>
                      <span className="text-2xl">➔</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="text-xs sm:text-sm font-bold text-white/80 hover:text-white py-2 px-4 rounded-[12px] cursor-pointer min-h-[44px] transition-colors"
                    >
                      {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
                    </button>
                  </div>
                </div>
              ) : gradeNum === '6' ? (
                /* Grade 6 Clean and Focused Modern Screen */
                <div className="p-6 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] space-y-5 text-center">
                  <div className="flex justify-center items-center py-1">
                    <StudentPencilIllustration size={230} minHeight={220} variant="welcome" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#4B3FC4] bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
                      CBC Senior Primary • Grade 6
                    </span>
                    <h1
                      className="text-2xl sm:text-3xl font-extrabold text-[#161622] tracking-tight font-display"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {language === 'sw' ? 'Karibu Chuo cha Gredi ya 6' : 'CBC Grade 6 Academy'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#4B4B63] font-medium leading-relaxed max-w-xs mx-auto">
                      {language === 'sw'
                        ? 'Masomo ya kiwango cha juu, uchanganuzi wa wakati halisi, na maandalizi ya tathmini ya CBC.'
                        : 'Advanced curriculum practice, real-time study analytics, and formative CBC assessments.'}
                    </p>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleStart}
                      className="w-full min-h-[52px] py-3.5 px-6 rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] active:bg-[#2E2388] text-white font-bold text-base shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{language === 'sw' ? 'Anza Usanidi' : 'Begin Setup'}</span>
                      <span className="text-lg">➔</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="text-xs sm:text-sm font-semibold text-[#4B4B63] hover:text-[#4B3FC4] py-2 px-4 rounded-[12px] cursor-pointer min-h-[44px] transition-colors"
                    >
                      {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative w-36 h-36 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/25 via-emerald-500/20 to-teal-500/25 border-2 border-emerald-400/50 flex items-center justify-center text-7xl shadow-2xl shadow-emerald-500/10">
                  <span className="animate-bounce">🦉</span>
                  <span className="absolute -bottom-2.5 bg-slate-900 border-2 border-emerald-400 text-emerald-300 text-xs font-black px-3 py-0.5 rounded-full shadow-md">
                    Rafiki
                  </span>
                </div>
              )}

              {gradeNum !== '4' && gradeNum !== '5' && gradeNum !== '6' && (
                <>
                  <div className="space-y-2">
                    <h1 className={`text-3xl font-black leading-tight ${gradeNum === '3' ? 'text-[var(--text)] font-display' : 'text-white'}`}>
                      {gradeNum === '3'
                        ? (language === 'sw' ? 'Jambo! Mimi ni Kasuku.' : "Hi! I'm Kasuku.")
                        : (language === 'sw' ? 'Jambo! Mimi ni Rafiki.' : "Hi! I'm Rafiki.")}
                    </h1>
                    <p className={`text-sm sm:text-base font-medium leading-relaxed ${gradeNum === '3' ? 'text-[var(--text-muted)]' : 'text-gray-300'}`}>
                      {language === 'sw'
                        ? 'Jifunze masomo ya CBC ya Kenya kwa michezo na changamoto za kila siku!'
                        : "Learn Kenya's CBC curriculum through fun games and daily quests!"}
                    </p>
                  </div>

                  <div className="pt-4 space-y-3">
                    <button
                      type="button"
                      onClick={handleStart}
                      className={`w-full min-h-[58px] py-4 px-6 font-black text-lg tracking-wide uppercase shadow-lg transition-all transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 ${
                        gradeNum === '3'
                          ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-[var(--accent)]/30'
                          : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 shadow-emerald-500/25'
                      }`}
                    >
                      <span>{language === 'sw' ? 'Anza Safari' : 'Start Learning'}</span>
                      <span className="text-xl">➔</span>
                    </button>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className={`text-xs sm:text-sm font-bold transition-colors py-2 px-4 rounded-xl cursor-pointer min-h-[44px] ${
                          gradeNum === '3'
                            ? 'text-[var(--text-muted)] hover:text-[var(--accent)]'
                            : 'text-gray-400 hover:text-emerald-400'
                        }`}
                      >
                        {language === 'sw'
                          ? 'Tayari una akaunti? Ingia hapa'
                          : 'Already have an account? Log in'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* STEP 2: GRADE PICKER */}
          {currentStep === 'GRADE' && (
            <motion.div
              key="grade-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              {gradeNum === '4' ? (
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
                  <StorybookScene sceneId="savannah" height={130} parallax waveColor="#FFFFFF" />
                  <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                    <Mbweha mood="curious" size={120} />
                  </div>
                  <div className="p-3 text-center bg-white">
                    <h2 className="text-xl sm:text-2xl font-black text-[#1A1A2E] font-display">
                      {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
                    </h2>
                    <p className="text-xs text-[#4A4A6A] font-semibold">
                      {language === 'sw'
                        ? 'Chagua gredi yako kuanzisha mazingira maalum ya hadithi'
                        : 'Choose your grade to explore a personalized story world'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <h2 className={`text-2xl font-black ${gradeNum === '3' ? 'text-[var(--text)] font-display' : gradeNum === '5' || gradeNum === '6' ? 'text-[#161622] font-display' : 'text-white'}`}>
                    {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
                  </h2>
                  <p className={`text-xs ${gradeNum === '3' ? 'text-[var(--text-muted)] font-semibold' : gradeNum === '5' || gradeNum === '6' ? 'text-[#4B4B63] font-semibold' : 'text-gray-400'}`}>
                    {language === 'sw'
                      ? 'Chagua gredi yako kuanzisha mazingira maalum ya masomo'
                      : 'Choose your grade to unlock a personalized learning environment'}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 pt-2">
                {GRADES.map(g => {
                  const isSelected = selectedGradeId === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={(e) => handleSelectGrade(g.id, e)}
                      className={`w-full min-h-[64px] p-4 rounded-2xl border-2 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                        gradeNum === '3'
                          ? isSelected
                            ? 'rounded-[26px] bg-[var(--surface)] border-[var(--accent)] text-[var(--text)] shadow-md ring-4 ring-[var(--accent)]/30'
                            : 'rounded-[26px] bg-[var(--card)] border-[var(--border)] text-[var(--text)] shadow-sm hover:border-[var(--accent)]'
                          : gradeNum === '4'
                          ? isSelected
                            ? 'rounded-[22px] bg-[#4F3CD0] border-[#FFC400] text-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] ring-4 ring-[#FFC400]/20'
                            : 'rounded-[22px] bg-white border-[#4F3CD0] text-[#1A1A2E] shadow-sm hover:border-[#6A4DFF]'
                          : gradeNum === '5'
                          ? isSelected
                            ? 'rounded-[16px] bg-[#FFD60A] border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[4px_4px_0_#0D0D0D] ring-4 ring-[#0D0D0D]/20'
                            : 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D] hover:bg-[#26225E]/20'
                          : gradeNum === '6'
                          ? isSelected
                            ? 'rounded-[16px] bg-[#CFC7FF] border-2 border-[#4A34E0] text-[#161622] shadow-xs'
                            : 'rounded-[16px] bg-white border border-[#D6D6E2] text-[#161622] shadow-xs hover:border-[#4A34E0]'
                          : isSelected
                          ? 'bg-slate-900 border-emerald-400 shadow-md shadow-emerald-950/50 ring-2 ring-emerald-400/30'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span className={`text-3xl p-2 rounded-xl border ${
                          gradeNum === '3'
                            ? 'bg-[var(--surface)] border-[var(--border)]'
                            : gradeNum === '4'
                            ? 'bg-[#3A27B0] text-white border-[#4F3CD0]'
                            : gradeNum === '5'
                            ? 'bg-white border-2 border-[#0D0D0D]'
                            : gradeNum === '6'
                            ? 'bg-[#E3DEFF] border-[#D6D6E2]'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}>
                          {g.icon}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`font-black text-base ${gradeNum === '4' && isSelected ? 'text-white' : gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#161622]' : 'text-white'}`}>{g.name}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              gradeNum === '3'
                                ? 'bg-[var(--accent)] text-[var(--on-cta)]'
                                : gradeNum === '4'
                                ? 'bg-[#FFC400] text-[#1A1A2E]'
                                : gradeNum === '5'
                                ? 'bg-[#0D0D0D] text-[#FFD60A] font-black'
                                : gradeNum === '6'
                                ? 'bg-[#CFC7FF] text-[#161622] font-bold'
                                : 'bg-slate-800 text-gray-300'
                            }`}>
                              {g.ageRange}
                            </span>
                          </div>
                          <p className={`text-xs mt-0.5 ${gradeNum === '4' && isSelected ? 'text-white/90 font-medium' : gradeNum === '3' ? 'text-[var(--text-muted)] font-semibold' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#3D3D5C] font-semibold' : 'text-gray-400'}`}>
                            {language === 'sw' ? g.descSw : g.descEn}
                          </p>
                          <span
                            className="inline-block mt-1 text-[10px] font-bold px-2 py-0.2 rounded-md"
                            style={{
                              backgroundColor: `${g.themeColor}22`,
                              color: g.themeColor
                            }}
                          >
                            {g.badge}
                          </span>
                        </div>
                      </div>
                      <span className={`text-lg font-bold ${gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' ? 'text-[#4F35C2]' : 'text-emerald-400'}`}>➔</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 3: NAME (Grade-Tailored Visuals) */}
          {currentStep === 'NAME' && (
            <motion.div
              key="name-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              {/* Grade-specific Guide Mascot / Header */}
              {gradeNum === '3' ? (
                <div className="text-center space-y-2">
                  <Kasuku
                    mood="happy"
                    size={110}
                    speechText={language === 'sw' ? 'Jambo! Unaitwa nani rafiki?' : "Hi! What is your name?"}
                  />
                  <h2 className="text-2xl font-black text-[var(--text)] font-display">
                    {language === 'sw' ? 'Rafiki akuitaje nani?' : "What's your name, explorer?"}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] font-semibold">
                    {language === 'sw' ? 'Jina la kwanza linatosha kabisa!' : 'A first name or nickname is fine!'}
                  </p>
                </div>
              ) : gradeNum === '4' ? (
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
                  <StorybookScene sceneId="mtkenya" height={135} parallax waveColor="#FFFFFF" />
                  <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                    <Mbweha mood="peeking" size={140} />
                  </div>
                  <div className="p-3 text-center bg-white space-y-1">
                    <h2 className="text-xl sm:text-2xl font-black text-[#1A1A2E] font-display">
                      {language === 'sw' ? 'Jina la Msafiri' : 'Explorer Identity'}
                    </h2>
                    <p className="text-xs text-[#4A4A6A] font-semibold">
                      {language === 'sw' ? 'Tukuandike jina gani kwenye daftari ya hadithi?' : 'What shall we call you in our storybook?'}
                    </p>
                  </div>
                </div>
              ) : gradeNum === '5' ? (
                <div className="text-center space-y-3">
                  <div className="p-4 bg-[#0D0D0D] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white">
                    <span className="text-xs font-mono font-black text-[#F5C437] tracking-widest uppercase block mb-1">
                      PLAYER SETUP: ENTER CALLSIGN
                    </span>
                    <h2
                      className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider font-display"
                      style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                    >
                      {language === 'sw' ? 'WEKA JINA LA MCHEZAJI' : 'ENTER PLAYER NAME'}
                    </h2>
                  </div>
                  <div className="flex justify-center gap-3 py-1">
                    <KenyanAvatar avatarId="amina" size={64} grade="5" level={1} />
                    <KenyanAvatar avatarId="kip" size={64} grade="5" level={1} />
                    <KenyanAvatar avatarId="wanjiku" size={64} grade="5" level={1} />
                  </div>
                </div>
              ) : gradeNum === '6' ? (
                <div className="text-center space-y-3">
                  <div className="flex justify-center items-center">
                    <StudentPencilIllustration size={220} minHeight={200} variant="welcome" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-[#4B3FC4] uppercase tracking-wider bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
                      Scholar Registration
                    </span>
                    <h2
                      className="text-2xl font-extrabold text-[#161622] font-display"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {language === 'sw' ? 'Weka Jina Lako la Msomi' : 'Enter Your Scholar Name'}
                    </h2>
                    <p className="text-xs text-[#4B4B63] font-medium">
                      {language === 'sw'
                        ? 'Jina hili litatumika kwenye dashibodi na ripoti zako za tathmini ya CBC'
                        : 'Used for your diagnostic profile, weekly analytics, and CBC progress tracking'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-left space-y-1 pb-1">
                  <span className="text-[11px] font-bold text-[#5B4FD1] uppercase tracking-wider">
                    CBC Study Profile
                  </span>
                  <h2 className="text-2xl font-black text-white">
                    {language === 'sw' ? 'Boresha wasifu wako wa masomo' : 'Personalise your study profile'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {language === 'sw'
                      ? 'Jina hili litatumika kwenye vyeti na ripoti za utendaji wa CBC'
                      : 'Used for CBE learning progress reports and certificates'}
                  </p>
                </div>
              )}

              <form onSubmit={handleConfirmName} className="space-y-3">
                <label htmlFor="learner-name" className="sr-only">
                  {language === 'sw' ? 'Jina la kwanza la mwanafunzi' : "Child's first name or nickname"}
                </label>
                <div className="relative">
                  <input
                    id="learner-name"
                    type="text"
                    value={learnerName}
                    onChange={e => setLearnerName(e.target.value)}
                    placeholder={gradeNum === '6' ? ' ' : language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
                    maxLength={30}
                    autoComplete="off"
                    className={`w-full min-h-[56px] px-4 rounded-2xl border-2 text-lg font-bold text-center focus:outline-none transition-colors peer ${
                      gradeNum === '3'
                        ? 'bg-[var(--card)] border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)]/60 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/20 rounded-full shadow-sm'
                        : gradeNum === '4'
                        ? 'bg-white border-[#DCC9AC] text-[#1A1A2E] placeholder-[#4A4A6A]/50 focus:border-[#4F35C2] focus:ring-4 focus:ring-[#4F35C2]/20 rounded-[18px] shadow-sm'
                        : gradeNum === '5'
                        ? 'bg-white border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A] font-black uppercase text-xl placeholder-[#444444]/60 focus:border-[#5A48D8]'
                        : gradeNum === '6'
                        ? 'bg-white border border-[#D6D6E2] text-[#161622] focus:border-[#4B3FC4] focus:ring-2 focus:ring-[#4B3FC4]/20 rounded-[14px] shadow-xs pt-4 pb-1'
                        : 'bg-slate-900 border-slate-800 focus:border-emerald-400 text-white'
                    }`}
                  />
                  {gradeNum === '6' && (
                    <label
                      htmlFor="learner-name"
                      className="absolute left-4 top-2 text-[10px] uppercase tracking-wider font-bold text-[#4B4B63] transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#4B4B63]/60 peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:text-[#4B3FC4] pointer-events-none"
                    >
                      {language === 'sw' ? 'Jina la msomi (Mfano: Amina)' : 'Scholar Name (e.g. Amina)'}
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!learnerName.trim()}
                  className={`w-full min-h-[56px] py-3.5 px-6 text-base uppercase tracking-wider font-black active:scale-98 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    gradeNum === '3'
                      ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-lg shadow-[var(--accent)]/20'
                      : gradeNum === '4'
                      ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                      : gradeNum === '5'
                      ? 'rounded-[14px] bg-[#E9442F] hover:bg-[#D43824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                      : gradeNum === '6'
                      ? 'rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-sm font-bold'
                      : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  }`}
                >
                  <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                  <span>➔</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkipName}
                  className={`w-full py-2 min-h-[44px] text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    gradeNum === '3'
                      ? 'text-[var(--text-muted)] hover:text-[var(--accent)]'
                      : gradeNum === '4'
                      ? 'text-[#4A4A6A] hover:text-[#4F35C2]'
                      : gradeNum === '6'
                      ? 'text-[#4B4B63] hover:text-[#161622]'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {language === 'sw' ? 'Ruka kwa sasa' : 'Skip for now'}
                </button>
              </form>
            </motion.div>
          )}

          {/* STEP 4: INTEREST PICKER (Grade-Tailored Visuals) */}
          {currentStep === 'INTERESTS' && (
            <motion.div
              key="interests-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-3.5"
            >
              {gradeNum === '3' ? (
                <div className="text-center space-y-1">
                  <Kasuku
                    mood="thinking"
                    size={95}
                    speechText={language === 'sw' ? 'Tuanze na somo gani?' : 'Which subject shall we start?'}
                  />
                  <h2 className="text-2xl font-black text-[var(--text)] font-display">
                    {language === 'sw' ? 'Ungependa kuanza na nini?' : 'Pick Your First Adventure'}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] font-semibold">
                    {language === 'sw' ? 'Gusa somo unalopenda zaidi!' : 'Tap the subject you like the most!'}
                  </p>
                </div>
              ) : gradeNum === '4' ? (
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
                  <StorybookScene sceneId="lake" height={135} parallax waveColor="#FFFFFF" />
                  <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                    <Mbweha mood="peeking" size={140} />
                  </div>
                  <div className="p-3 text-center bg-white space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A1A2E] font-display">
                      {language === 'sw' ? 'Chagua Njia ya Safari' : 'Choose Your Trail'}
                    </h2>
                    <p className="text-xs text-[#4A4A6A] font-semibold">
                      {language === 'sw' ? 'Sura ya 2: Chagua somo lako la kuanzia' : 'Chapter 2: Pick your starting quest trail'}
                    </p>
                  </div>
                </div>
              ) : gradeNum === '5' ? (
                <div className="text-center space-y-3">
                  <div className="p-3.5 bg-[#0D0D0D] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white">
                    <span className="text-xs font-mono font-black text-[#F5C437] tracking-wider uppercase block mb-1">
                      ⚡ CHOOSE YOUR PLAYER & PICK YOUR POWER-UPS
                    </span>
                    <h2
                      className="text-xl sm:text-2xl font-black text-white uppercase tracking-wide font-display"
                      style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                    >
                      {language === 'sw' ? 'CHAGUA SHUJAA NA NGUVU YA KUANZA' : 'SELECT PLAYER & STARTING SKILL'}
                    </h2>
                  </div>

                  {/* 8 Diverse Kenyan Kid Avatars (Pop & Bounce) */}
                  <div className="p-3 bg-white rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D]">
                    <span className="text-[11px] font-black uppercase text-[#1A1A1A] block mb-2 tracking-wider">
                      CHOOSE YOUR PLAYER AVATAR
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {['amina', 'kip', 'wanjiku', 'omondi', 'nekesa', 'juma', 'achieng', 'mwangi'].map(avId => {
                        return (
                          <motion.button
                            key={avId}
                            type="button"
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              sound.playClick();
                              try {
                                localStorage.setItem('jifuno_avatar', avId);
                              } catch {}
                            }}
                            className="flex flex-col items-center gap-1 cursor-pointer p-1 rounded-xl hover:bg-[#F5C437]/20 transition-colors"
                          >
                            <KenyanAvatar avatarId={avId} size={54} grade="5" level={1} />
                            <span className="text-[10px] font-black uppercase text-[#1A1A1A] truncate max-w-[54px]">
                              {avId}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : gradeNum === '6' ? (
                <div className="text-center space-y-1 pb-1">
                  <span className="text-[11px] font-bold text-[#4B3FC4] uppercase tracking-wider bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
                    CBC Subject Focus
                  </span>
                  <h2
                    className="text-2xl font-extrabold text-[#161622] font-display"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    {language === 'sw' ? 'Chagua Somo la Kuanzia' : 'Select Starting Subject'}
                  </h2>
                  <p className="text-xs text-[#4B4B63] font-medium">
                    {language === 'sw'
                      ? 'Utathmini wako wa awali wa CBC utalenga somo hili kwanza'
                      : 'Choose your primary learning focus for diagnostic calibration'}
                  </p>
                </div>
              ) : (
                <div className="text-left space-y-1 pb-1">
                  <span className="text-[11px] font-bold text-[#5B4FD1] uppercase tracking-wider">
                    CBC Curriculum Strands
                  </span>
                  <h2 className="text-2xl font-black text-white">
                    {language === 'sw' ? 'Chagua Somo la Awali' : 'Select your CBC focus area'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {language === 'sw'
                      ? 'Utathmini wa awali utapangwa kulingana na somo hili'
                      : 'Your diagnostic calibration will start with this CBC strand'}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 pt-1">
                {INTEREST_SUBJECTS.map(subj => {
                  const isSelected = selectedInterests[0] === subj.id;
                  return (
                    <motion.button
                      key={subj.id}
                      type="button"
                      whileHover={gradeNum === '3' ? { scale: 1.02, rotate: 0.5 } : gradeNum === '6' ? { y: -2 } : { scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelectInterest(subj.id)}
                      className={`w-full min-h-[58px] p-3.5 text-left transition-all cursor-pointer flex items-center justify-between ${
                        gradeNum === '3'
                          ? `rounded-[26px] border-2 ${
                              isSelected
                                ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text)] ring-4 ring-[var(--accent)]/30 shadow-md'
                                : 'bg-[var(--card)] border-[var(--border)] text-[var(--text)] shadow-sm hover:border-[var(--accent)]'
                            }`
                          : gradeNum === '4'
                          ? `rounded-[20px] border-2 ${
                              isSelected
                                ? 'bg-[#4F3CD0] border-[#FFC400] text-white ring-4 ring-[#FFC400]/20 shadow-[0_10px_24px_rgba(79,53,194,0.15)]'
                                : 'bg-white border-[#4F3CD0] text-[#1A1A2E] shadow-sm hover:border-[#6A4DFF]'
                            }`
                          : gradeNum === '5'
                          ? `rounded-[14px] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] ${
                              isSelected ? 'bg-[#FFD60A] text-[#0D0D0D] ring-4 ring-[#0D0D0D]/20' : 'bg-white text-[#1A1A1A] hover:bg-[#26225E]/20'
                            }`
                          : gradeNum === '6'
                          ? `rounded-[16px] border transition-all ${
                              isSelected
                                ? 'bg-[#CFC7FF] border-2 border-[#4A34E0] text-[#161622] shadow-sm -translate-y-0.5'
                                : 'bg-white border-[#D6D6E2] text-[#161622] hover:border-[#4A34E0] hover:-translate-y-0.5 shadow-xs'
                            }`
                          : `rounded-2xl border-2 ${
                              isSelected ? `${subj.bgClass} ${subj.borderClass} ring-1 ring-emerald-400/40` : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                            }`
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <SubjectIcon subject={subj.id} grade={gradeNum} size={28} />
                        <div>
                          <div className={`font-black text-sm uppercase ${gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#161622]' : 'text-white'}`}>
                            {language === 'sw' ? subj.nameSw : subj.nameEn}
                          </div>
                          <div className={`text-[11px] font-semibold ${gradeNum === '3' ? 'text-[var(--text-muted)]' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#4B4B63]' : 'text-gray-400'}`}>
                            {language === 'sw' ? subj.taglineSw : subj.taglineEn}
                          </div>
                        </div>
                      </div>

                      {gradeNum === '6' ? (
                        isSelected ? (
                          <span className="w-6 h-6 rounded-full bg-[#178F45] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                            ✓
                          </span>
                        ) : (
                          <span className="text-[#4B4B63] text-sm font-bold">➔</span>
                        )
                      ) : gradeNum === '5' ? (
                        <span className="text-[10px] font-black font-mono text-[#1A1A1A] bg-white px-2 py-1 border-2 border-[#0D0D0D] rounded-[6px] shadow-[1px_1px_0_#0D0D0D]">
                          +50 XP
                        </span>
                      ) : (
                        <span className={`text-lg font-bold ${gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' ? 'text-[#4F35C2]' : 'text-emerald-400'}`}>➔</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 5: LEVEL CHECK (Diagnostic) */}
          {currentStep === 'LEVEL_CHECK' && (
            <motion.div
              key="level-check-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {gradeNum === '3' ? (
                    <span className="text-xl">🦜</span>
                  ) : gradeNum === '4' ? (
                    <span className="text-xl">🦊</span>
                  ) : gradeNum === '5' ? (
                    <span className="text-xs font-mono font-black text-[#E9442F] bg-black px-2 py-0.5 border border-black">
                      TRIAL
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-bold text-[#5B4FD1]">
                      CALIBRATION
                    </span>
                  )}
                  <span className={`text-xs font-bold ${gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' ? 'text-[#4F35C2]' : 'text-emerald-400'}`}>
                    {language === 'sw'
                      ? `Swali la ${currentQIndex + 1} kati ya ${placementQuestions.length}`
                      : `Question ${currentQIndex + 1} of ${placementQuestions.length}`}
                  </span>
                </div>
                <span className={`text-xs font-black px-2.5 py-1 rounded-full border ${
                  gradeNum === '3'
                    ? 'text-[var(--on-cta)] bg-[var(--accent)] border-[var(--secondary)]'
                    : gradeNum === '4'
                    ? 'text-white bg-[#4F3CD0] border-[#FFC400]/40'
                    : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                }`}>
                  {language === 'sw' ? 'Uhakiki wa Haraka' : 'Quick Level Check'}
                </span>
              </div>

              {gradeNum === '4' && (
                <div className="rounded-[22px] overflow-hidden border border-[#4F3CD0] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
                  <StorybookScene sceneId="market" height={120} parallax waveColor="#FFFFFF" />
                  <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                    <Mbweha mood="peeking" size={140} />
                  </div>
                  <div className="p-2.5 text-center bg-white">
                    <span className="text-[11px] font-bold text-[#6A4DFF] uppercase tracking-wider">
                      {language === 'sw' ? 'Sura ya 3: Uhakiki wa Maarifa' : 'Chapter 3: Quick Skill Check'}
                    </span>
                  </div>
                </div>
              )}

              {placementQuestions[currentQIndex] ? (
                <div className="space-y-4">
                  {/* Question Box */}
                  <div className={`p-4 text-left border ${
                    gradeNum === '3'
                      ? 'rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] shadow-sm'
                      : gradeNum === '4'
                      ? 'rounded-[22px] bg-white border-2 border-[#4F3CD0] shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
                      : gradeNum === '5'
                      ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D]'
                      : gradeNum === '6'
                      ? 'rounded-[18px] bg-white border border-[#D6D6E2] shadow-xs'
                      : 'rounded-2xl bg-white border border-line shadow-xs'
                  }`}>
                    <p className={`text-base sm:text-lg font-bold leading-snug ${
                      gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '5' ? 'text-[#0D0D0D]' : 'text-[#1E1B4B]'
                    }`}>
                      {language === 'sw' && placementQuestions[currentQIndex].swahiliPrompt
                        ? placementQuestions[currentQIndex].swahiliPrompt
                        : placementQuestions[currentQIndex].prompt}
                    </p>
                  </div>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {getShuffledOptions(
                      placementQuestions[currentQIndex].options || [],
                      `onboarding_diagnostic_${placementQuestions[currentQIndex].id}`
                    ).map(opt => {
                      const isSelected = selectedOption === opt.id;
                      let btnStyle = gradeNum === '3'
                        ? 'bg-[var(--card)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] shadow-sm'
                        : gradeNum === '4'
                        ? 'bg-white border-[#4F3CD0] text-[#1A1A2E] hover:border-[#6A4DFF] shadow-sm'
                        : gradeNum === '5'
                        ? 'bg-white border-[#0D0D0D] text-[#1A1A1A] hover:bg-[#26225E]/20 shadow-[3px_3px_0_#0D0D0D]'
                        : gradeNum === '6'
                        ? 'bg-white border border-[#D6D6E2] text-[#161622] hover:border-[#4A34E0] shadow-xs'
                        : 'bg-slate-900/90 border-slate-800 text-gray-200 hover:border-slate-700';

                      if (isAnswerChecked) {
                        const isThisCorrect = opt.id === placementQuestions[currentQIndex].correctOptionId;
                        if (isThisCorrect) {
                          btnStyle = gradeNum === '3'
                            ? 'bg-[var(--success)]/20 border-[var(--success)] text-[var(--text)] font-black'
                            : gradeNum === '4'
                            ? 'bg-[#00A84F]/15 border-[#00A84F] text-[#1A1A2E] font-black'
                            : gradeNum === '5'
                            ? 'bg-[#00B24C] border-[#0D0D0D] text-white font-black shadow-[3px_3px_0_#0D0D0D]'
                            : gradeNum === '6'
                            ? 'bg-[#0E9F4F]/10 border-2 border-[#0E9F4F] text-[#161622] font-bold shadow-xs'
                            : 'bg-emerald-950/80 border-emerald-400 text-emerald-300 font-black';
                        } else if (isSelected && !isThisCorrect) {
                          btnStyle = gradeNum === '3'
                            ? 'bg-[var(--error)]/20 border-[var(--error)] text-[var(--text)]'
                            : gradeNum === '4'
                            ? 'bg-[#E0143C]/15 border-[#E0143C] text-[#1A1A2E]'
                            : gradeNum === '5'
                            ? 'bg-[#FF3B1F] border-[#0D0D0D] text-white font-black shadow-[3px_3px_0_#0D0D0D]'
                            : gradeNum === '6'
                            ? 'bg-[#D61F3A]/10 border-2 border-[#D61F3A] text-[#161622] font-medium shadow-xs'
                            : 'bg-rose-950/80 border-rose-500 text-rose-300';
                        }
                      } else if (isSelected) {
                        btnStyle = gradeNum === '3'
                          ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text)] ring-4 ring-[var(--accent)]/30 font-bold shadow-md'
                          : gradeNum === '4'
                          ? 'bg-[#4F3CD0] border-[#FFC400] text-white ring-4 ring-[#FFC400]/20 font-bold shadow-md'
                          : gradeNum === '5'
                          ? 'bg-[#FFD60A] border-[#0D0D0D] text-[#0D0D0D] ring-4 ring-[#0D0D0D]/20 font-black shadow-[3px_3px_0_#0D0D0D]'
                          : gradeNum === '6'
                          ? 'bg-[#E3DEFF] border-2 border-[#4A34E0] text-[#161622] font-bold shadow-xs'
                          : 'bg-emerald-950/60 border-emerald-400 text-emerald-300 font-bold';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectLevelOption(opt.id)}
                          className={`w-full min-h-[56px] p-3.5 border-2 text-left text-sm sm:text-base font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                            gradeNum === '3'
                              ? 'rounded-full'
                              : gradeNum === '4'
                              ? 'rounded-[18px]'
                              : gradeNum === '5'
                              ? 'rounded-[14px] border-[3px] border-[#0D0D0D]'
                              : gradeNum === '6'
                              ? 'rounded-[14px]'
                              : 'rounded-2xl'
                          } ${btnStyle}`}
                        >
                          <span>{opt.text}</span>
                          {isAnswerChecked && opt.id === placementQuestions[currentQIndex].correctOptionId && (
                            <span className={gradeNum === '3' ? 'text-[var(--accent)] font-black' : gradeNum === '4' ? 'text-[#1E9E52] font-black' : gradeNum === '5' ? 'text-white font-black text-lg' : gradeNum === '6' ? 'text-[#178F45] font-black' : 'text-emerald-400 font-black'}>✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action Bar */}
                  <div className="pt-2">
                    {!isAnswerChecked ? (
                      <button
                        type="button"
                        onClick={handleCheckLevelAnswer}
                        disabled={!selectedOption}
                        className={`w-full min-h-[56px] py-3.5 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          gradeNum === '3'
                            ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-lg shadow-[var(--accent)]/20'
                            : gradeNum === '4'
                            ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                            : gradeNum === '5'
                            ? 'rounded-[14px] bg-[#E9442F] hover:bg-[#D43824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]'
                            : gradeNum === '6'
                            ? 'rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-sm font-bold'
                            : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                        }`}
                      >
                        {language === 'sw' ? 'Kagua Jibu' : 'Check Answer'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextLevelQuestion}
                        className={`w-full min-h-[56px] py-3.5 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer flex items-center justify-center gap-2 ${
                          gradeNum === '3'
                            ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-lg shadow-[var(--accent)]/20'
                            : gradeNum === '4'
                            ? 'rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                            : gradeNum === '5'
                            ? 'rounded-[14px] bg-[#E9442F] hover:bg-[#D43824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]'
                            : gradeNum === '6'
                            ? 'rounded-xl bg-[#5B4FD1] text-white'
                            : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                        }`}
                      >
                        <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                        <span>➔</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-400 text-sm">Loading diagnostic questions...</p>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 7: DAILY GOAL & STREAK START (Grade-Tailored Visuals) */}
          {currentStep === 'DAILY_GOAL' && (
            <motion.div
              key="daily-goal-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              {/* Streak Start Banner */}
              <div className={`p-3.5 text-center space-y-1 ${
                gradeNum === '3'
                  ? 'rounded-3xl bg-[var(--surface)] border-2 border-[var(--border)] text-[var(--text)] shadow-sm'
                  : gradeNum === '4'
                  ? 'rounded-[22px] bg-[#4F3CD0] border-2 border-[#FFC400] text-white shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
                  : gradeNum === '5'
                  ? 'rounded-[16px] bg-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white'
                  : 'rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-teal-500/20 border border-emerald-500/30'
              }`}>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-2xl animate-bounce">🔥</span>
                  <span className={`text-base font-black ${gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '4' ? 'text-white' : gradeNum === '5' ? 'text-[#FFD60A]' : 'text-amber-300'}`}>
                    {language === 'sw' ? 'Mfululizo wa Siku 1 Umeanza!' : '1-Day Streak Started!'}
                  </span>
                </div>
                <p className={`text-xs ${gradeNum === '3' ? 'text-[var(--text-muted)] font-semibold' : gradeNum === '4' ? 'text-white/90 font-medium' : gradeNum === '5' ? 'text-white/90 font-bold' : 'text-gray-300'}`}>
                  {language === 'sw'
                    ? 'Umepata +25 XP! Chagua lengo la kila siku ili kuendeleza ushindi.'
                    : 'You earned +25 XP! Pick your daily goal to keep the flame alive.'}
                </p>
              </div>

              {gradeNum === '4' && (
                <div className="rounded-[22px] overflow-hidden border border-[#4F3CD0] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
                  <StorybookScene sceneId="classroom" height={120} parallax waveColor="#FFFFFF" />
                  <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                    <Mbweha mood="peeking" size={140} />
                  </div>
                  <div className="p-2.5 text-center bg-white">
                    <h2 className="text-lg font-bold text-[#1A1A2E] font-display">
                      {language === 'sw' ? 'Sura ya 4: Lengo la Kila Siku' : 'Chapter 4: Daily Learning Target'}
                    </h2>
                  </div>
                </div>
              )}

              {/* Grade 6 uses interactive slider + live weekly schedule bar chart */}
              {gradeNum === '6' ? (
                <Grade6WeeklyChart
                  selectedMinutes={selectedGoal}
                  onSelectMinutes={mins => setSelectedGoal(mins)}
                  language={language}
                />
              ) : (
                <>
                  <div className="text-center space-y-1 pt-1">
                    <h2 className={`text-xl sm:text-2xl font-black font-display ${gradeNum === '4' ? 'text-white' : gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '5' ? 'text-[#1A1A1A]' : 'text-white'}`}>
                      {language === 'sw' ? 'Chagua lengo lako la kila siku' : 'Pick your daily learning target'}
                    </h2>
                    <p className={`text-xs ${gradeNum === '4' ? 'text-white/80 font-medium' : gradeNum === '3' ? 'text-[var(--text-muted)] font-semibold' : gradeNum === '5' ? 'text-[#3D3D5C] font-semibold' : 'text-gray-400'}`}>
                      {language === 'sw'
                        ? 'Unaweza kubadilisha lengo hili wakati wowote'
                        : 'You can adjust this anytime in your profile'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    {DAILY_GOAL_OPTIONS.map(g => {
                      const isSelected = selectedGoal === g.minutes;
                      return (
                        <button
                          key={g.minutes}
                          type="button"
                          onClick={() => handleSelectGoal(g.minutes)}
                          className={`w-full min-h-[60px] p-4 rounded-2xl border-2 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                            gradeNum === '3'
                              ? isSelected
                                ? 'rounded-[26px] bg-[var(--surface)] border-[var(--accent)] text-[var(--text)] ring-4 ring-[var(--accent)]/30 shadow-md'
                                : 'rounded-[26px] bg-[var(--card)] border-[var(--border)] text-[var(--text)] shadow-sm hover:border-[var(--accent)]'
                              : gradeNum === '4'
                              ? isSelected
                                ? 'rounded-[20px] bg-[#4F3CD0] border-[#FFC400] text-white ring-4 ring-[#FFC400]/20 shadow-[0_10px_24px_rgba(79,53,194,0.15)]'
                                : 'rounded-[20px] bg-white border-[#4F3CD0] text-[#1A1A2E] shadow-sm hover:border-[#6A4DFF]'
                              : gradeNum === '5'
                              ? isSelected
                                ? 'rounded-[14px] bg-[#FFD60A] border-[3px] border-[#0D0D0D] text-[#0D0D0D] ring-4 ring-[#0D0D0D]/20 shadow-[4px_4px_0_#0D0D0D]'
                                : 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D] hover:bg-[#26225E]/20'
                              : isSelected
                              ? 'bg-emerald-950/70 border-emerald-400 shadow-md shadow-emerald-950/40 ring-1 ring-emerald-400/40'
                              : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="text-2xl">{g.icon}</span>
                            <div>
                              <div className={`font-black text-sm sm:text-base ${gradeNum === '4' && isSelected ? 'text-white' : gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '4' ? 'text-[#1A1A2E]' : 'text-white'}`}>
                                {language === 'sw' ? g.labelSw : g.labelEn}
                              </div>
                              <div className={`text-xs font-semibold ${gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' && isSelected ? 'text-[#FFC400]' : gradeNum === '4' ? 'text-[#6A4DFF]' : 'text-emerald-400'}`}>
                                {language === 'sw' ? g.tierSw : g.tierEn} • {g.xpExpected} XP / day
                              </div>
                            </div>
                          </div>
                          <span className={`text-base font-black ${gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' && isSelected ? 'text-[#FFC400]' : gradeNum === '4' ? 'text-[#6A4DFF]' : 'text-emerald-400'}`}>➔</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {gradeNum === '6' && (
                <button
                  type="button"
                  onClick={() => handleSelectGoal(selectedGoal)}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-[14px] bg-[#4A34E0] hover:bg-[#2F1FB0] text-white font-bold text-base uppercase tracking-wider cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>{language === 'sw' ? 'Thibitisha Mpango' : 'Confirm Study Target'}</span>
                  <span>➔</span>
                </button>
              )}
            </motion.div>
          )}

          {/* STEP 8: SAVE PROGRESS PROMPT */}
          {currentStep === 'SAVE_PROGRESS' && (
            <motion.div
              key="save-progress-step"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={springTransition}
              className="text-center space-y-5 max-w-sm mx-auto"
            >
              {gradeNum === '3' ? (
                <Kasuku
                  mood="cheering"
                  size={140}
                  speechText={language === 'sw' ? 'Hifadhi nyota zako zote!' : 'Save your stars so they stay safe!'}
                />
              ) : gradeNum === '4' ? (
                <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative text-left">
                  <div className="relative">
                    <StorybookScene sceneId="market" height={135} parallax waveColor="#FFFFFF" />
                    <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
                      <Mbweha mood="peeking" size={140} />
                    </div>
                  </div>
                  <div className="p-3 bg-white text-center">
                    <p className="text-xs font-bold text-[#4F35C2]">
                      {language === 'sw' ? 'Sura ya 5: Weka Sahihi ya Mzazi' : 'Chapter 5: Parent Sign-off'}
                    </p>
                  </div>
                </div>
              ) : gradeNum === '5' ? (
                <div className="p-4 bg-[#F5C437] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A] inline-block">
                  <span className="text-xs font-mono font-black uppercase tracking-wider block">
                    💾 CHECKPOINT REACHED • SAVE HIGH SCORE
                  </span>
                </div>
              ) : gradeNum === '6' ? (
                <div className="p-4 rounded-[16px] bg-white border border-[#D6D6E2] shadow-xs text-center space-y-2">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#CFC7FF] border border-[#D6D6E2] flex items-center justify-center text-3xl shadow-xs">
                    🎓
                  </div>
                  <span className="text-[11px] font-bold text-[#4A34E0] uppercase tracking-wider block">
                    CBC Scholar Account Sync
                  </span>
                </div>
              ) : (
                <div className="w-20 h-20 mx-auto rounded-2xl bg-[#5B4FD1]/20 border border-[#5B4FD1]/40 flex items-center justify-center text-4xl">
                  🛡️
                </div>
              )}

              <div className="space-y-2">
                <h2 className={`text-2xl sm:text-3xl font-black font-display ${gradeNum === '3' ? 'text-[var(--text)]' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#161622]' : 'text-white'}`}>
                  {language === 'sw' ? 'Hifadhi Maendeleo Yako!' : 'Save Your Progress!'}
                </h2>
                <p className={`text-xs sm:text-sm font-medium leading-relaxed ${gradeNum === '3' ? 'text-[var(--text-muted)]' : gradeNum === '4' || gradeNum === '5' || gradeNum === '6' ? 'text-[#4B4B63]' : 'text-gray-300'}`}>
                  {language === 'sw'
                    ? 'Umepata XP na kuanza mfululizo. Mwombe mzazi au mlezi akusaidie kuhifadhi ushindi wako ili usipotee.'
                    : "You've earned XP and started your streak! Ask a parent or guardian to help save your progress so it's never lost."}
                </p>
              </div>

              {/* Progress Summary Pill */}
              <div className={`flex items-center justify-center gap-4 p-3 border text-xs font-bold ${
                gradeNum === '3'
                  ? 'rounded-full bg-[var(--surface)] border-2 border-[var(--border)] text-[var(--text)] shadow-sm'
                  : gradeNum === '4'
                  ? 'rounded-[18px] bg-white border-2 border-[#4F3CD0] text-[#1A1A2E] shadow-sm'
                  : gradeNum === '5'
                  ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D]'
                  : gradeNum === '6'
                  ? 'rounded-[14px] bg-white border border-[#D6D6E2] text-[#161622] shadow-xs'
                  : 'rounded-2xl border-slate-800 bg-slate-900'
              }`}>
                <span className={gradeNum === '3' ? 'text-[var(--accent)]' : gradeNum === '4' ? 'text-[#6A4DFF]' : gradeNum === '5' ? 'text-[#6B4DFF]' : gradeNum === '6' ? 'text-[#4A34E0]' : 'text-emerald-400'}>⚡ 25 XP</span>
                <span className={gradeNum === '3' ? 'text-[var(--secondary)]' : gradeNum === '4' ? 'text-[#FF9A1F]' : gradeNum === '5' ? 'text-[#FFD60A]' : gradeNum === '6' ? 'text-[#FF7A2F]' : 'text-amber-400'}>🪙 10 Shilingi</span>
                <span className={gradeNum === '3' ? 'text-[var(--tile-1)]' : gradeNum === '4' ? 'text-[#FF5C7A]' : gradeNum === '5' ? 'text-[#FF3B1F]' : gradeNum === '6' ? 'text-[#0E9F4F]' : 'text-rose-400'}>🔥 1-Day Streak</span>
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={handleAcceptSaveProgress}
                  className={`w-full min-h-[56px] py-4 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer flex items-center justify-center gap-2 ${
                    gradeNum === '3'
                      ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-lg shadow-[var(--accent)]/20'
                      : gradeNum === '4'
                      ? 'rounded-[18px] bg-[#FFC400] hover:bg-[#FFA500] text-[#1A1A2E] shadow-[0_5px_0_#C29300]'
                      : gradeNum === '5'
                      ? 'rounded-[14px] bg-[#FFD60A] hover:bg-[#E5C008] text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px]'
                      : gradeNum === '6'
                      ? 'rounded-[14px] bg-[#4A34E0] hover:bg-[#2F1FB0] text-white shadow-sm font-bold'
                      : 'rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  }`}
                >
                  <span>{language === 'sw' ? 'Hifadhi na Mzazi' : 'Save with Parent'}</span>
                  <span>➔</span>
                </button>

                {DEMO_MODE_ENABLED && (
                  <button
                    type="button"
                    onClick={handleSkipSaveProgress}
                    className={`w-full py-3 min-h-[44px] text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      gradeNum === '3' ? 'text-[var(--text-muted)] hover:text-[var(--accent)]' : gradeNum === '4' ? 'text-[#4A4A6A] hover:text-[#4F35C2]' : gradeNum === '6' ? 'text-[#4B4B63] hover:text-[#161622]' : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    {language === 'sw' ? 'Baadaye (Gundua kama Mgeni)' : 'Later (Explore as Guest)'}
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 9: PARENT / GUARDIAN HANDOFF — STRICTLY CALM, TRUSTWORTHY & NEUTRAL IN EVERY GRADE */}
          {currentStep === 'PARENT_STEP' && (
            <motion.div
              key={`parent-step-${parentSubStep}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              {/* Neutral Calm Card Container for Guardian Hand-off */}
              <div className="bg-app-card border border-app-line rounded-2xl p-5 shadow-xl text-app-text space-y-4 font-sans">
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-app-surface border border-app-line text-app-primary text-xs font-bold">
                    <span>👨‍👩‍👧</span>
                    <span>{language === 'sw' ? 'Sehemu ya Mzazi / Mlezi' : 'Parent / Guardian Zone'}</span>
                  </div>
                  <div
                    className="flex items-center justify-center gap-1.5"
                    aria-label={
                      language === 'sw'
                        ? `Hatua ${['PHONE', 'PIN', 'CONSENT'].indexOf(parentSubStep) + 1} kati ya 3`
                        : `Step ${['PHONE', 'PIN', 'CONSENT'].indexOf(parentSubStep) + 1} of 3`
                    }
                  >
                    {(['PHONE', 'PIN', 'CONSENT'] as ParentSubStep[]).map(s => (
                      <span
                        key={s}
                        className={`h-1.5 rounded-full transition-all ${
                          s === parentSubStep ? 'w-6 bg-app-primary' : 'w-1.5 bg-app-line'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {parentStepError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-error-soft border border-app-line text-error-soft-text text-xs font-bold flex items-center gap-2"
                  >
                    <span>⚠️</span>
                    <span>{parentStepError}</span>
                  </div>
                )}

                {/* 9a. Phone number */}
                {parentSubStep === 'PHONE' && (
                  <form onSubmit={handleParentPhoneContinue} className="space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-xl sm:text-2xl font-black text-app-text">
                        {language === 'sw' ? 'Nambari ya simu ya mzazi' : "What's the parent's phone number?"}
                      </h2>
                      <p className="text-xs text-app-text-muted">
                        {language === 'sw'
                          ? 'Tunaitumia kuhifadhi maendeleo ya mwanafunzi'
                          : "We use it to save your child's progress"}
                      </p>
                    </div>

                    {!learnerName.trim() && (
                      <div>
                        <label htmlFor="parent-step-child-name" className="block text-xs font-bold text-app-text mb-1">
                          {language === 'sw' ? 'Jina la Kwanza la Mwanafunzi' : "Child's First Name or Nickname"}
                        </label>
                        <input
                          id="parent-step-child-name"
                          type="text"
                          value={learnerName}
                          onChange={e => setLearnerName(e.target.value)}
                          placeholder={language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
                          className="w-full min-h-[50px] px-4 rounded-xl bg-app-surface border border-app-line text-app-text placeholder:text-app-text-muted text-base focus:outline-none focus:border-app-primary transition-colors"
                          maxLength={30}
                        />
                      </div>
                    )}

                    <div className="relative">
                      <label htmlFor="parent-phone" className="sr-only">
                        {language === 'sw' ? 'Nambari ya Simu ya Mzazi (Kenya)' : 'Parent Phone Number (Kenya)'}
                      </label>
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-app-text-muted">
                        🇰🇪 +254
                      </span>
                      <input
                        id="parent-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        autoFocus
                        value={parentPhone}
                        onChange={e => setParentPhone(e.target.value)}
                        placeholder="0712 345 678"
                        className="w-full min-h-[56px] pl-20 pr-4 rounded-xl bg-app-surface border-2 border-app-line text-app-text placeholder:text-app-text-muted text-base sm:text-lg font-bold focus:outline-none focus:border-app-primary transition-colors"
                      />
                    </div>

                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-app-surface text-[11px] text-app-text-muted border border-app-line">
                      <span>🔒</span>
                      <span>
                        {language === 'sw'
                          ? 'M-Pesa tayari. Tunalinda akaunti yako kwa siri.'
                          : 'M-Pesa ready. Zero spam. Phone is used solely for secure account access.'}
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[56px] py-3.5 px-6 rounded-xl bg-app-primary hover:opacity-90 text-white font-black text-base uppercase tracking-wider shadow-md active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                      <span>➔</span>
                    </button>

                    {DEMO_MODE_ENABLED && (
                      <button
                        type="button"
                        onClick={finishOnboardingAsGuest}
                        className="w-full py-2 min-h-[44px] text-xs font-bold text-app-text-muted hover:text-app-text transition-colors cursor-pointer"
                      >
                        {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
                      </button>
                    )}
                  </form>
                )}

                {/* 9b. Parent PIN keypad: create, then confirm */}
                {parentSubStep === 'PIN' && (
                  <div className="space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-xl sm:text-2xl font-black text-app-text">
                        {isConfirmingPin
                          ? language === 'sw' ? 'Weka PIN tena' : 'Type the PIN again'
                          : language === 'sw' ? 'Tengeneza PIN ya mzazi' : 'Make a 4-digit parent PIN'}
                      </h2>
                      <p className="text-xs text-app-text-muted">
                        {language === 'sw'
                          ? 'PIN hii itatumika kurejesha au kuingia kwenye simu nyingine'
                          : 'Used to sign in or recover progress on other devices'}
                      </p>
                    </div>

                    {/* PIN dots */}
                    <div
                      className="flex items-center justify-center gap-4 py-2"
                      role="img"
                      aria-label={
                        language === 'sw'
                          ? `${activePin.length} kati ya ${PIN_LENGTH} tarakimu`
                          : `${activePin.length} of ${PIN_LENGTH} digits entered`
                      }
                    >
                      {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                        <span
                          key={i}
                          className={`w-5 h-5 rounded-full border-2 transition-all ${
                            i < activePin.length
                              ? 'bg-app-primary border-app-primary scale-110'
                              : 'bg-app-surface border-app-line'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Keypad */}
                    <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handlePinDigit(d)}
                          className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
                        >
                          {d}
                        </button>
                      ))}
                      <span aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => handlePinDigit('0')}
                        className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        onClick={handlePinBackspace}
                        aria-label={language === 'sw' ? 'Futa tarakimu' : 'Delete last digit'}
                        className="min-h-[58px] rounded-xl bg-app-surface hover:bg-app-surface/80 text-app-text text-2xl font-black active:scale-95 transition-all cursor-pointer border border-app-line"
                      >
                        ⌫
                      </button>
                    </div>

                    <p className="text-[11px] text-app-text-muted text-center">
                      🔒 {language === 'sw'
                        ? 'PIN inalinda ripoti na malipo ya mwanafunzi.'
                        : 'PIN protects learning reports and account settings.'}
                    </p>

                    {DEMO_MODE_ENABLED && (
                      <button
                        type="button"
                        onClick={finishOnboardingAsGuest}
                        className="w-full py-2 min-h-[44px] text-xs font-bold text-app-text-muted hover:text-app-text transition-colors cursor-pointer"
                      >
                        {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
                      </button>
                    )}
                  </div>
                )}

                {/* 9c. One clear parent/guardian agreement */}
                {parentSubStep === 'CONSENT' && (
                  <div className="space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-xl sm:text-2xl font-black text-app-text">
                        {language === 'sw' ? 'Hatua ya mwisho' : 'Last step'}
                      </h2>
                      <p className="text-xs text-app-text-muted">
                        {language === 'sw'
                          ? 'Mzazi au mlezi anahitaji kukubali'
                          : 'A parent or guardian needs to agree'}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-app-surface border border-app-line space-y-2 text-center">
                      <p className="text-sm text-app-text leading-snug">
                        {language === 'sw'
                          ? 'Mimi ni mzazi/mlezi na ninakubali kuhifadhi matokeo ya mwanafunzi kulingana na sheria ya Kenya DPA (2019).'
                          : 'I am a parent or guardian and give permission to save learning progress under the Kenya Data Protection Act.'}
                      </p>
                      <p className="text-[11px] text-app-primary font-semibold">
                        🛡️ {language === 'sw' ? 'Hakuna matangazo au uuzaji wa data.' : 'Zero ads. Minimum data. Progress only.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleParentSave}
                      disabled={isSubmitting}
                      className="w-full min-h-[58px] py-3.5 px-6 rounded-xl bg-app-primary hover:opacity-90 text-white font-black text-base uppercase tracking-wider shadow-md active:scale-98 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isSubmitting ? (
                        <span>{language === 'sw' ? 'Inahifadhi...' : 'Saving...'}</span>
                      ) : (
                        <>
                          <span>
                            {language === 'sw' ? 'Mimi ni mzazi. Nakubali' : "I'm the parent. I agree"}
                          </span>
                          <span>➔</span>
                        </>
                      )}
                    </button>

                    {DEMO_MODE_ENABLED && (
                      <button
                        type="button"
                        onClick={finishOnboardingAsGuest}
                        className="w-full py-2 min-h-[44px] text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. Footer Privacy Note */}
      <footer className="pt-3 text-center border-t border-slate-900/80">
        <div className="flex items-center justify-center gap-3 text-[11px] text-gray-500 font-medium">
          <span>Jifuno CBC © 2026</span>
          {onNavigateLegal && (
            <>
              <span>•</span>
              <button
                type="button"
                onClick={() => onNavigateLegal('privacy')}
                className="hover:text-gray-300 underline cursor-pointer min-h-[30px]"
              >
                Privacy
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => onNavigateLegal('terms')}
                className="hover:text-gray-300 underline cursor-pointer min-h-[30px]"
              >
                Terms
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
};
