import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { getSavedLanguage, saveLanguage, Language } from '../../utils/i18n.js';
import {
  getOnboardingState,
  setOnboardingStep,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingBuddyAccessory,
  setOnboardingInterests,
  setOnboardingLearningPreference,
  setOnboardingGoal,
  recordPlacementResult,
  recordFirstLessonCompletion,
  setParentContactInfo,
  mergeGuestProgressIntoProfile,
  markOnboardingCompleted
} from '../../services/onboardingStorage.js';
import {
  ONBOARDING_STEPS_CONFIG,
  OnboardingStepId,
  resolvePrevOnboardingStep,
  resolveSkipOnboardingAction
} from '../../config/onboardingConfig.js';
import { getQuickCheckQuestionsForGrade } from '../../services/placementQuestions.js';
import { trackEvent } from '../../services/analytics.js';
import { evaluateAnswer, getCorrectOptionId } from '../../utils/answerValidation.js';
import { Question, User, StudentProfile, LearningSessionResult } from '../../types/cbe.js';
import { getRecommendedNextQuest } from '../../data/curriculum/index.js';
import { cbeApi } from '../../services/cbeApi.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { applyGradeTheme, normalizeGrade, GradeTheme } from '../../utils/themeManager.js';
import { getGradeStyles, getGradeUiTokens } from '../../utils/gradeStyles.js';
import { getActiveGrades } from '../../config/gradesConfig.js';
import { CircularColorWipe } from './CircularColorWipe.js';
import { GradeOnboardingHeader } from './GradeOnboardingHeader.js';
import { triggerGradeCelebration } from '../../motion/motionPresets.js';
import { WelcomeStep } from './steps/WelcomeStep.js';
import { GradeStep } from './steps/GradeStep.js';
import { NameStep } from './steps/NameStep.js';
import { InterestsStep } from './steps/InterestsStep.js';
import { LevelCheckStep, LevelCheckFeedbackState } from './steps/LevelCheckStep.js';
import { FirstLessonStep } from './steps/FirstLessonStep.js';
import { DailyGoalStep } from './steps/DailyGoalStep.js';
import { SaveProgressStep } from './steps/SaveProgressStep.js';
import { ParentStep, ParentSubStep } from './steps/ParentStep.js';
import { BuddyAccessory } from '../mascot/Buddy.js';
import { validateChildNickname } from '../../utils/nicknameFilter.js';
import { ParentGate } from '../common/ParentGate.js';

interface Props {
  onCompleteOnboarding: (user: User, studentProfile: StudentProfile) => void;
  onOpenLogin: () => void;
  onGradeChange?: (gradeId: string) => void;
  language?: 'en' | 'sw';
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
}

const PIN_LENGTH = 4;

const GRADES = getActiveGrades().map(g => ({
  id: g.id,
  num: normalizeGrade(g.id),
  name: g.label,
  ageRange: g.minAgeHint && g.maxAgeHint ? `Age ${g.minAgeHint}–${g.maxAgeHint}` : undefined,
  icon: '📚',
  badge: getGradeUiTokens(g.themeKey).themeName,
  descEn: `${g.label} Kenyan CBC learning journey`,
  descSw: `Safari ya kujifunza ya CBC kwa ${g.labelSw}`
}));

export { getCorrectOptionId };

