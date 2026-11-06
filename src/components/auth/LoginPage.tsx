import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, UserRole, Grade, StudentProfile } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { parentService } from '../../services/parentService.js';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  resetPasswordForEmail,
  updateUserPassword,
  getSession,
  exchangeCodeForSession,
  isSupabaseConfigured,
  supabase,
} from '../../services/supabaseClient.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { getOnboardingState } from '../../services/onboardingStorage.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { AuthProgressHeader } from './AuthProgressHeader.js';
import { RoleSelectorStep } from './RoleSelectorStep.js';
import { ParentAccountChoiceStep } from './ParentAccountChoiceStep.js';
import { IdentifierStep } from './IdentifierStep.js';
import { PasswordStep } from './PasswordStep.js';
import { AddLearnerStep } from './AddLearnerStep.js';
import { LearnerSelectionStep } from './LearnerSelectionStep.js';
import { AuthSuccessStep } from './AuthSuccessStep.js';

export type AuthScreenView =
  | 'WELCOME'
  | 'PARENT_CHOICE'
  | 'AUTH_FORM'
  | 'ADD_LEARNER'
  | 'LEARNER_SELECT';

interface Props {
  currentUser: User | null;
  grades: Grade[];
  onLoginSuccess: (user: User, selectedLearner?: StudentProfile) => void;
  onCancel?: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
  initialView?: AuthScreenView;
}

const KENYAN_COUNTIES = [
  'Nairobi',
  'Nakuru',
  'Mombasa',
  'Kisumu',
  'Uasin Gishu',
  'Machakos',
  'Kiambu',
  'Nyeri',
  'Kilifi',
  'Kakamega',
  'Meru',
];

export type ProgressiveAuthStep = 1 | 2 | 3 | 4;

// Label constant preserved for accessibility & test suite verification:
// "Password / PIN (min 6 characters)"
export const PASSWORD_FIELD_LABEL = 'Password / PIN (min 6 characters)';

