import React, { useState } from 'react';
import { User, UserRole, Grade } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  resetPasswordForEmail,
  isSupabaseConfigured,
} from '../../services/supabaseClient.js';
import { getOnboardingState } from '../../services/onboardingStorage.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { AuthProgressHeader } from './AuthProgressHeader.js';
import { RoleSelectorStep } from './RoleSelectorStep.js';
import { IdentifierStep } from './IdentifierStep.js';
import { PasswordStep } from './PasswordStep.js';
import { AuthSuccessStep } from './AuthSuccessStep.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  grades: Grade[];
  onAuthSuccess: (user: User) => void;
  onOpenLoginPage?: () => void;
  onLogout?: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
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

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  grades,
  onAuthSuccess,
  onOpenLoginPage,
  onLogout,
  onNavigateLegal,
}) => {
  const [flowMode, setFlowMode] = useState<'SIGNIN' | 'SIGNUP'>('SIGNIN');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [role, setRole] = useState<UserRole>('STUDENT');
  const [loginMode, setLoginMode] = useState<'email' | 'phone'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [gradeId, setGradeId] = useState(grades[1]?.id || 'grade-4');
  const [county, setCounty] = useState('Nakuru');
  const [schoolName, setSchoolName] = useState('Simba Primary Academy');
  const [selectedAvatar, setSelectedAvatar] = useState('cheetah');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const mergeGuestProgress = async (user: User) => {
    try {
      const state = getOnboardingState();
      if (
        state.anonymousUserId &&
        state.sessionProof &&
        (state.guestProgress?.xp || state.guestProgress?.firstLessonCompleted)
      ) {
        const targetLearnerId = user.studentProfileId || `student-${user.id}` || user.id;
        await cbeApi.mergeAnonymousProgress(
          state.anonymousUserId,
          targetLearnerId,
          state.sessionProof
        );
      }
    } catch (err) {
      console.warn('[AuthModal] mergeGuestProgress notice:', err);
    }
  };

  const handleQuickSwitch = async (targetRole: UserRole) => {
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);
      const res = await cbeApi.switchRole(targetRole);
      sound.playCorrect();
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to switch role');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Continue = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (flowMode === 'SIGNIN') {
      if (loginMode === 'phone') {
        const cleanPhone = phone.replace(/\s+/g, '');
        if (!cleanPhone || cleanPhone.length < 9) {
          setErrorMsg('Please enter a valid Kenyan phone number.');
          return;
        }
      } else if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid account email.');
        return;
      }
    } else {
      if (!name.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }
    sound.playClick();
    setStep(3);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg('Please enter name and email');
      setStep(2);
      return;
    }
    if (isSupabaseConfigured() && password.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      return;
    }
    if (!agreedToTerms) {
      setErrorMsg(
        'Please confirm parental consent and agree to the Terms of Service and Privacy Policy.'
      );
      return;
    }
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);
      const consentTime = new Date().toISOString();

      if (isSupabaseConfigured()) {
        const { error: sbError } = await signUpWithEmail(email.trim(), password.trim(), {
          fullName: name.trim(),
          role,
          gradeId,
          county,
          schoolName: schoolName.trim(),
          avatar: selectedAvatar,
          consentAgreedAt: consentTime,
          consentVersion: LEGAL_VERSION,
        });

        if (sbError) {
          setErrorMsg(sbError.message || 'Registration failed');
          return;
        }

        const res = await cbeApi.register({
          name: name.trim(),
          email: email.trim(),
          role,
          gradeId,
          county,
          schoolName: schoolName.trim(),
          avatar: selectedAvatar,
          consentAgreedAt: consentTime,
          consentVersion: LEGAL_VERSION,
        });

        await mergeGuestProgress(res.user);
        sound.playCorrect();
        setAuthenticatedUser(res.user);
        setStep(4);
        setTimeout(() => {
          onAuthSuccess(res.user);
          onClose();
        }, 400);
        return;
      }

      const res = await cbeApi.register({
        name: name.trim(),
        email: email.trim(),
        role,
        gradeId,
        county,
        schoolName: schoolName.trim(),
        avatar: selectedAvatar,
        consentAgreedAt: consentTime,
        consentVersion: LEGAL_VERSION,
      });
      await mergeGuestProgress(res.user);
      sound.playCorrect();
      setAuthenticatedUser(res.user);
      setStep(4);
      setTimeout(() => {
        onAuthSuccess(res.user);
        onClose();
      }, 400);
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginMode === 'phone') {
      const cleanPhone = phone.replace(/\s+/g, '');
      if (!cleanPhone || cleanPhone.length < 9 || pin.length < 4) {
        setErrorMsg('Please enter a valid phone number and 4-digit PIN.');
        return;
      }
      try {
        sound.playClick();
        setLoading(true);
        setErrorMsg(null);
        const fakeEmail = `${cleanPhone.replace(/[^0-9]/g, '')}@parent.jifuno.ke`;
        const res = await cbeApi.login(fakeEmail);
        await mergeGuestProgress(res.user);
        sound.playCorrect();
        setAuthenticatedUser(res.user);
        setStep(4);
        setTimeout(() => {
          onAuthSuccess(res.user);
          onClose();
        }, 400);
      } catch (err: any) {
        setErrorMsg(err.message || 'Login failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim()) {
      setErrorMsg('Please enter account email');
      setStep(2);
      return;
    }
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      if (isSupabaseConfigured() && password.trim().length >= 6) {
        const { data: sbData, error: sbError } = await signInWithEmail(email.trim(), password.trim());
        if (sbError) {
          setErrorMsg(sbError.message || 'Login failed. Please verify credentials.');
          return;
        }

        if (sbData?.user) {
          const authMe = await cbeApi.getMe();
          await mergeGuestProgress(authMe.user);
          sound.playCorrect();
          setAuthenticatedUser(authMe.user);
          setStep(4);
          setTimeout(() => {
            onAuthSuccess(authMe.user);
            onClose();
          }, 400);
          return;
        }
      }

      const res = await cbeApi.login(email.trim());
      await mergeGuestProgress(res.user);
      sound.playCorrect();
      setAuthenticatedUser(res.user);
      setStep(4);
      setTimeout(() => {
        onAuthSuccess(res.user);
        onClose();
      }, 400);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim()) {
      setErrorMsg('Please enter your email address first.');
      return;
    }
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await resetPasswordForEmail(email.trim());
        if (error) setErrorMsg(error.message || 'Unable to send reset email.');
        else setSuccessMsg('Password reset link sent if an account exists for that email.');
      } else {
        setSuccessMsg('Password recovery requested.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white text-slate-900 border border-stone-200 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5 my-6">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-base border border-amber-300">
              🇰🇪
            </span>
            <span className="text-sm font-black text-slate-900">Jifuno Account</span>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close modal"
            className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <AuthProgressHeader
          currentStep={step}
          totalSteps={4}
          canGoBack={step === 2 || step === 3}
          onBack={() => {
            sound.playClick();
            setErrorMsg(null);
            setStep(step === 3 ? 2 : 1);
          }}
          flowMode={flowMode}
        />

        {step === 1 && (
          <RoleSelectorStep
            selectedRole={role}
            onSelectRole={setRole}
            onContinue={() => {
              sound.playClick();
              setErrorMsg(null);
              setStep(2);
            }}
            flowMode={flowMode}
            onToggleFlowMode={() => {
              sound.playClick();
              setErrorMsg(null);
              setFlowMode(flowMode === 'SIGNIN' ? 'SIGNUP' : 'SIGNIN');
            }}
            onGoogleAuth={async () => {
              const { error } = await signInWithGoogle();
              if (error) setErrorMsg(error.message);
            }}
            loading={loading}
            errorMsg={errorMsg}
          />
        )}

        {step === 2 && (
          <IdentifierStep
            flowMode={flowMode}
            selectedRole={role}
            loginMode={loginMode}
            onChangeLoginMode={setLoginMode}
            email={email}
            onChangeEmail={(v) => {
              setErrorMsg(null);
              setEmail(v);
            }}
            phone={phone}
            onChangePhone={(v) => {
              setErrorMsg(null);
              setPhone(v);
            }}
            fullName={name}
            onChangeFullName={(v) => {
              setErrorMsg(null);
              setName(v);
            }}
            onContinue={handleStep2Continue}
            errorMsg={errorMsg}
          />
        )}

        {step === 3 && (
          <PasswordStep
            flowMode={flowMode}
            selectedRole={role}
            loginMode={loginMode}
            identifierDisplay={
              flowMode === 'SIGNIN'
                ? loginMode === 'phone'
                  ? phone
                  : email
                : `${name} (${email})`
            }
            onEditIdentifier={() => setStep(2)}
            password={password}
            onChangePassword={(v) => {
              setErrorMsg(null);
              setPassword(v);
            }}
            pin={pin}
            onChangePin={(v) => {
              setErrorMsg(null);
              setPin(v);
            }}
            rememberMe={rememberMe}
            onChangeRememberMe={setRememberMe}
            grades={grades}
            gradeId={gradeId}
            onChangeGradeId={setGradeId}
            avatar={selectedAvatar}
            onChangeAvatar={setSelectedAvatar}
            county={county}
            onChangeCounty={setCounty}
            counties={KENYAN_COUNTIES}
            schoolName={schoolName}
            onChangeSchoolName={setSchoolName}
            agreedToTerms={agreedToTerms}
            onChangeAgreedToTerms={setAgreedToTerms}
            onSubmit={flowMode === 'SIGNIN' ? handleLogin : handleRegister}
            onForgotPassword={handleForgotPassword}
            onNavigateLegal={(doc) => {
              onClose();
              if (onNavigateLegal) onNavigateLegal(doc);
            }}
            loading={loading}
            errorMsg={errorMsg}
            successMsg={successMsg}
          />
        )}

        {step === 4 && authenticatedUser && (
          <AuthSuccessStep
            user={authenticatedUser}
            onProceedNow={() => {
              onAuthSuccess(authenticatedUser);
              onClose();
            }}
          />
        )}

        {/* Quick Demo Switcher (when DEMO_MODE_ENABLED) + Sign Out / Dedicated Page links */}
        {step === 1 && (
          <div className="pt-3 border-t border-stone-200/80 space-y-2.5">
            {DEMO_MODE_ENABLED && (
              <div className="grid grid-cols-2 gap-1.5">
                {(['STUDENT', 'PARENT', 'TEACHER', 'ADMIN'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickSwitch(r)}
                    className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                      currentUser?.role === r
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-stone-200 bg-stone-50 text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    Demo: {r}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              {onOpenLoginPage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLoginPage();
                  }}
                  className="font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Open Full Sign-In Page →
                </button>
              )}

              {currentUser && onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLogout();
                    onClose();
                  }}
                  className="font-bold text-rose-600 hover:underline cursor-pointer ml-auto"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