export const OnboardingFlow: React.FC<Props> = ({
  onCompleteOnboarding,
  onOpenLogin,
  onGradeChange,
  language = 'en',
  onNavigateLegal
}) => {
  const reducedMotion = useReducedMotionPreference();
  const [activeLang, setActiveLang] = useState<Language>(() => language || getSavedLanguage());

  useEffect(() => {
    setActiveLang(language);
  }, [language]);

  const handleToggleChapter1Lang = () => {
    sound.playClick();
    const next: Language = activeLang === 'sw' ? 'en' : 'sw';
    setActiveLang(next);
    saveLanguage(next);
  };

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
  const gradeNum: GradeTheme = normalizeGrade(selectedGradeId);
  const styles = getGradeStyles(gradeNum);

  // Keep <html data-grade> strictly synchronized with the active onboarding grade
  // whenever OnboardingFlow mounts or resumes after navigating back from /terms, /privacy, or /login.
  useEffect(() => {
    applyGradeTheme(selectedGradeId);
  }, [selectedGradeId]);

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
  const [learningPreference, setLearningPreferenceState] = useState<string | undefined>(() => {
    const savedGrade = persistedState.guestProgress?.onboardingAnswersGradeId;
    if (savedGrade && savedGrade !== (persistedState.gradeId || 'grade-3')) return undefined;
    return persistedState.guestProgress?.learningPreference;
  });
  const religiousStream: 'CRE' | 'IRE' | 'HRE' =
    persistedState.guestProgress?.religiousStream || persistedState.religiousStream || 'CRE';
  const [selectedGoal, setSelectedGoal] = useState<number>(persistedState.dailyGoalMinutes || 10);

  // Level check diagnostic state
  const [placementQuestions, setPlacementQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [isCheckingAnswer, setIsCheckingAnswer] = useState(false);
  const [isOptionCorrect, setIsOptionCorrect] = useState<boolean | null>(null);
  const [checkedFeedback, setCheckedFeedback] = useState<LevelCheckFeedbackState | null>(null);
  const [placementScore, setPlacementScore] = useState(0);

  // Learner name (collected early, child-facing)
  const [learnerName, setLearnerName] = useState(persistedState.guestProgress?.learnerName || '');
  const [buddyAccessory, setBuddyAccessoryState] = useState<BuddyAccessory>(
    persistedState.guestProgress?.buddyAccessory || 'none'
  );

  const handleChangeAccessory = (accessory: BuddyAccessory) => {
    setBuddyAccessoryState(accessory);
    setOnboardingBuddyAccessory(accessory);
  };

  // Parent guardian handoff state. The parent step is split into three
  // one-question screens: PHONE -> PIN (create, then confirm) -> CONSENT.
  const [parentSubStep, setParentSubStep] = useState<ParentSubStep>('PHONE');
  const [stepDirection, setStepDirection] = useState<number>(1);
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

  // Load Chapter 3 Quick Check (3 grade-calibrated Math/English/Kiswahili questions) on grade change
  useEffect(() => {
    const questions = getQuickCheckQuestionsForGrade(selectedGradeId);
    setPlacementQuestions(questions);
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsAnswerChecked(false);
    setIsCheckingAnswer(false);
    setIsOptionCorrect(null);
    setCheckedFeedback(null);
    setPlacementScore(0);
  }, [selectedGradeId]);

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
    return resolvePrevOnboardingStep(
      fromStep,
      enabledSteps.map(s => s.id)
    );
  };

  const resetTransientStepState = () => {
    setWipeState(null);
    setParentStepError(null);
    setParentPin('');
    setParentPinConfirm('');
    setParentSubStep('PHONE');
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
    if (gradeId !== selectedGradeId) {
      setLearningPreferenceState(undefined);
    }
    setSelectedGradeId(gradeId);
    applyGradeTheme(gradeId);
    onGradeChange?.(gradeId);
    setOnboardingGrade(gradeId);
    trackEvent('grade_selected', { gradeId });

    const wipeColor = getGradeUiTokens(gradeId).primary;

    const x = event ? event.clientX : (typeof window !== 'undefined' ? window.innerWidth / 2 : 200);
    const y = event ? event.clientY : (typeof window !== 'undefined' ? window.innerHeight / 2 : 300);

    setWipeState({
      active: true,
      x,
      y,
      color: wipeColor
    });

    setTimeout(() => {
      goToStep(getNextStepId('GRADE'));
    }, 450);
  };

  // Step 3: Name (optional) -> Interests
  const handleConfirmName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const result = validateChildNickname(learnerName);
    if (!result.valid) {
      return;
    }
    const cleanName = result.cleaned;
    setLearnerName(cleanName);
    setOnboardingLearnerName(cleanName);
    goToStep(getNextStepId('NAME'));
  };

  const handleSkipName = () => {
    setLearnerName('');
    setOnboardingLearnerName('');
    goToStep(getNextStepId('NAME'));
  };

  const handleSelectLearningPreference = (preferenceId: string) => {
    sound.playClick();
    setLearningPreferenceState(preferenceId);
    setOnboardingLearningPreference(preferenceId, selectedGradeId);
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
    if (isAnswerChecked || isCheckingAnswer) return;
    sound.playClick();
    setSelectedOption(optionId);
  };

  const handleCheckLevelAnswer = async () => {
    if (!selectedOption || isAnswerChecked || isCheckingAnswer) return;
    const currentQ = placementQuestions[currentQIndex];
    if (!currentQ) return;

    // Dev/Node tests keep local answer keys; production browser bundles strip them
    // via viteStripAnswerKeysPlugin and grade authoritatively via /api/onboarding/check-answer.
    if (currentQ.correctOptionId) {
      const isCorrect = evaluateAnswer(currentQ, selectedOption);
      const correctOpt = (currentQ.options || []).find(o => o.id === currentQ.correctOptionId);
      setCheckedFeedback({
        correctOptionId: currentQ.correctOptionId,
        correctAnswerText: correctOpt?.text || '',
        explanation: currentQ.explanation || '',
        swahiliExplanation: currentQ.swahiliExplanation || currentQ.explanation || ''
      });
      setIsOptionCorrect(isCorrect);
      setIsAnswerChecked(true);
      if (isCorrect) {
        sound.playCorrect();
        setPlacementScore(prev => prev + 1);
      } else {
        sound.playIncorrect();
      }
      return;
    }

    setIsCheckingAnswer(true);
    try {
      const res = await fetch('/api/onboarding/check-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeId: selectedGradeId,
          questionId: currentQ.id,
          selectedOptionId: selectedOption
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.isCorrect === 'boolean') {
        setCheckedFeedback({
          correctOptionId: data.correctOptionId || null,
          correctAnswerText: data.correctAnswerText || '',
          explanation: data.explanation || '',
          swahiliExplanation: data.swahiliExplanation || data.explanation || ''
        });
        setIsOptionCorrect(data.isCorrect);
        setIsAnswerChecked(true);
        if (data.isCorrect) {
          sound.playCorrect();
          setPlacementScore(prev => prev + 1);
        } else {
          sound.playIncorrect();
        }
      } else {
        setIsOptionCorrect(false);
        setIsAnswerChecked(true);
        sound.playIncorrect();
      }
    } catch {
      setIsOptionCorrect(false);
      setIsAnswerChecked(true);
      sound.playIncorrect();
    } finally {
      setIsCheckingAnswer(false);
    }
  };

  const handleNextLevelQuestion = () => {
    sound.playClick();
    if (currentQIndex + 1 < placementQuestions.length) {
      setCurrentQIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswerChecked(false);
      setIsOptionCorrect(null);
      setCheckedFeedback(null);
    } else {
      // placementScore was already incremented in handleCheckLevelAnswer when isCorrect was true
      finishLevelCheck(placementScore, false);
    }
  };

  const finishLevelCheck = (finalScore: number, skipped: boolean) => {
    recordPlacementResult(finalScore);
    trackEvent('level_check_completed', {
      score: finalScore,
      total: placementQuestions.length,
      skipped
    });
    const nextStep = getNextStepId('LEVEL_CHECK');
    if (nextStep === 'FIRST_LESSON' && !firstQuest) {
      // Strict grade isolation: when no published lesson exists yet for this grade,
      // skip FIRST_LESSON cleanly instead of loading another grade's mission.
      goToStep(getNextStepId('FIRST_LESSON'));
      return;
    }
    if (firstQuest) {
      lessonStartTimeRef.current = Date.now();
      trackEvent('first_lesson_started', {
        questId: firstQuest.id,
        gradeId: selectedGradeId,
        topInterest
      });
    }
    goToStep(nextStep);
  };

  const handleSkipLevelCheck = () => {
    sound.playClick();
    finishLevelCheck(0, true);
  };

  // Step 6: First Lesson Modal Handlers
  const handleFirstLessonCompleted = (result: LearningSessionResult) => {
    if (!firstQuest) return;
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

  const handleSkipCurrentStep = () => {
    const action = resolveSkipOnboardingAction(currentStep, DEMO_MODE_ENABLED);
    if (action.type === 'LEVEL_CHECK_SKIP') {
      handleSkipLevelCheck();
      return;
    }
    if (action.type === 'FINISH_GUEST') {
      sound.playClick();
      trackEvent('save_progress_skipped');
      finishOnboardingAsGuest();
      return;
    }
    if (action.type === 'GO_TO_STEP' && action.targetStep) {
      sound.playClick();
      trackEvent('save_progress_skipped');
      setStepDirection(-1);
      resetTransientStepState();
      goToStep(action.targetStep);
      return;
    }
    if (action.type === 'OPEN_LOGIN') {
      sound.playClick();
      trackEvent('save_progress_skipped');
      resetTransientStepState();
      onOpenLogin();
    }
  };

  const handleSkipSaveProgress = () => {
    handleSkipCurrentStep();
  };

  const handleChangeGrade = () => {
    sound.playClick();
    setStepDirection(-1);
    resetTransientStepState();
    goToStep('GRADE');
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
    const rawDigits = parentPhone.replace(/\D/g, '');
    const normalizedPhone =
      rawDigits.startsWith('254') && rawDigits.length >= 12
        ? `0${rawDigits.slice(3)}`
        : /^[17][0-9]{8}$/.test(rawDigits)
        ? `0${rawDigits}`
        : rawDigits;

    if (!normalizedPhone || normalizedPhone.length < 9 || parentPin.length < PIN_LENGTH || !learnerName.trim()) {
      setParentSubStep('PHONE');
      setParentStepError(language === 'sw' ? 'Tafadhali kamilisha hatua za awali' : 'Please finish the earlier steps first');
      return;
    }

    setIsSubmitting(true);
    setParentStepError(null);

    try {
      const parentAccountEmail = `${normalizedPhone}@parent.jifuno.ke`;
      const regRes = await cbeApi.register({
        name: learnerName.trim(),
        email: parentAccountEmail,
        role: 'STUDENT',
        gradeId: selectedGradeId,
        consentAgreedAt: new Date().toISOString(),
        consentVersion: LEGAL_VERSION,
        parentPhone: normalizedPhone,
        parentPin
      }, { strict: true });

      setParentContactInfo(normalizedPhone, parentPin, learnerName.trim());

      trackEvent('save_progress_completed', {
        hasPhone: true,
        hasPin: true
      });

      completedRef.current = true;
      markOnboardingCompleted();

      const baseStudent: StudentProfile = {
        id: regRes.user.studentProfileId || `student-${Date.now()}`,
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
      if (firstQuest && mergedProfile.completedMissionIds.includes(firstQuest.id)) {
        mergedProfile.badges = Array.from(new Set([...(mergedProfile.badges || []), 'badge-seedling-starter']));
      }

      // Celebrate onboarding completion respecting grade personality
      triggerGradeCelebration(gradeNum, reducedMotion);

      onCompleteOnboarding(regRes.user, mergedProfile);
    } catch (err: any) {
      console.warn('[ParentSave] Registration failed:', err);
      const msg = String(err?.message || '');
      const alreadyExists = /already exists/i.test(msg);
      const rateLimited = /too many|429/i.test(msg);
      const validationError = /valid parent phone|4 digits|required|consent/i.test(msg);
      setParentStepError(
        alreadyExists
          ? (language === 'sw'
              ? 'Nambari hii tayari ina akaunti. Tafadhali ingia badala yake.'
              : 'This phone number already has an account. Please log in instead.')
          : rateLimited
          ? (language === 'sw'
              ? 'Majaribio mengi sana. Tafadhali subiri dakika moja kisha ujaribu tena.'
              : 'Too many attempts. Please wait a minute and try again.')
          : validationError
          ? msg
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
    if (firstQuest && merged.completedMissionIds.includes(firstQuest.id)) {
      merged.badges = Array.from(new Set([...(merged.badges || []), 'badge-seedling-starter']));
    }

    triggerGradeCelebration(gradeNum, reducedMotion);
    onCompleteOnboarding(guestUser, merged);
  };

  // Back button navigation
  const handleBack = () => {
    sound.playClick();
    setStepDirection(-1);
    if (currentStep === 'PARENT_STEP' && parentSubStep !== 'PHONE') {
      setParentStepError(null);
      setParentPin('');
      setParentPinConfirm('');
      setParentSubStep(parentSubStep === 'CONSENT' ? 'PIN' : 'PHONE');
      return;
    }

    resetTransientStepState();
    const prev = getPrevStepId(currentStep);
    if (prev) {
      goToStep(prev);
    }
  };

  // Calculate step progress percentage based on enabled steps
  const progressIndex = enabledSteps.findIndex(s => s.id === currentStep);
  const maxStepIndex = Math.max(1, enabledSteps.length - 2);
  const progressPercent = Math.min(100, Math.round((Math.max(0, progressIndex) / maxStepIndex) * 100));

  // If in FIRST_LESSON step and this grade has a published quest, render DuolingoLessonModal full screen
  if (currentStep === 'FIRST_LESSON' && firstQuest) {
    return (
      <FirstLessonStep
        missionId={firstQuest.id}
        gradeId={selectedGradeId}
        learnerName={learnerName}
        language={activeLang}
        onClose={handleFirstLessonClose}
        onCompleted={handleFirstLessonCompleted}
      />
    );
  }

  return (
    <div className="w-full min-h-screen bg-background text-foreground flex flex-col items-center justify-center md:py-8 md:px-6 select-none safe-area-pt safe-area-pb transition-colors duration-400">
      <div
        className={`w-full max-w-[720px] mx-auto min-h-screen md:min-h-[680px] flex flex-col justify-between p-4 sm:p-6 transition-all ${styles.shellCard}`}
      >
        {/* Immersive Circular Color Wipe Ripple on Grade Selection */}
        <CircularColorWipe
          active={Boolean(wipeState?.active)}
          x={wipeState?.x ?? 0}
          y={wipeState?.y ?? 0}
          color={wipeState?.color ?? '#5B3FD9'}
          onComplete={() => setWipeState(null)}
        />

        {/* Chapter 1 Corner Language Switch (EN / SW) */}
        {(currentStep === 'WELCOME' || currentStep === 'GRADE') && (
          <div className="flex justify-end pb-1">
            <button
              type="button"
              onClick={handleToggleChapter1Lang}
              aria-label={activeLang === 'sw' ? 'Switch to English' : 'Badili kwenda Kiswahili'}
              className="min-h-[44px] px-3 py-1.5 rounded-full bg-surface border-2 border-line text-xs font-extrabold text-foreground cursor-pointer"
            >
              {activeLang === 'sw' ? 'Kiswahili · Switch to EN' : 'English · Badili SW'}
            </button>
          </div>
        )}

        {/* 1. Grade-Tailored Header with Back and Progress */}
        <GradeOnboardingHeader
          currentStep={currentStep}
          grade={gradeNum}
          progressPercent={progressPercent}
          onBack={handleBack}
          onSkip={handleSkipCurrentStep}
          onChangeGrade={handleChangeGrade}
          language={activeLang}
        />

        {/* 2. Main Step Screen Container */}
        <main className="flex-1 flex flex-col justify-center py-2">
          <AnimatePresence mode="wait" custom={stepDirection}>
            {currentStep === 'WELCOME' && (
              <WelcomeStep
                gradeNum={gradeNum}
                buddyAccessory={buddyAccessory}
                language={activeLang}
                reducedMotion={reducedMotion}
                onStart={handleStart}
                onOpenLogin={onOpenLogin}
              />
            )}

            {currentStep === 'GRADE' && (
              <GradeStep
                gradeNum={gradeNum}
                styles={styles}
                grades={GRADES}
                selectedGradeId={selectedGradeId}
                language={activeLang}
                onSelectGrade={handleSelectGrade}
              />
            )}

            {currentStep === 'NAME' && (
              <NameStep
                gradeNum={gradeNum}
                styles={styles}
                learnerName={learnerName}
                buddyAccessory={buddyAccessory}
                language={activeLang}
                onChangeName={setLearnerName}
                onChangeAccessory={handleChangeAccessory}
                onConfirmName={handleConfirmName}
                onSkipName={handleSkipName}
              />
            )}

            {currentStep === 'INTERESTS' && (
              <InterestsStep
                gradeNum={gradeNum}
                gradeId={selectedGradeId}
                styles={styles}
                buddyAccessory={buddyAccessory}
                selectedInterests={selectedInterests}
                learningPreference={learningPreference}
                language={activeLang}
                onSelectLearningPreference={handleSelectLearningPreference}
                onSelectInterest={handleSelectInterest}
              />
            )}

            {currentStep === 'LEVEL_CHECK' && (
              <LevelCheckStep
                gradeNum={gradeNum}
                gradeId={selectedGradeId}
                styles={styles}
                buddyAccessory={buddyAccessory}
                language={activeLang}
                placementQuestions={placementQuestions}
                currentQIndex={currentQIndex}
                selectedOption={selectedOption}
                isAnswerChecked={isAnswerChecked}
                isCheckingAnswer={isCheckingAnswer}
                isOptionCorrect={isOptionCorrect}
                checkedFeedback={checkedFeedback}
                onSelectOption={handleSelectLevelOption}
                onCheckAnswer={handleCheckLevelAnswer}
                onNextQuestion={handleNextLevelQuestion}
              />
            )}

            {currentStep === 'DAILY_GOAL' && (
              <DailyGoalStep
                gradeNum={gradeNum}
                gradeId={selectedGradeId}
                styles={styles}
                selectedGoal={selectedGoal}
                language={activeLang}
                onChangeGoal={setSelectedGoal}
                onSelectGoal={handleSelectGoal}
              />
            )}

            {currentStep === 'SAVE_PROGRESS' && (
              <SaveProgressStep
                gradeNum={gradeNum}
                styles={styles}
                buddyAccessory={buddyAccessory}
                language={activeLang}
                onAcceptSave={handleAcceptSaveProgress}
                onSkipSave={handleSkipSaveProgress}
                onNavigateLegal={onNavigateLegal}
              />
            )}

            {currentStep === 'PARENT_STEP' && (
              <ParentGate
                language={activeLang}
                onCancel={() => goToStep('SAVE_PROGRESS')}
                actionDescription={
                  activeLang === 'sw' ? 'kuhifadhi maendeleo ya mwanao' : "save your child's progress"
                }
              >
                <ParentStep
                  language={activeLang}
                  parentSubStep={parentSubStep}
                  parentStepError={parentStepError}
                  learnerName={learnerName}
                  parentPhone={parentPhone}
                  isConfirmingPin={isConfirmingPin}
                  activePin={activePin}
                  pinLength={PIN_LENGTH}
                  isSubmitting={isSubmitting}
                  onChangeLearnerName={setLearnerName}
                  onChangeParentPhone={setParentPhone}
                  onPhoneContinue={handleParentPhoneContinue}
                  onPinDigit={handlePinDigit}
                  onPinBackspace={handlePinBackspace}
                  onParentSave={handleParentSave}
                  onFinishAsGuest={finishOnboardingAsGuest}
                  onNavigateLegal={onNavigateLegal}
                />
              </ParentGate>
            )}
          </AnimatePresence>
        </main>

        {/* 3. Footer Privacy Note */}
        <footer className={`pt-3 text-center border-t ${styles.footerBorder}`}>
          <div className={`flex items-center justify-center gap-3 text-[11px] font-semibold ${styles.footerText}`}>
            <span>Jifuno CBC © 2026</span>
            {onNavigateLegal && (
              <>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => onNavigateLegal('privacy')}
                  className={`underline cursor-pointer min-h-[30px] ${styles.footerLinkHover}`}
                >
                  Privacy
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => onNavigateLegal('terms')}
                  className={`underline cursor-pointer min-h-[30px] ${styles.footerLinkHover}`}
                >
                  Terms
                </button>
              </>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