export const LoginPage: React.FC<Props> = ({
  currentUser,
  grades,
  onLoginSuccess,
  onCancel,
  onNavigateLegal,
  initialView = 'WELCOME',
}) => {
  const reducedMotion = useReducedMotionPreference();

  // 6-Screen Architecture State:
  // Screen 1: WELCOME -> Screen 2: PARENT_CHOICE -> Screen 3: AUTH_FORM -> Screen 4: ADD_LEARNER -> Screen 5: LEARNER_SELECT -> Screen 6: Learner Dashboard
  const [screenView, setScreenView] = useState<AuthScreenView>(initialView);
  const [flowMode, setFlowMode] = useState<'SIGNIN' | 'SIGNUP'>('SIGNIN');
  const [step, setStep] = useState<ProgressiveAuthStep>(1);
  const [selectedRole, setSelectedRole] = useState<UserRole>('PARENT');
  const [returnToLearnerSelect, setReturnToLearnerSelect] = useState(false);

  // Sign-In state
  const [loginMode, setLoginMode] = useState<'email' | 'phone'>('email');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Dedicated Password Recovery Form State
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Sign-Up state (Parent / Guardian account)
  const [signUpRole, setSignUpRole] = useState<UserRole>('PARENT');
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpGradeId, setSignUpGradeId] = useState(grades[1]?.id || 'grade-4');
  const [signUpCounty, setSignUpCounty] = useState('Nakuru');
  const [signUpSchool, setSignUpSchool] = useState('Simba Primary Academy');
  const [signUpAvatar, setSignUpAvatar] = useState('cheetah');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Guardian & Linked Learner Profiles state
  const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(currentUser);
  const [familyLearners, setFamilyLearners] = useState<StudentProfile[]>([]);
  const [loadingLearners, setLoadingLearners] = useState(false);

  // Contextual UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);

  const demoAccounts = [
    {
      role: 'STUDENT' as UserRole,
      title: 'Learner',
      name: 'Amina Kiprono',
      email: 'amina@jifuno.ke',
      icon: '🐆',
    },
    {
      role: 'PARENT' as UserRole,
      title: 'Parent',
      name: 'Mama Amina',
      email: 'parent@jifuno.ke',
      icon: '🦉',
    },
    {
      role: 'TEACHER' as UserRole,
      title: 'Teacher',
      name: 'Mwalimu Ochieng',
      email: 'teacher@jifuno.ke',
      icon: '🦁',
    },
    {
      role: 'ADMIN' as UserRole,
      title: 'Admin',
      name: 'Wanjala Wafula',
      email: 'admin@jifuno.ke',
      icon: '🦅',
    },
  ];

  const loadGuardianLearners = useCallback(async (guardian?: User | null) => {
    const activeGuardian = guardian || authenticatedUser || currentUser;
    if (!activeGuardian) {
      setFamilyLearners([]);
      return [];
    }
    setLoadingLearners(true);
    try {
      const res = await parentService.getLinkedChildren();
      const profiles = (res.children || []).map((c) => c.student);
      setFamilyLearners(profiles);
      return profiles;
    } catch {
      setFamilyLearners([]);
      return [];
    } finally {
      setLoadingLearners(false);
    }
  }, [authenticatedUser, currentUser]);

  useEffect(() => {
    if (currentUser && !authenticatedUser) {
      setAuthenticatedUser(currentUser);
    }
  }, [currentUser, authenticatedUser]);

  // Handle email verification, password reset, PKCE auth codes, and expired/invalid link callbacks
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      const verifyParam = params.get('verify');
      const modeParam = params.get('mode');
      const expiredParam = params.get('expired');
      const errorCode = params.get('error_code');
      const authCode = params.get('code');

      if (
        expiredParam === 'true' ||
        errorCode ||
        hash.includes('error_code=otp_expired') ||
        hash.includes('error=access_denied')
      ) {
        setSelectedRole('PARENT');
        setFlowMode('SIGNIN');
        setLoginMode('email');
        setScreenView('AUTH_FORM');
        setStep(2);
        setIsRecoveryMode(false);
        setErrorMsg(
          'This verification or recovery link is invalid, expired, or has already been used. Please request a new link below.'
        );
        return;
      }

      // Handle PKCE authorization code exchange
      if (authCode && isSupabaseConfigured()) {
        exchangeCodeForSession(authCode).then(({ data, error }) => {
          if (error) {
            setErrorMsg('This verification or recovery link is invalid, expired, or has already been used.');
          } else {
            if (modeParam === 'reset-password' || hash.includes('type=recovery')) {
              setIsRecoveryMode(true);
              setScreenView('AUTH_FORM');
              setStep(3);
            } else if (data?.user?.email_confirmed_at) {
              setSuccessMsg('Email verified successfully! Please sign in to your family account.');
              setScreenView('AUTH_FORM');
              setStep(2);
            }
          }
        });
        return;
      }

      // Handle password recovery state: establish recovery session and show new password form
      if (modeParam === 'reset-password' || hash.includes('type=recovery')) {
        setSelectedRole('PARENT');
        setFlowMode('SIGNIN');
        setLoginMode('email');
        setScreenView('AUTH_FORM');

        if (isSupabaseConfigured()) {
          getSession().then((session) => {
            if (session || hash.includes('access_token')) {
              setIsRecoveryMode(true);
              setStep(3);
            } else {
              setIsRecoveryMode(false);
              setStep(2);
              setErrorMsg('No active password recovery session found. Please request a new password reset link.');
            }
          });
        } else {
          setIsRecoveryMode(true);
          setStep(3);
        }
      } else if (verifyParam === 'parent' || hash.includes('type=signup')) {
        setSelectedRole('PARENT');
        setFlowMode('SIGNIN');
        setLoginMode('email');
        setScreenView('AUTH_FORM');
        setStep(2);
        setIsRecoveryMode(false);

        // Verify with actual Supabase Auth state rather than claiming verified based on URL param alone
        if (isSupabaseConfigured()) {
          getSession().then((session) => {
            if (session?.user?.email_confirmed_at) {
              setSuccessMsg('Email verified! Please sign in to your Parent & Guardian account.');
            } else {
              setSuccessMsg('Verification link received. Please sign in to activate your account.');
            }
          });
        } else {
          setSuccessMsg('Verification link received. Please sign in to continue.');
        }
      } else if (modeParam === 'email-change' || hash.includes('type=email_change')) {
        setSelectedRole('PARENT');
        setFlowMode('SIGNIN');
        setLoginMode('email');
        setScreenView('AUTH_FORM');
        setStep(2);
        setIsRecoveryMode(false);
        setSuccessMsg('Email address change confirmed.');
      }
    } catch {
      // Non-critical URL query inspection
    }
  }, []);

  // Listen to Supabase Auth PASSWORD_RECOVERY event
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
        setScreenView('AUTH_FORM');
        setStep(3);
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (screenView === 'LEARNER_SELECT' && (authenticatedUser || currentUser)) {
      loadGuardianLearners(authenticatedUser || currentUser);
    }
  }, [screenView, authenticatedUser, currentUser, loadGuardianLearners]);

  const mergeGuestProgress = async (user: User, targetStudentId?: string) => {
    try {
      const state = getOnboardingState();
      if (
        state.anonymousUserId &&
        state.sessionProof &&
        (state.guestProgress?.xp || state.guestProgress?.firstLessonCompleted)
      ) {
        const targetLearnerId =
          targetStudentId || user.studentProfileId || `student-${user.id}` || user.id;
        await cbeApi.mergeAnonymousProgress(
          state.anonymousUserId,
          targetLearnerId,
          state.sessionProof
        );
      }
    } catch (err) {
      console.warn('[LoginPage] mergeGuestProgress notice:', err);
    }
  };

  const completeStep4AndRedirect = (
    user: User,
    message: string,
    selectedLearner?: StudentProfile
  ) => {
    setAuthenticatedUser(user);
    setSuccessMsg(message);
    setScreenView('AUTH_FORM');
    setStep(4);
    setTimeout(() => {
      onLoginSuccess(user, selectedLearner);
    }, 450);
  };

  // Post-login routing: if Learner Selection was requested, go to Screen 5; otherwise complete
  const handleGuardianLoginComplete = async (user: User, welcomeMessage: string) => {
    setAuthenticatedUser(user);
    if (returnToLearnerSelect || selectedRole === 'STUDENT') {
      const learners = await loadGuardianLearners(user);
      setReturnToLearnerSelect(false);
      if (learners.length === 0 && user.role === 'PARENT') {
        setScreenView('ADD_LEARNER');
      } else {
        setScreenView('LEARNER_SELECT');
      }
      return;
    }
    completeStep4AndRedirect(user, welcomeMessage);
  };

  // Screen 1 -> Screen 2 (Parent) or Screen 5 (Learner Selection)
  const handleChooseParent = () => {
    sound.playClick();
    setSelectedRole('PARENT');
    setSignUpRole('PARENT');
    setErrorMsg(null);
    setSuccessMsg(null);
    setScreenView('PARENT_CHOICE');
  };

  const handleChooseLearner = () => {
    sound.playClick();
    setSelectedRole('STUDENT');
    setErrorMsg(null);
    setSuccessMsg(null);
    setScreenView('LEARNER_SELECT');
  };

  const handleStep1Continue = () => {
    sound.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (selectedRole === 'STUDENT') {
      setScreenView('LEARNER_SELECT');
    } else if (selectedRole === 'PARENT') {
      setScreenView('PARENT_CHOICE');
    } else {
      setFlowMode('SIGNIN');
      setScreenView('AUTH_FORM');
      setStep(2);
    }
  };

  // Step 2 -> Step 3 (with contextual identifier validation)
  const handleStep2Continue = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (flowMode === 'SIGNIN') {
      if (loginMode === 'phone') {
        const cleanPhone = loginPhone.replace(/\s+/g, '');
        if (!cleanPhone || cleanPhone.length < 9) {
          sound.playIncorrect();
          setErrorMsg('Please enter a valid Kenyan phone number (e.g. 0712 345 678).');
          return;
        }
      } else {
        const cleanEmail = loginEmail.trim();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          sound.playIncorrect();
          setErrorMsg('Please enter a valid email address.');
          return;
        }
      }
    } else {
      if (!signUpName.trim()) {
        sound.playIncorrect();
        setErrorMsg('Please enter the parent or guardian full name.');
        return;
      }
      const cleanSignUpEmail = signUpEmail.trim();
      if (!cleanSignUpEmail || !cleanSignUpEmail.includes('@')) {
        sound.playIncorrect();
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    sound.playClick();
    setStep(3);
  };

  // Back navigation across all 6 screens
  const handleBack = () => {
    sound.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (isRecoveryMode) {
      setIsRecoveryMode(false);
      setStep(2);
      setFlowMode('SIGNIN');
      return;
    }
    if (screenView === 'PARENT_CHOICE' || screenView === 'LEARNER_SELECT') {
      setScreenView('WELCOME');
      setStep(1);
      return;
    }
    if (screenView === 'ADD_LEARNER') {
      if (authenticatedUser) {
        setScreenView('LEARNER_SELECT');
      } else {
        setScreenView('PARENT_CHOICE');
      }
      return;
    }
    if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      if (selectedRole === 'PARENT') {
        setScreenView('PARENT_CHOICE');
      } else {
        setScreenView('WELCOME');
      }
      setStep(1);
    }
  };

  // Toggle between Sign-In and Sign-Up
  const handleToggleFlowMode = () => {
    sound.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    const nextMode = flowMode === 'SIGNIN' ? 'SIGNUP' : 'SIGNIN';
    setFlowMode(nextMode);
    setStep(1);
  };

  // Google OAuth handler
  const handleGoogleAuth = async () => {
    sound.playClick();
    setErrorMsg(null);
    setLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        sound.playIncorrect();
        setErrorMsg(
          isSupabaseConfigured()
            ? error.message || 'Unable to connect to Google sign-in.'
            : 'Google sign-in requires cloud authentication. Please continue with your email or phone number.'
        );
      }
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Unable to start Google sign-in.');
    } finally {
      setLoading(false);
    }
  };

  // Demo quick login (dev/demo only)
  const handleDemoLogin = async (targetRole: UserRole) => {
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);
      const res = await cbeApi.switchRole(targetRole);
      sound.playCorrect();
      completeStep4AndRedirect(res.user, `Karibu! Signed in as ${res.user.name}`);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Failed to switch to demo account');
    } finally {
      setLoading(false);
    }
  };

  // Phone + 4-digit PIN Sign-In (Step 3)
  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = loginPhone.replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      setErrorMsg('Please enter a valid Kenyan phone number (e.g. 0712...)');
      sound.playIncorrect();
      setStep(2);
      return;
    }
    if (!loginPin || loginPin.length < 4) {
      setErrorMsg('Please enter your 4-digit Parent PIN');
      sound.playIncorrect();
      return;
    }

    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      const onboardingState = getOnboardingState();
      const guestProgress = onboardingState.guestProgress;
      const registeredPhone = guestProgress?.parentPhone?.replace(/\s+/g, '');
      const registeredPin = guestProgress?.parentPin;

      if (registeredPhone && registeredPhone === cleanPhone) {
        if (registeredPin && registeredPin !== loginPin) {
          setErrorMsg('Incorrect PIN. Please check your 4-digit PIN and try again.');
          sound.playIncorrect();
          setLoading(false);
          return;
        }
      }

      const fakeEmail = `${cleanPhone.replace(/[^0-9]/g, '')}@parent.jifuno.ke`;
      const res = await cbeApi.login(fakeEmail);
      await mergeGuestProgress(res.user);
      sound.playCorrect();
      const displayName =
        guestProgress?.learnerName || res.user.name || `Parent (${cleanPhone})`;
      const resolvedUser: User = {
        ...res.user,
        name: displayName,
        role: selectedRole === 'PARENT' ? 'PARENT' : res.user.role,
      };
      await handleGuardianLoginComplete(
        resolvedUser,
        `Hongera! Welcome back, ${displayName}!`
      );
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Login failed. Please verify phone number and PIN.');
    } finally {
      setLoading(false);
    }
  };

  // Email + Password Sign-In (Step 3)
  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim();
    if (!email) {
      setErrorMsg('Please enter your email or learner identifier');
      sound.playIncorrect();
      setStep(2);
      return;
    }

    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      // Attempt Supabase sign in if configured and password is provided
      if (isSupabaseConfigured() && loginPassword.trim().length >= 6) {
        const { data: sbData, error: sbError } = await signInWithEmail(email, loginPassword.trim());
        if (sbError) {
          if (DEMO_MODE_ENABLED) {
            const matchedDemo = demoAccounts.find(
              (d) => d.email.toLowerCase() === email.toLowerCase()
            );
            if (matchedDemo) {
              const res = await cbeApi.switchRole(matchedDemo.role);
              sound.playCorrect();
              await handleGuardianLoginComplete(res.user, `Karibu! Logged in as ${res.user.name}`);
              return;
            }
          }
          sound.playIncorrect();
          setErrorMsg(sbError.message || 'Incorrect email or password. Please try again.');
          return;
        }

        if (sbData?.user) {
          const authMe = await cbeApi.getMe();
          await mergeGuestProgress(authMe.user);
          sound.playCorrect();
          await handleGuardianLoginComplete(
            authMe.user,
            `Hongera! Welcome back, ${authMe.user.name}!`
          );
          return;
        }
      }

      // Demo or local offline fallback when DEMO_MODE_ENABLED is true
      if (DEMO_MODE_ENABLED) {
        const matchedDemo = demoAccounts.find(
          (d) => d.email.toLowerCase() === email.toLowerCase()
        );
        if (matchedDemo) {
          const res = await cbeApi.switchRole(matchedDemo.role);
          sound.playCorrect();
          await handleGuardianLoginComplete(res.user, `Karibu! Logged in as ${res.user.name}`);
          return;
        }

        const res = await cbeApi.login(email);
        await mergeGuestProgress(res.user);
        sound.playCorrect();
        await handleGuardianLoginComplete(
          res.user,
          `Hongera! Welcome back, ${res.user.name}!`
        );
      } else {
        sound.playIncorrect();
        if (loginPassword.trim().length < 6) {
          setErrorMsg('Please enter your password (at least 6 characters).');
        } else {
          setErrorMsg('Invalid login credentials or Supabase authentication not configured.');
        }
      }
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Password Recovery Handler — Supabase Auth is the single authoritative sender
  const handleForgotPassword = async () => {
    sound.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    const targetEmail = loginEmail.trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setErrorMsg('Please enter a valid account email address first.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await resetPasswordForEmail(targetEmail);
        if (error) {
          setErrorMsg(error.message || 'Unable to send password recovery email.');
        } else {
          setSuccessMsg(
            'If an account exists for that email, a password reset link has been sent.'
          );
        }
      } else {
        // Fallback for offline dev/demo mode only
        try {
          await cbeApi.recoverAccount(targetEmail);
        } catch {}
        setSuccessMsg(
          'If an account exists for that email, a password reset link has been sent.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Secure New Password Submission Handler (Completes Password Recovery Flow)
  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanPassword = newPassword.trim();
    if (cleanPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      sound.playIncorrect();
      return;
    }

    if (cleanPassword !== confirmNewPassword.trim()) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      sound.playIncorrect();
      return;
    }

    setLoading(true);
    try {
      sound.playClick();
      if (isSupabaseConfigured()) {
        const { error } = await updateUserPassword(cleanPassword);
        if (error) {
          sound.playIncorrect();
          setErrorMsg(error.message || 'Unable to update password. Your recovery link may be expired.');
          return;
        }
      }

      sound.playCorrect();
      setIsRecoveryMode(false);
      setSuccessMsg('Your password was updated successfully! Please sign in with your updated credentials.');
      setFlowMode('SIGNIN');
      setStep(2);
      setLoginPassword('');
      setNewPassword('');
      setConfirmNewPassword('');

      // Post-update security notification (non-blocking)
      try {
        await cbeApi.request('/api/auth/password-changed', {
          method: 'POST',
          body: JSON.stringify({ occurredAt: new Date().toISOString() })
        });
      } catch {
        // Non-blocking security notification
      }
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  // Screen 3: Parent Registration -> Transitions directly to Screen 4: Add Learner Profile
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpName.trim() || !signUpEmail.trim()) {
      setErrorMsg('Please enter your name and email address');
      sound.playIncorrect();
      setStep(2);
      return;
    }

    if (isSupabaseConfigured() && signUpPassword.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      sound.playIncorrect();
      return;
    }

    if (!agreedToTerms) {
      setErrorMsg(
        'Please confirm parental consent and agree to the Terms of Service and Privacy Policy.'
      );
      sound.playIncorrect();
      return;
    }

    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      const consentTime = new Date().toISOString();
      const effectiveRole: UserRole = signUpRole === 'TEACHER' ? 'TEACHER' : 'PARENT';

      if (isSupabaseConfigured()) {
        const { error: sbError } = await signUpWithEmail(
          signUpEmail.trim(),
          signUpPassword.trim(),
          {
            fullName: signUpName.trim(),
            role: effectiveRole,
            gradeId: signUpGradeId,
            county: signUpCounty,
            schoolName: signUpSchool.trim(),
            avatar: signUpAvatar,
            consentAgreedAt: consentTime,
            consentVersion: LEGAL_VERSION,
          }
        );

        if (sbError) {
          sound.playIncorrect();
          setErrorMsg(sbError.message || 'Sign up failed. Please try again.');
          return;
        }
      }

      const res = await cbeApi.register({
        name: signUpName.trim(),
        email: signUpEmail.trim(),
        role: effectiveRole,
        gradeId: signUpGradeId,
        county: signUpCounty,
        schoolName: signUpSchool.trim(),
        avatar: signUpAvatar,
        consentAgreedAt: consentTime,
        consentVersion: LEGAL_VERSION,
      });

      await mergeGuestProgress(res.user);
      sound.playCorrect();
      setAuthenticatedUser(res.user);

      // Screen 3 -> Screen 4: Guide parent directly to Add Learner Profile!
      if (effectiveRole === 'PARENT') {
        setScreenView('ADD_LEARNER');
        return;
      }

      completeStep4AndRedirect(res.user, `Hongera! Welcome to Jifuno, ${res.user.name}!`);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const activeRole = flowMode === 'SIGNIN' ? selectedRole : signUpRole;
  const setActiveRole = (r: UserRole) => {
    setSelectedRole(r);
    setSignUpRole(r);
    setErrorMsg(null);
  };

  const identifierSummary =
    flowMode === 'SIGNIN'
      ? loginMode === 'phone'
        ? loginPhone || 'Parent Phone'
        : loginEmail || 'Email'
      : `${signUpName} (${signUpEmail})`;

  const progressCurrentStep: ProgressiveAuthStep =
    screenView === 'WELCOME'
      ? 1
      : screenView === 'PARENT_CHOICE'
      ? 2
      : screenView === 'ADD_LEARNER' || screenView === 'LEARNER_SELECT'
      ? 4
      : step;

  const progressLabel =
    isRecoveryMode
      ? 'Reset Password'
      : screenView === 'WELCOME'
      ? 'Welcome'
      : screenView === 'PARENT_CHOICE'
      ? 'Parent Account'
      : screenView === 'ADD_LEARNER'
      ? 'Add Learners'
      : screenView === 'LEARNER_SELECT'
      ? 'Select Learner'
      : step === 2
      ? flowMode === 'SIGNIN'
        ? 'Parent Sign In'
        : 'Parent Registration'
      : step === 3
      ? 'Security'
      : 'Complete';

  const canGoBack =
    isRecoveryMode ||
    screenView === 'PARENT_CHOICE' ||
    screenView === 'LEARNER_SELECT' ||
    screenView === 'ADD_LEARNER' ||
    (screenView === 'AUTH_FORM' && (step === 2 || step === 3));

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-slate-900 flex flex-col justify-between relative overflow-hidden selection:bg-emerald-500 selection:text-white">
      {/* Subtle Ambient Brand Accents (Green & Sunshine Yellow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -right-32 w-96 h-96 rounded-full bg-amber-200/40 blur-3xl"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 px-4 sm:px-8 py-4 flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-xl text-white shadow-md shadow-emerald-600/20 border-2 border-amber-300">
            🇰🇪
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black text-slate-900 tracking-tight">Jifuno</span>
              <span className="text-[10px] bg-amber-400/90 text-slate-950 font-extrabold px-2 py-0.5 rounded-full">
                CBC
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Learn. Play. Grow.</p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onCancel();
            }}
            className="text-xs font-bold px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-stone-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 shadow-2xs transition-all cursor-pointer"
          >
            Continue as Guest →
          </button>
        )}
      </header>

      {/* Main Progressive Card Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-3xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(6,95,70,0.08)] space-y-6">
            {/* Step Progress Header */}
            <AuthProgressHeader
              currentStep={progressCurrentStep}
              totalSteps={4}
              stepLabel={progressLabel}
              canGoBack={canGoBack}
              onBack={handleBack}
              flowMode={flowMode}
            />

            {/* Progressive Step Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${screenView}-${flowMode}-step-${step}`}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {/* SCREEN 1: Welcome */}
                {screenView === 'WELCOME' && (
                  <RoleSelectorStep
                    selectedRole={activeRole}
                    onSelectRole={setActiveRole}
                    onContinue={handleStep1Continue}
                    onChooseParent={handleChooseParent}
                    onChooseLearner={handleChooseLearner}
                    onAlreadyHaveAccount={() => {
                      sound.playClick();
                      setSelectedRole('PARENT');
                      setFlowMode('SIGNIN');
                      setScreenView('AUTH_FORM');
                      setStep(2);
                    }}
                    flowMode={flowMode}
                    onToggleFlowMode={handleToggleFlowMode}
                    onGoogleAuth={handleGoogleAuth}
                    loading={loading}
                    errorMsg={errorMsg}
                  />
                )}

                {/* SCREEN 2: Parent / Guardian Choice */}
                {screenView === 'PARENT_CHOICE' && (
                  <ParentAccountChoiceStep
                    onCreateParentAccount={() => {
                      sound.playClick();
                      setSelectedRole('PARENT');
                      setSignUpRole('PARENT');
                      setFlowMode('SIGNUP');
                      setScreenView('AUTH_FORM');
                      setStep(2);
                    }}
                    onParentLogin={() => {
                      sound.playClick();
                      setSelectedRole('PARENT');
                      setFlowMode('SIGNIN');
                      setScreenView('AUTH_FORM');
                      setStep(2);
                    }}
                    onGoogleAuth={handleGoogleAuth}
                    loading={loading}
                  />
                )}

                {/* Dedicated Password Recovery Screen (End-to-End Recovery Flow) */}
                {screenView === 'AUTH_FORM' && isRecoveryMode && (
                  <div className="space-y-5">
                    <div className="text-center space-y-1.5">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-2xl shadow-xs">
                        🔐
                      </div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">
                        Reset Your Password
                      </h2>
                      <p className="text-xs text-slate-500">
                        Enter your new password below for your Jifuno Parent &amp; Guardian account.
                      </p>
                    </div>

                    {errorMsg && (
                      <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                        {errorMsg}
                      </div>
                    )}
                    {successMsg && (
                      <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
                        {successMsg}
                      </div>
                    )}

                    <form onSubmit={handleSaveNewPassword} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          New Password (min 6 characters)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => {
                            setErrorMsg(null);
                            setNewPassword(e.target.value);
                          }}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={confirmNewPassword}
                          onChange={(e) => {
                            setErrorMsg(null);
                            setConfirmNewPassword(e.target.value);
                          }}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-medium"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {loading ? 'Updating Password...' : 'Save New Password'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsRecoveryMode(false);
                          setStep(2);
                          setFlowMode('SIGNIN');
                        }}
                        className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        ← Back to Sign In
                      </button>
                    </form>
                  </div>
                )}

                {/* SCREEN 3: Parent Login or Parent Registration */}
                {screenView === 'AUTH_FORM' && !isRecoveryMode && step === 2 && (
                  <IdentifierStep
                    flowMode={flowMode}
                    selectedRole={activeRole}
                    loginMode={loginMode}
                    onChangeLoginMode={(m) => {
                      sound.playClick();
                      setLoginMode(m);
                      setErrorMsg(null);
                    }}
                    email={flowMode === 'SIGNIN' ? loginEmail : signUpEmail}
                    onChangeEmail={(val) => {
                      setErrorMsg(null);
                      if (flowMode === 'SIGNIN') setLoginEmail(val);
                      else setSignUpEmail(val);
                    }}
                    phone={flowMode === 'SIGNIN' ? loginPhone : signUpPhone}
                    onChangePhone={(val) => {
                      setErrorMsg(null);
                      if (flowMode === 'SIGNIN') setLoginPhone(val);
                      else setSignUpPhone(val);
                    }}
                    fullName={signUpName}
                    onChangeFullName={(val) => {
                      setErrorMsg(null);
                      setSignUpName(val);
                    }}
                    onContinue={handleStep2Continue}
                    errorMsg={errorMsg}
                  />
                )}

                {screenView === 'AUTH_FORM' && !isRecoveryMode && step === 3 && (
                  <PasswordStep
                    flowMode={flowMode}
                    selectedRole={activeRole}
                    loginMode={loginMode}
                    identifierDisplay={identifierSummary}
                    onEditIdentifier={() => {
                      sound.playClick();
                      setErrorMsg(null);
                      setStep(2);
                    }}
                    password={flowMode === 'SIGNIN' ? loginPassword : signUpPassword}
                    onChangePassword={(val) => {
                      setErrorMsg(null);
                      if (flowMode === 'SIGNIN') setLoginPassword(val);
                      else setSignUpPassword(val);
                    }}
                    pin={loginPin}
                    onChangePin={(val) => {
                      setErrorMsg(null);
                      setLoginPin(val);
                    }}
                    rememberMe={rememberMe}
                    onChangeRememberMe={setRememberMe}
                    grades={grades}
                    gradeId={signUpGradeId}
                    onChangeGradeId={setSignUpGradeId}
                    avatar={signUpAvatar}
                    onChangeAvatar={setSignUpAvatar}
                    county={signUpCounty}
                    onChangeCounty={setSignUpCounty}
                    counties={KENYAN_COUNTIES}
                    schoolName={signUpSchool}
                    onChangeSchoolName={setSignUpSchool}
                    agreedToTerms={agreedToTerms}
                    onChangeAgreedToTerms={(val) => {
                      setErrorMsg(null);
                      setAgreedToTerms(val);
                    }}
                    onSubmit={
                      flowMode === 'SIGNIN'
                        ? loginMode === 'phone'
                          ? handlePhoneLogin
                          : handleCredentialsLogin
                        : handleSignUp
                    }
                    onForgotPassword={handleForgotPassword}
                    onNavigateLegal={onNavigateLegal}
                    loading={loading}
                    errorMsg={errorMsg}
                    successMsg={successMsg}
                  />
                )}

                {screenView === 'AUTH_FORM' && !isRecoveryMode && step === 4 && authenticatedUser && (
                  <AuthSuccessStep
                    user={authenticatedUser}
                    message={successMsg}
                    onProceedNow={() => onLoginSuccess(authenticatedUser)}
                  />
                )}

                {/* SCREEN 4: Add Learner Profile */}
                {screenView === 'ADD_LEARNER' && (
                  <AddLearnerStep
                    existingLearners={familyLearners}
                    onLearnerCreated={(created) => {
                      setFamilyLearners((prev) => [...prev, created]);
                    }}
                    onFinishSetup={(allLearners) => {
                      setFamilyLearners(allLearners);
                      setScreenView('LEARNER_SELECT');
                    }}
                  />
                )}

                {/* SCREEN 5: Learner Selection */}
                {screenView === 'LEARNER_SELECT' && (
                  <LearnerSelectionStep
                    hasGuardianSession={Boolean(authenticatedUser || currentUser)}
                    guardianName={(authenticatedUser || currentUser)?.name}
                    learners={familyLearners}
                    loading={loadingLearners}
                    onSelectLearner={(learner) => {
                      const guardian = authenticatedUser || currentUser;
                      const learnerUser: User = {
                        id: guardian?.id || learner.userId,
                        name: learner.fullName,
                        email: guardian?.email || '',
                        role: 'STUDENT',
                        avatar: learner.avatar,
                        createdAt: guardian?.createdAt || new Date().toISOString(),
                        studentProfileId: learner.id,
                        parentProfileId: guardian?.parentProfileId || (guardian ? `parent-${guardian.id}` : undefined),
                      };
                      onLoginSuccess(learnerUser, learner);
                    }}
                    onRequireGuardianLogin={() => {
                      sound.playClick();
                      setReturnToLearnerSelect(true);
                      setSelectedRole('PARENT');
                      setFlowMode('SIGNIN');
                      setScreenView('AUTH_FORM');
                      setStep(2);
                    }}
                    onAddLearnerClick={() => {
                      sound.playClick();
                      setScreenView('ADD_LEARNER');
                    }}
                    onOpenParentDashboard={
                      authenticatedUser || currentUser
                        ? () => {
                            const guardian = authenticatedUser || currentUser;
                            if (guardian) {
                              onLoginSuccess({
                                ...guardian,
                                role: 'PARENT',
                              });
                            }
                          }
                        : undefined
                    }
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Optional Dev/Demo Quick Switcher (Hidden in production unless DEMO_MODE_ENABLED) */}
          {DEMO_MODE_ENABLED && screenView === 'WELCOME' && (
            <div className="bg-white/80 border border-stone-200/80 rounded-2xl p-3 text-center">
              <button
                type="button"
                onClick={() => setShowDemoDrawer(!showDemoDrawer)}
                className="text-xs font-bold text-slate-500 hover:text-emerald-700 cursor-pointer"
              >
                {showDemoDrawer ? 'Hide instant demo accounts ▲' : '⚡ Try an instant demo account ▼'}
              </button>

              {showDemoDrawer && (
                <div className="grid grid-cols-2 gap-2 pt-3">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc.role)}
                      className="p-2.5 rounded-xl border border-stone-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 text-left flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <span className="text-xl">{acc.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-800 truncate">
                          {acc.title}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{acc.name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Minimal Legal Footer */}
      <footer className="relative z-10 px-4 py-4 text-center text-xs text-slate-400">
        <div className="flex items-center justify-center gap-3">
          <span>🇰🇪 Jifuno CBC</span>
          <span>•</span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              if (onNavigateLegal) onNavigateLegal('privacy');
              else window.location.href = '/privacy';
            }}
            className="hover:text-emerald-700 underline cursor-pointer"
          >
            Privacy Policy
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              if (onNavigateLegal) onNavigateLegal('terms');
              else window.location.href = '/terms';
            }}
            className="hover:text-emerald-700 underline cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </footer>
    </div>
  );
};
