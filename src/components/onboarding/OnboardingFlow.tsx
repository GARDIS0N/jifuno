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
import { trackEvent } from '../../services/analytics.js';
import { evaluateAnswer } from '../../utils/answerValidation.js';
import { Question, User, StudentProfile, LearningSessionResult } from '../../types/cbe.js';
import { getRecommendedNextQuest } from '../../data/curriculum/index.js';
import { cbeApi } from '../../services/cbeApi.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { applyGradeTheme } from '../../utils/themeManager.js';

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
    name: 'Grade 3',
    ageRange: 'Age 8–9',
    levelGroup: 'Lower Primary',
    icon: '🌱',
    descEn: 'Foundational Math, Literacy & Environment',
    descSw: 'Hesabu za Msingi, Kusoma na Mazingira'
  },
  {
    id: 'grade-4',
    name: 'Grade 4',
    ageRange: 'Age 9–10',
    levelGroup: 'Upper Primary',
    icon: '🐆',
    descEn: 'Multiplication arrays, Science & Agriculture',
    descSw: 'Kuzidisha, Sayansi na Kilimo'
  },
  {
    id: 'grade-5',
    name: 'Grade 5',
    ageRange: 'Age 10–11',
    levelGroup: 'Upper Primary',
    icon: '🌾',
    descEn: 'Fractions, Decimals & Intermediate Tech',
    descSw: 'Sehemu, Desimali na Teknolojia'
  },
  {
    id: 'grade-6',
    name: 'Grade 6',
    ageRange: 'Age 11–12',
    levelGroup: 'Upper Primary',
    icon: '🏆',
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
  const [selectedInterests, setSelectedInterestsState] = useState<string[]>(
    persistedState.selectedInterests?.length ? persistedState.selectedInterests : ['math', 'science']
  );
  // The Religious Education track is no longer asked during onboarding. Parents can
  // change it later in the profile screen; until then the default stream applies.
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

  // Step 2: Choose Grade -> Interests
  const handleSelectGrade = (gradeId: string) => {
    sound.playClick();
    setSelectedGradeId(gradeId);
    applyGradeTheme(gradeId);
    setOnboardingGrade(gradeId);
    trackEvent('grade_selected', { gradeId });
    goToStep(getNextStepId('GRADE'));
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

  // Step 4: Pick ONE starting subject -> Level Check. Only the first interest
  // drives the level check and first quest, so we ask for just one.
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

  // Step 4: Level Check Quiz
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

  // Step 5: First Lesson Modal Handlers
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
    // Once child closes celebration modal, advance to next step in config
    goToStep(getNextStepId('FIRST_LESSON'));
  };

  // Step 6: Daily Goal -> Save Progress Prompt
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

  // Step 7: Save Progress Prompt Choice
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

  // Step 8: Parent Guardian handoff, one question per screen.
  // 8a. Phone number (plus the child's name only if it was skipped earlier)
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

  // 8b. PIN keypad: create, then confirm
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
        // Nothing typed yet on the confirm screen: step back into editing the PIN
        setParentPin(prev => prev.slice(0, -1));
      }
    } else {
      setParentPin(prev => prev.slice(0, -1));
    }
  };

  // Allow a physical keyboard on desktop while the keypad is showing
  useEffect(() => {
    if (currentStep !== 'PARENT_STEP' || parentSubStep !== 'PIN') return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (/^[0-9]$/.test(ev.key)) handlePinDigit(ev.key);
      else if (ev.key === 'Backspace') handlePinBackspace();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // 8c. Single, explicit parent/guardian agreement, then save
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

      // Attempt registration with local CBE API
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
        // XP, coins and the completed quest come from guest progress via the merge below,
        // and only if the child actually finished the first lesson.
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

      onCompleteOnboarding(regRes.user, mergedProfile);
    } catch (err: any) {
      // Do not silently continue as a guest: the parent would believe progress was saved.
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
      // XP, coins and the completed quest come from guest progress via the merge below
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
    onCompleteOnboarding(guestUser, merged);
  };

  // Back button navigation (config-driven)
  const handleBack = () => {
    sound.playClick();

    // Inside the parent step, back moves between its small screens first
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
  const maxStepIndex = Math.max(1, enabledSteps.length - 2); // Exclude HOME and 0-index offset
  const progressPercent = Math.min(100, Math.round((Math.max(0, progressIndex) / maxStepIndex) * 100));

  // Current step config
  const stepConfig = ONBOARDING_STEPS_CONFIG.find(s => s.id === currentStep);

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
    <div className="w-full min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto select-none safe-area-pt safe-area-pb transition-colors">
      {/* 1. Header with Back Button and Progress Bar */}
      <header className="flex items-center justify-between gap-3 pt-2 pb-3">
        {stepConfig?.allowBack ? (
          <button
            type="button"
            onClick={handleBack}
            className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-gray-300 hover:text-white flex items-center justify-center text-xl cursor-pointer transition-all active:scale-95 shadow-sm"
            aria-label="Back"
          >
            ←
          </button>
        ) : (
          <div className="w-11 h-11" />
        )}

        {/* Progress Bar */}
        {stepConfig?.showProgressBar ? (
          <div className="flex-1 max-w-[220px] mx-2">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label={language === 'sw' ? 'Maendeleo ya kuanza' : 'Setup progress'}
              className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5 border border-slate-700/60"
            >
              <motion.div
                className="bg-gradient-to-r from-emerald-500 to-green-400 h-full rounded-full shadow-sm shadow-emerald-500/30"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Top Right Skip Button (for skippable steps) */}
        {stepConfig?.skippable ? (
          <button
            type="button"
            onClick={() => {
              if (currentStep === 'LEVEL_CHECK') handleSkipLevelCheck();
              else if (currentStep === 'SAVE_PROGRESS' || currentStep === 'PARENT_STEP') handleSkipSaveProgress();
            }}
            className="text-xs font-black tracking-wide text-amber-400 hover:text-amber-300 hover:underline cursor-pointer py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/20 active:scale-95 transition-all"
          >
            {language === 'sw' ? 'Ruka' : 'Skip'}
          </button>
        ) : (
          <div className="w-11 h-11" />
        )}
      </header>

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
              <div className="relative w-36 h-36 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/25 via-emerald-500/20 to-teal-500/25 border-2 border-emerald-400/50 flex items-center justify-center text-7xl shadow-2xl shadow-emerald-500/10">
                <span className="animate-bounce">🦉</span>
                <span className="absolute -bottom-2.5 bg-slate-900 border-2 border-emerald-400 text-emerald-300 text-xs font-black px-3 py-0.5 rounded-full shadow-md">
                  Rafiki
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl font-black text-white leading-tight">
                  {language === 'sw' ? 'Jambo! Mimi ni Rafiki.' : "Hi! I'm Rafiki."}
                </h1>
                <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed">
                  {language === 'sw'
                    ? 'Jifunze masomo ya CBC ya Kenya kwa michezo na changamoto za kila siku!'
                    : "Learn Kenya's CBC curriculum through fun games and daily quests!"}
                </p>
              </div>

              <div className="pt-4 space-y-3">
                <button
                  type="button"
                  onClick={handleStart}
                  className="w-full min-h-[58px] py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-slate-950 font-black text-lg tracking-wide uppercase shadow-lg shadow-emerald-500/25 transition-all transform active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{language === 'sw' ? 'Anza Safari' : 'Start Learning'}</span>
                  <span className="text-xl">➔</span>
                </button>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="text-xs sm:text-sm font-bold text-gray-400 hover:text-emerald-400 transition-colors py-2 px-4 rounded-xl cursor-pointer"
                  >
                    {language === 'sw'
                      ? 'Tayari una akaunti? Ingia hapa'
                      : 'Already have an account? Log in'}
                  </button>
                </div>
              </div>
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
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-white">
                  {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
                </h2>
                <p className="text-xs text-gray-400">
                  {language === 'sw'
                    ? 'Chagua gredi yako kulingana na mtaala wa CBC'
                    : 'Choose your grade to get CBC curriculum quests'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2">
                {GRADES.map(g => {
                  const isSelected = selectedGradeId === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSelectGrade(g.id)}
                      className={`w-full min-h-[64px] p-4 rounded-2xl border-2 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-emerald-950/60 border-emerald-400 shadow-md shadow-emerald-950/50'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="text-3xl p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                          {g.icon}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-base text-white">{g.name}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-gray-300">
                              {g.ageRange}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {language === 'sw' ? g.descSw : g.descEn}
                          </p>
                        </div>
                      </div>
                      <span className="text-lg text-emerald-400 font-bold">➔</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 3: NAME (optional, child-facing) */}
          {currentStep === 'NAME' && (
            <motion.div
              key="name-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-5"
            >
              <div className="text-center space-y-3">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/25 via-emerald-500/20 to-teal-500/25 border-2 border-emerald-400/50 flex items-center justify-center text-4xl">
                  🦉
                </div>
                <h2 className="text-2xl font-black text-white">
                  {language === 'sw' ? 'Rafiki akuitaje nani?' : 'What should Rafiki call you?'}
                </h2>
                <p className="text-xs text-gray-400">
                  {language === 'sw'
                    ? 'Jina la kwanza au jina la utani linatosha.'
                    : 'A first name or nickname is fine.'}
                </p>
              </div>

              <form onSubmit={handleConfirmName} className="space-y-3">
                <label htmlFor="learner-name" className="sr-only">
                  {language === 'sw' ? 'Jina la kwanza la mwanafunzi' : "Child's first name or nickname"}
                </label>
                <input
                  id="learner-name"
                  type="text"
                  value={learnerName}
                  onChange={e => setLearnerName(e.target.value)}
                  placeholder={language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
                  maxLength={30}
                  autoComplete="off"
                  className="w-full min-h-[56px] px-4 rounded-2xl bg-slate-900 border-2 border-slate-800 text-white placeholder-gray-500 text-lg font-bold text-center focus:outline-none focus:border-emerald-400 transition-colors"
                />

                <button
                  type="submit"
                  disabled={!learnerName.trim()}
                  className="w-full min-h-[56px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                  <span>➔</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkipName}
                  className="w-full py-2 text-xs sm:text-sm font-bold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
                >
                  {language === 'sw' ? 'Ruka kwa sasa' : 'Skip for now'}
                </button>
              </form>
            </motion.div>
          )}

          {/* STEP 4: INTEREST PICKER (one choice, advances on tap) */}
          {currentStep === 'INTERESTS' && (
            <motion.div
              key="interests-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-white">
                  {language === 'sw' ? 'Ungependa kuanza na nini?' : 'What do you want to start with?'}
                </h2>
                <p className="text-xs text-gray-400">
                  {language === 'sw'
                    ? 'Chagua moja. Utajaribu zingine baadaye.'
                    : 'Pick one. You can try the others later.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-1">
                {INTEREST_SUBJECTS.map(subj => {
                  const isSelected = selectedInterests[0] === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => handleSelectInterest(subj.id)}
                      className={`w-full min-h-[58px] p-3.5 rounded-2xl border-2 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? `${subj.bgClass} ${subj.borderClass} ring-1 ring-emerald-400/40`
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{subj.icon}</span>
                        <div>
                          <div className="font-black text-sm text-white">
                            {language === 'sw' ? subj.nameSw : subj.nameEn}
                          </div>
                          <div className="text-[11px] text-gray-400">
                            {language === 'sw' ? subj.taglineSw : subj.taglineEn}
                          </div>
                        </div>
                      </div>
                      <span className="text-lg text-emerald-400 font-bold">➔</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 5: QUICK LEVEL CHECK */}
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
                  <span className="text-2xl">🦉</span>
                  <span className="text-xs font-bold text-emerald-400">
                    {language === 'sw'
                      ? `Swali la ${currentQIndex + 1} kati ya ${placementQuestions.length}`
                      : `Question ${currentQIndex + 1} of ${placementQuestions.length}`}
                  </span>
                </div>
                <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                  {language === 'sw' ? 'Uhakiki wa Haraka' : 'Quick Level Check'}
                </span>
              </div>

              {placementQuestions[currentQIndex] ? (
                <div className="space-y-4">
                  {/* Question Box */}
                  <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-left">
                    <p className="text-base sm:text-lg font-bold text-white leading-snug">
                      {language === 'sw' && placementQuestions[currentQIndex].swahiliPrompt
                        ? placementQuestions[currentQIndex].swahiliPrompt
                        : placementQuestions[currentQIndex].prompt}
                    </p>
                  </div>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {placementQuestions[currentQIndex].options?.map(opt => {
                      const isSelected = selectedOption === opt.id;
                      let btnStyle = 'bg-slate-900/90 border-slate-800 text-gray-200 hover:border-slate-700';

                      if (isAnswerChecked) {
                        const isThisCorrect = opt.id === placementQuestions[currentQIndex].correctOptionId;
                        if (isThisCorrect) {
                          btnStyle = 'bg-emerald-950/80 border-emerald-400 text-emerald-300 font-black';
                        } else if (isSelected && !isThisCorrect) {
                          btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-300';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-emerald-950/60 border-emerald-400 text-emerald-300 font-bold';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectLevelOption(opt.id)}
                          className={`w-full min-h-[56px] p-3.5 rounded-2xl border-2 text-left text-sm sm:text-base font-semibold transition-all active:scale-98 cursor-pointer flex items-center justify-between ${btnStyle}`}
                        >
                          <span>{opt.text}</span>
                          {isAnswerChecked && opt.id === placementQuestions[currentQIndex].correctOptionId && (
                            <span className="text-emerald-400 font-black">✓</span>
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
                        className="w-full min-h-[56px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {language === 'sw' ? 'Kagua Jibu' : 'Check Answer'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextLevelQuestion}
                        className="w-full min-h-[56px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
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

          {/* STEP 7: DAILY GOAL & STREAK START */}
          {currentStep === 'DAILY_GOAL' && (
            <motion.div
              key="daily-goal-step"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              {/* Celebration Banner from Lesson */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-center space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-2xl animate-bounce">🔥</span>
                  <span className="text-base font-black text-amber-300">
                    {language === 'sw' ? 'Mfululizo wa Siku 1 Umeanza!' : '1-Day Streak Started!'}
                  </span>
                </div>
                <p className="text-xs text-gray-300">
                  {language === 'sw'
                    ? 'Umepata +25 XP! Chagua lengo la kila siku ili kuendeleza ushindi.'
                    : 'You earned +25 XP! Pick your daily goal to keep the flame alive.'}
                </p>
              </div>

              <div className="text-center space-y-1 pt-1">
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {language === 'sw' ? 'Chagua lengo lako la kila siku' : 'Pick your daily learning target'}
                </h2>
                <p className="text-xs text-gray-400">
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
                        isSelected
                          ? 'bg-emerald-950/70 border-emerald-400 shadow-md shadow-emerald-950/40 ring-1 ring-emerald-400/40'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="text-2xl">{g.icon}</span>
                        <div>
                          <div className="font-black text-sm sm:text-base text-white">
                            {language === 'sw' ? g.labelSw : g.labelEn}
                          </div>
                          <div className="text-xs text-emerald-400 font-semibold">
                            {language === 'sw' ? g.tierSw : g.tierEn} • {g.xpExpected} XP / day
                          </div>
                        </div>
                      </div>
                      <span className="text-emerald-400 font-black text-base">➔</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 8: SAVE PROGRESS PROMPT (DELAYED SIGN-UP) */}
          {currentStep === 'SAVE_PROGRESS' && (
            <motion.div
              key="save-progress-step"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={springTransition}
              className="text-center space-y-6 max-w-sm mx-auto"
            >
              <div className="w-28 h-28 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/20 via-emerald-500/20 to-teal-500/20 border-2 border-emerald-400/60 flex items-center justify-center text-5xl shadow-2xl shadow-emerald-500/10">
                <span>🛡️</span>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  {language === 'sw' ? 'Hifadhi Maendeleo Yako!' : 'Save Your Progress!'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-300 font-medium leading-relaxed">
                  {language === 'sw'
                    ? 'Umepata XP na kuanza mfululizo. Mwombe mzazi au mlezi akusaidie kuhifadhi ushindi wako ili usipotee.'
                    : "You've earned XP and started your streak! Ask a parent or guardian to help save your progress so it's never lost."}
                </p>
              </div>

              {/* Progress Summary Pill */}
              <div className="flex items-center justify-center gap-4 p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs font-bold">
                <span className="text-emerald-400">⚡ 25 XP</span>
                <span className="text-amber-400">🪙 10 Shilingi</span>
                <span className="text-rose-400">🔥 1-Day Streak</span>
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={handleAcceptSaveProgress}
                  className="w-full min-h-[58px] py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{language === 'sw' ? 'Hifadhi na Mzazi' : 'Save with Parent'}</span>
                  <span>➔</span>
                </button>

                {DEMO_MODE_ENABLED && (
                  <button
                    type="button"
                    onClick={handleSkipSaveProgress}
                    className="w-full py-3 text-xs sm:text-sm font-bold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
                  >
                    {language === 'sw' ? 'Baadaye (Gundua kama Mgeni)' : 'Later (Explore as Guest)'}
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 9: PARENT / GUARDIAN HANDOFF (three small screens: phone, PIN, agreement) */}
          {currentStep === 'PARENT_STEP' && (
            <motion.div
              key={`parent-step-${parentSubStep}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={springTransition}
              className="space-y-4"
            >
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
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
                        s === parentSubStep ? 'w-6 bg-emerald-400' : 'w-1.5 bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {parentStepError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-300 text-xs font-bold flex items-center gap-2"
                >
                  <span>⚠️</span>
                  <span>{parentStepError}</span>
                </div>
              )}

              {/* 9a. Phone number */}
              {parentSubStep === 'PHONE' && (
                <form onSubmit={handleParentPhoneContinue} className="space-y-4">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {language === 'sw' ? 'Nambari ya simu ya mzazi' : "What's the parent's phone number?"}
                    </h2>
                    <p className="text-xs text-gray-400">
                      {language === 'sw'
                        ? 'Tunaitumia kuhifadhi maendeleo ya mwanafunzi'
                        : "We use it to save your child's progress"}
                    </p>
                  </div>

                  {/* Only shown if the child skipped the name earlier */}
                  {!learnerName.trim() && (
                    <div>
                      <label htmlFor="parent-step-child-name" className="block text-xs font-bold text-gray-300 mb-1">
                        {language === 'sw' ? 'Jina la Kwanza la Mwanafunzi' : "Child's First Name or Nickname"}
                      </label>
                      <input
                        id="parent-step-child-name"
                        type="text"
                        value={learnerName}
                        onChange={e => setLearnerName(e.target.value)}
                        placeholder={language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
                        className="w-full min-h-[50px] px-4 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-400 transition-colors"
                        maxLength={30}
                      />
                    </div>
                  )}

                  <div className="relative">
                    <label htmlFor="parent-phone" className="sr-only">
                      {language === 'sw' ? 'Nambari ya Simu ya Mzazi (Kenya)' : 'Parent Phone Number (Kenya)'}
                    </label>
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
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
                      className="w-full min-h-[56px] pl-20 pr-4 rounded-2xl bg-slate-900 border-2 border-slate-800 text-white placeholder-gray-500 text-lg font-bold focus:outline-none focus:border-emerald-400 transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[56px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
                    <span>➔</span>
                  </button>

                  {DEMO_MODE_ENABLED && (
                    <button
                      type="button"
                      onClick={finishOnboardingAsGuest}
                      className="w-full py-2 text-xs font-bold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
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
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {isConfirmingPin
                        ? language === 'sw' ? 'Weka PIN tena' : 'Type the PIN again'
                        : language === 'sw' ? 'Tengeneza PIN ya mzazi' : 'Make a 4-digit parent PIN'}
                    </h2>
                    <p className="text-xs text-gray-400">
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
                            ? 'bg-emerald-400 border-emerald-300 scale-110'
                            : 'bg-slate-900 border-slate-600'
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
                        className="min-h-[60px] rounded-2xl bg-slate-900 border-2 border-slate-800 hover:border-slate-600 text-white text-2xl font-black active:scale-95 transition-all cursor-pointer"
                      >
                        {d}
                      </button>
                    ))}
                    <span aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => handlePinDigit('0')}
                      className="min-h-[60px] rounded-2xl bg-slate-900 border-2 border-slate-800 hover:border-slate-600 text-white text-2xl font-black active:scale-95 transition-all cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handlePinBackspace}
                      aria-label={language === 'sw' ? 'Futa tarakimu' : 'Delete last digit'}
                      className="min-h-[60px] rounded-2xl bg-slate-900 border-2 border-slate-800 hover:border-slate-600 text-gray-300 text-2xl font-black active:scale-95 transition-all cursor-pointer"
                    >
                      ⌫
                    </button>
                  </div>

                  {DEMO_MODE_ENABLED && (
                    <button
                      type="button"
                      onClick={finishOnboardingAsGuest}
                      className="w-full py-2 text-xs font-bold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
                    >
                      {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
                    </button>
                  )}
                </div>
              )}

              {/* 9c. One clear parent/guardian agreement, then save */}
              {parentSubStep === 'CONSENT' && (
                <div className="space-y-4">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {language === 'sw' ? 'Hatua ya mwisho' : 'Last step'}
                    </h2>
                    <p className="text-xs text-gray-400">
                      {language === 'sw'
                        ? 'Mzazi au mlezi anahitaji kukubali'
                        : 'A parent or guardian needs to agree'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2 text-center">
                    <p className="text-sm text-gray-200 leading-snug">
                      {language === 'sw'
                        ? 'Mimi ni mzazi/mlezi na ninakubali kuhifadhi matokeo ya mwanafunzi kulingana na sheria ya Kenya DPA (2019).'
                        : 'I am a parent or guardian and give permission to save learning progress under the Kenya Data Protection Act.'}
                    </p>
                    <p className="text-[11px] text-emerald-400/80">
                      🛡️ {language === 'sw' ? 'Hakuna matangazo au uuzaji wa data.' : 'Zero ads. Minimum data. Progress only.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleParentSave}
                    disabled={isSubmitting}
                    className="w-full min-h-[60px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-base uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
                      className="w-full py-2 text-xs font-bold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
                    >
                      {language === 'sw' ? 'Ruka kwa sasa (Endelea kama mgeni)' : 'Skip for now (Continue as guest)'}
                    </button>
                  )}
                </div>
              )}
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
                className="hover:text-gray-300 underline cursor-pointer"
              >
                Privacy
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => onNavigateLegal('terms')}
                className="hover:text-gray-300 underline cursor-pointer"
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
