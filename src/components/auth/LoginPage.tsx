import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, UserRole, Grade, StudentProfile } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { AVATARS } from '../../utils/avatars.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { signInWithEmail, signUpWithEmail, isSupabaseConfigured, isPasswordRecoveryFlow, clearPasswordRecoveryFlow } from '../../services/supabaseClient.js';
import { PasswordResetFlow } from './PasswordResetFlow.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { friendlyAuthError } from '../../utils/authMessages.js';
import { JifunoLogo } from '../common/JifunoLogo.js';
import { ArrowRight, BookOpen, CircleCheck, Lock, Mail, ShieldCheck, Smartphone, TriangleAlert } from 'lucide-react';

interface Props {
  currentUser: User | null;
  grades: Grade[];
  onLoginSuccess: (user: User, studentProfile?: StudentProfile) => void;
  onCancel?: () => void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
}

const KENYAN_COUNTIES = [
  'Nairobi', 'Nakuru', 'Mombasa', 'Kisumu', 'Uasin Gishu',
  'Machakos', 'Kiambu', 'Nyeri', 'Kilifi', 'Kakamega', 'Meru'
];

type AuthTab = 'DEMO' | 'CREDENTIALS' | 'SIGNUP';

export const LoginPage: React.FC<Props> = ({
  currentUser,
  grades,
  onLoginSuccess,
  onCancel,
  onNavigateLegal
}) => {
  const reducedMotion = useReducedMotionPreference();
  const [activeTab, setActiveTab] = useState<AuthTab>('CREDENTIALS');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Credentials State
  const [loginMode, setLoginMode] = useState<'phone' | 'email'>(() =>
    isPasswordRecoveryFlow() ? 'email' : 'phone'
  );
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isResetting, setIsResetting] = useState(() => isPasswordRecoveryFlow());

  // Sign Up State
  const [signUpRole, setSignUpRole] = useState<UserRole>('STUDENT');
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [signUpGradeId, setSignUpGradeId] = useState(grades[1]?.id || 'grade-4');
  const [signUpCounty, setSignUpCounty] = useState('Nakuru');
  const [signUpSchool, setSignUpSchool] = useState('Simba Primary Academy');
  const [signUpAvatar, setSignUpAvatar] = useState('cheetah');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const demoAccounts = DEMO_MODE_ENABLED
    ? [
        {
          role: 'STUDENT' as UserRole,
          title: 'Student / Learner',
          name: 'Amina Kiprono',
          email: 'amina@jifuno.ke',
          tag: 'Grade 4 • Nakuru',
          icon: '🐆',
          stats: '420 XP • Level 3 • 5 Hearts',
          badgeColor: 'border-app-line bg-app-surface text-app-text'
        },
        {
          role: 'PARENT' as UserRole,
          title: 'Parent Portal',
          name: 'Mama Amina (Grace)',
          email: 'parent@jifuno.ke',
          tag: 'Parent of Amina',
          icon: '🦉',
          stats: 'Competencies & Screen Time',
          badgeColor: 'border-app-line bg-app-surface text-app-text'
        },
        {
          role: 'TEACHER' as UserRole,
          title: 'Teacher Portal',
          name: 'Mwalimu Ochieng',
          email: 'teacher@jifuno.ke',
          tag: 'Simba Primary • Grade 4',
          icon: '🦁',
          stats: 'Assign Missions & Class Mastery',
          badgeColor: 'border-app-line bg-app-surface text-app-text'
        },
        {
          role: 'ADMIN' as UserRole,
          title: 'Curriculum Admin',
          name: 'Wanjala Wafula',
          email: 'admin@jifuno.ke',
          tag: 'KICD / CBE Standards',
          icon: '🦅',
          stats: 'Question Bank & Moderation',
          badgeColor: 'border-app-line bg-app-surface text-app-text'
        }
      ]
    : [];

  const handleDemoLogin = async (targetRole: UserRole) => {
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);
      const res = await cbeApi.switchRole(targetRole);
      sound.playCorrect();
      setSuccessMsg(`Karibu! Logged in as ${res.user.name}`);
      setTimeout(() => {
        onLoginSuccess(res.user);
      }, 400);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err.message || 'Failed to switch to demo account');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = loginPhone.replace(/\s+/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      setErrorMsg('Please enter a valid Kenyan phone number (e.g. 0712...)');
      sound.playIncorrect();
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

      // The server checks phone + PIN (hashed, with lockout). Never compare the PIN in the browser,
      // and never fall back to a local user if the server says no.
      const res = await cbeApi.parentLogin(cleanPhone, loginPin);
      sound.playCorrect();
      setSuccessMsg(`Hongera! Welcome back, ${res.user.name}!`);
      setTimeout(() => {
        onLoginSuccess(res.user, res.studentProfile);
      }, 400);
    } catch (err: any) {
      sound.playIncorrect();
      const msg = String(err?.message || '');
      if (msg.includes('Too many')) {
        setErrorMsg('Too many wrong PINs. Please wait 15 minutes and try again.');
      } else if (msg.includes('not correct')) {
        setErrorMsg('Phone number or PIN is not correct. Please check and try again.');
      } else if (/HTTP Error|Failed to fetch|NetworkError/i.test(msg)) {
        setErrorMsg("We couldn't reach Jifuno. Check your connection and try again.");
      } else {
        setErrorMsg(msg || 'Login failed. Please verify phone number and PIN.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim();
    if (!email) {
      setErrorMsg('Please enter your email or learner identifier');
      sound.playIncorrect();
      return;
    }

    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      const isPredefinedDemo =
        DEMO_MODE_ENABLED &&
        demoAccounts.some(d => d.email.toLowerCase() === email.toLowerCase());

      if (!isPredefinedDemo && loginPassword.trim().length < 6) {
        sound.playIncorrect();
        setErrorMsg('Please enter your password (at least 6 characters).');
        return;
      }

      // Attempt Supabase sign in if configured and password is provided
      if (isSupabaseConfigured() && loginPassword.trim().length >= 6) {
        const { data: sbData, error: sbError } = await signInWithEmail(email, loginPassword.trim());
        if (sbError) {
          // Check if this is a predefined demo account (e.g. for testing)
          if (DEMO_MODE_ENABLED) {
            const matchedDemo = demoAccounts.find(d => d.email.toLowerCase() === email.toLowerCase());
            if (matchedDemo) {
              const res = await cbeApi.switchRole(matchedDemo.role);
              sound.playCorrect();
              setSuccessMsg(`Karibu! Logged in as ${res.user.name}`);
              setTimeout(() => {
                onLoginSuccess(res.user);
              }, 400);
              return;
            }
          }
          sound.playIncorrect();
          setErrorMsg(friendlyAuthError(sbError, 'signin'));
          return;
        }

        if (sbData?.user) {
          const authMe = await cbeApi.getMe();
          sound.playCorrect();
          setSuccessMsg(`Hongera! Welcome back, ${authMe.user.name}!`);
          setTimeout(() => {
            onLoginSuccess(authMe.user);
          }, 400);
          return;
        }
      }

      // If demo email or offline fallback (restricted to demo mode)
      if (DEMO_MODE_ENABLED) {
        const matchedDemo = demoAccounts.find(d => d.email.toLowerCase() === email.toLowerCase());
        if (matchedDemo) {
          const res = await cbeApi.switchRole(matchedDemo.role);
          sound.playCorrect();
          setSuccessMsg(`Karibu! Logged in as ${res.user.name}`);
          setTimeout(() => {
            onLoginSuccess(res.user);
          }, 400);
          return;
        }

        const res = await cbeApi.login(email);
        sound.playCorrect();
        setSuccessMsg(`Hongera! Welcome back, ${res.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
        }, 400);
      } else {
        sound.playIncorrect();
        setErrorMsg(friendlyAuthError(null, 'signin'));
      }
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(friendlyAuthError(err, 'signin'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpName.trim() || !signUpEmail.trim()) {
      setErrorMsg('Please enter your name and email address');
      sound.playIncorrect();
      return;
    }

    if (isSupabaseConfigured() && signUpPassword.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      sound.playIncorrect();
      return;
    }

    if (!agreedToTerms) {
      setErrorMsg('Please confirm parental consent and agree to the Terms of Service and Privacy Policy to create an account.');
      sound.playIncorrect();
      return;
    }

    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      const consentTime = new Date().toISOString();

      // Sign up via Supabase if configured
      if (isSupabaseConfigured()) {
        const { data: sbData, error: sbError } = await signUpWithEmail(
          signUpEmail.trim(),
          signUpPassword.trim(),
          {
            fullName: signUpName.trim(),
            role: signUpRole,
            gradeId: signUpGradeId,
            county: signUpCounty,
            schoolName: signUpSchool.trim(),
            avatar: signUpAvatar,
            consentAgreedAt: consentTime,
            consentVersion: LEGAL_VERSION
          }
        );

        if (sbError) {
          sound.playIncorrect();
          setErrorMsg(friendlyAuthError(sbError, 'signup'));
          return;
        }

        // Sync with backend API to initialize profile and in-memory session
        const res = await cbeApi.register({
          name: signUpName.trim(),
          email: signUpEmail.trim(),
          role: signUpRole,
          gradeId: signUpGradeId,
          county: signUpCounty,
          schoolName: signUpSchool.trim(),
          avatar: signUpAvatar,
          consentAgreedAt: consentTime,
          consentVersion: LEGAL_VERSION
        });

        sound.playCorrect();
        setSuccessMsg(`Hongera! Welcome to Jifuno, ${res.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
        }, 500);
        return;
      }

      // Supabase unconfigured offline fallback
      const res = await cbeApi.register({
        name: signUpName.trim(),
        email: signUpEmail.trim(),
        role: signUpRole,
        gradeId: signUpGradeId,
        county: signUpCounty,
        schoolName: signUpSchool.trim(),
        avatar: signUpAvatar,
        consentAgreedAt: consentTime,
        consentVersion: LEGAL_VERSION
      });
      sound.playCorrect();
      setSuccessMsg(`Hongera! Welcome to Jifuno, ${res.user.name}!`);
      setTimeout(() => {
        onLoginSuccess(res.user);
      }, 500);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(friendlyAuthError(err, 'signup'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col justify-between selection:bg-app-primary selection:text-white transition-colors">
      {/* Top Navbar */}
      <header className="border-b border-app-line bg-app-card px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <JifunoLogo size="md" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-app-text tracking-tight">Jifuno</span>
              <span className="text-[10px] bg-app-primary/10 text-app-primary font-bold px-2 py-0.5 rounded-full border border-app-line">
                CBC
              </span>
            </div>
            <p className="text-[10px] text-app-primary font-bold">Learn. Play. Grow.</p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onCancel();
            }}
            className="text-xs font-bold px-3.5 py-1.5 rounded-xl border border-app-line hover:border-app-primary bg-app-surface text-app-text transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Explore as Guest</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-10">
        <div className="w-full max-w-2xl space-y-6">
          {/* Hero Greeting & Mascot */}
          <div className="text-center space-y-2">
            <motion.div
              initial={reducedMotion ? {} : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={springTransition}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-app-surface border border-app-line text-app-primary text-xs font-semibold shadow-inner"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kenyan Competency-Based Education (CBE)</span>
            </motion.div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-app-text tracking-tight">
              Welcome to <span className="text-app-primary">Jifuno</span>
            </h1>
            <p className="text-sm text-app-text-muted max-w-md mx-auto">
              Master Mathematics, Science, Kiswahili and English through exciting quests and Socratic AI tutoring.
            </p>
          </div>

          {/* Rafiki Mascot Speech Bubble */}
          <motion.div
            initial={reducedMotion ? {} : { y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={springTransition}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-app-surface border border-app-line"
          >
            <div className="w-12 h-12 rounded-2xl bg-reward-soft border border-app-line flex items-center justify-center text-2xl shrink-0">
              🦉
            </div>
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-app-text flex items-center gap-1.5">
                Rafiki AI Companion
                <span className="text-[10px] text-app-text-muted font-normal">CBC Learning Guide</span>
              </span>
              <p className="text-app-text-muted">
                &ldquo;Karibu tena! Choose your account or enter your details to resume your daily streak and earn XP!&rdquo;
              </p>
            </div>
          </motion.div>

          {/* Main Card with Tabs */}
          <div className="bg-app-card border border-app-line rounded-3xl p-5 sm:p-7 shadow-xl space-y-6 text-app-text">
            {/* Tab Navigation */}
            <div className={`grid ${DEMO_MODE_ENABLED ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 p-1 bg-app-surface rounded-2xl border border-app-line`}>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActiveTab('CREDENTIALS');
                  setErrorMsg(null);
                }}
                className={`py-2 px-1 text-xs font-bold rounded-xl transition-all cursor-pointer text-center ${
                  activeTab === 'CREDENTIALS'
                    ? 'bg-app-primary text-white shadow-md font-black'
                    : 'text-app-text-muted hover:text-app-text'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActiveTab('SIGNUP');
                  setErrorMsg(null);
                }}
                className={`py-2 px-1 text-xs font-bold rounded-xl transition-all cursor-pointer text-center ${
                  activeTab === 'SIGNUP'
                    ? 'bg-app-primary text-white shadow-md font-black'
                    : 'text-app-text-muted hover:text-app-text'
                }`}
              >
                Sign Up
              </button>
              {DEMO_MODE_ENABLED && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveTab('DEMO');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-1 text-xs font-bold rounded-xl transition-all cursor-pointer text-center ${
                    activeTab === 'DEMO'
                      ? 'bg-app-primary text-white shadow-md font-black'
                      : 'text-app-text-muted hover:text-app-text'
                  }`}
                >
                  Demo accounts
                </button>
              )}
            </div>

            {/* Notifications */}
            {errorMsg && (
              <div role="alert" className="p-3 bg-error-soft border border-app-line rounded-2xl text-xs text-error-soft-text flex items-center gap-2">
                <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-success-soft border border-app-line rounded-2xl text-xs text-success-soft-text flex items-center gap-2">
                <CircleCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* TAB 1: 1-Tap Demo Quick Login */}
            {DEMO_MODE_ENABLED && activeTab === 'DEMO' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-app-text-muted uppercase tracking-wider">
                    Select a Role Account
                  </span>
                  <span className="text-[11px] text-app-primary font-semibold">Instant Access</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {demoAccounts.map(acc => (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc.role)}
                      className="p-3.5 rounded-2xl border border-app-line bg-app-surface hover:border-app-primary hover:scale-[1.02] active:scale-[0.98] transition-all text-left flex items-start gap-3 cursor-pointer shadow-md"
                    >
                      <div className="text-3xl shrink-0 mt-0.5">{acc.icon}</div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-app-text truncate">{acc.name}</span>
                          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-app-card text-app-primary border border-app-line">
                            {acc.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-app-text-muted truncate">{acc.tag}</div>
                        <div className="text-[10px] text-app-text-muted font-mono">{acc.email}</div>
                        <div className="text-[10px] text-app-primary font-semibold pt-1">
                          {acc.stats}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-center text-app-text-muted pt-1">
                  1-Tap Demo lets you test learner quests, parental analytics, or classroom grading instantly.
                </p>
              </div>
            )}

            {/* TAB 2: Credentials Login */}
            {activeTab === 'CREDENTIALS' && (
              <div className="space-y-4">
                {/* Mode Selector: Phone & PIN (Kenyan families) vs Email */}
                <div className="flex p-1 bg-app-surface rounded-2xl border border-app-line">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setLoginMode('phone');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      loginMode === 'phone'
                        ? 'bg-app-primary text-white shadow-sm font-black'
                        : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Parent Phone & PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setLoginMode('email');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      loginMode === 'email'
                        ? 'bg-app-primary text-white shadow-sm font-black'
                        : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Email & Password</span>
                  </button>
                </div>

                {loginMode === 'phone' ? (
                  <form onSubmit={handlePhoneLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="login-phone" className="text-xs font-bold text-app-text">
                        Parent / Guardian Phone Number
                      </label>
                      <input
                        id="login-phone"
                        type="tel"
                        required
                        value={loginPhone}
                        onChange={e => setLoginPhone(e.target.value)}
                        placeholder="e.g. 0712 345 678"
                        className="w-full px-4 py-3 rounded-2xl bg-app-surface border border-app-line focus:border-app-primary text-app-text text-sm outline-none transition-all placeholder:text-app-text-muted"
                      />
                      <p className="text-[11px] text-app-text-muted">
                        The phone number entered when saving progress during onboarding.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-pin" className="text-xs font-bold text-app-text">4-Digit Parent PIN</label>
                        <button
                          type="button"
                          onClick={() => setShowPin(!showPin)}
                          className="text-[11px] text-app-primary hover:underline font-semibold cursor-pointer"
                        >
                          {showPin ? 'Hide PIN' : 'Show PIN'}
                        </button>
                      </div>
                      <input
                        id="login-pin"
                        type={showPin ? 'text' : 'password'}
                        required
                        inputMode="numeric"
                        maxLength={4}
                        value={loginPin}
                        onChange={e => setLoginPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full px-4 py-3 rounded-2xl bg-app-surface border border-app-line focus:border-app-primary text-app-text text-sm tracking-widest text-center font-mono outline-none transition-all placeholder:text-app-text-muted"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-app-text-muted pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded text-app-primary bg-app-surface border-app-line"
                        />
                        <span>Remember on this device</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (loginPhone) {
                            const normalized = loginPhone.replace(/\D/g, '');
                            const derivedEmail = normalized ? `${normalized}@parent.jifuno.ke` : '';
                            setLoginEmail(derivedEmail);
                          }
                          setIsResetting(true);
                        }}
                        className="text-app-primary hover:underline font-semibold cursor-pointer"
                      >
                        Forgot PIN?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-2xl bg-app-primary hover:opacity-90 text-white font-black text-sm tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>LOG IN WITH PHONE & PIN</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </form>
                ) : isResetting ? (
                  <PasswordResetFlow
                    variant="dark"
                    initialEmail={loginEmail}
                    initialStep={isPasswordRecoveryFlow() ? 'NEW_PASSWORD' : 'EMAIL'}
                    onCancel={() => {
                      clearPasswordRecoveryFlow();
                      setIsResetting(false);
                    }}
                    onDone={(message) => {
                      clearPasswordRecoveryFlow();
                      setIsResetting(false);
                      setLoginPassword('');
                      setSuccessMsg(message);
                    }}
                  />
                ) : (
                  <form onSubmit={handleCredentialsLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="login-email" className="text-xs font-bold text-app-text">
                        Email Address or Learner ID
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={e => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-4 py-3 rounded-2xl bg-app-surface border border-app-line focus:border-app-primary text-app-text text-sm outline-none transition-all placeholder:text-app-text-muted"
                      />
                      {DEMO_MODE_ENABLED && (
                      <div className="flex items-center gap-2 text-[11px] text-app-text-muted">
                        <span>Demo accounts:</span>
                        <button
                          type="button"
                          onClick={() => setLoginEmail('amina@jifuno.ke')}
                          className="text-app-primary hover:underline font-mono"
                        >
                          amina@jifuno.ke
                        </button>
                        <span>or</span>
                        <button
                          type="button"
                          onClick={() => setLoginEmail('teacher@jifuno.ke')}
                          className="text-app-primary hover:underline font-mono"
                        >
                          teacher@jifuno.ke
                        </button>
                      </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-password" className="text-xs font-bold text-app-text">Password / PIN</label>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-[11px] text-app-primary hover:underline font-semibold cursor-pointer"
                        >
                          {showPassword ? 'Hide PIN' : 'Show PIN'}
                        </button>
                      </div>
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                        placeholder="Enter learner PIN or password"
                        className="w-full px-4 py-3 rounded-2xl bg-app-surface border border-app-line focus:border-app-primary text-app-text text-sm outline-none transition-all placeholder:text-app-text-muted"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-app-text-muted pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded text-app-primary bg-app-surface border-app-line"
                        />
                        <span>Remember on this device</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setSuccessMsg(null);
                          setIsResetting(true);
                        }}
                        className="text-app-primary hover:underline font-semibold cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-2xl bg-app-primary hover:opacity-90 text-white font-black text-sm tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>LOG IN TO JIFUNO</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 3: Sign Up */}
            {activeTab === 'SIGNUP' && (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-app-text">Account Type</label>
                    <select
                      value={signUpRole}
                      onChange={e => setSignUpRole(e.target.value as UserRole)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none"
                    >
                      <option value="STUDENT">Student / Learner</option>
                      <option value="PARENT">Parent / Guardian</option>
                      {DEMO_MODE_ENABLED && <option value="TEACHER">Teacher / Educator</option>}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-app-text">CBE Grade</label>
                    <select
                      value={signUpGradeId}
                      onChange={e => setSignUpGradeId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none"
                    >
                      {grades.map(g => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.levelGroup.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-app-text">Full Name</label>
                  <input
                    type="text"
                    required
                    value={signUpName}
                    onChange={e => setSignUpName(e.target.value)}
                    placeholder="e.g. Wanjiku Kimani"
                    className="w-full px-4 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none placeholder:text-app-text-muted"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-app-text">Email Address</label>
                  <input
                    type="email"
                    required
                    value={signUpEmail}
                    onChange={e => setSignUpEmail(e.target.value)}
                    placeholder="e.g. wanjiku@jifuno.ke"
                    className="w-full px-4 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none placeholder:text-app-text-muted"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-app-text">Password / PIN (min 6 characters)</label>
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      className="text-[11px] text-app-primary hover:underline font-semibold cursor-pointer"
                    >
                      {showSignUpPassword ? 'Hide PIN' : 'Show PIN'}
                    </button>
                  </div>
                  <input
                    type={showSignUpPassword ? 'text' : 'password'}
                    required={isSupabaseConfigured()}
                    value={signUpPassword}
                    onChange={e => setSignUpPassword(e.target.value)}
                    placeholder="Create a password or 6-digit PIN"
                    className="w-full px-4 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none placeholder:text-app-text-muted focus:border-app-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-app-text">County</label>
                    <select
                      value={signUpCounty}
                      onChange={e => setSignUpCounty(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none"
                    >
                      {KENYAN_COUNTIES.map(c => (
                        <option key={c} value={c}>
                          {c} County
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-app-text">School Name</label>
                    <input
                      type="text"
                      value={signUpSchool}
                      onChange={e => setSignUpSchool(e.target.value)}
                      placeholder="e.g. Moi Primary Academy"
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-app-surface border border-app-line text-app-text text-xs outline-none placeholder:text-app-text-muted"
                    />
                  </div>
                </div>

                {/* Avatar Selection */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-app-text">Choose Your Safari Avatar</label>
                  <div className="grid grid-cols-5 gap-2">
                    {Object.values(AVATARS).map(av => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setSignUpAvatar(av.id);
                        }}
                        className={`p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                          signUpAvatar === av.id
                            ? 'border-app-primary bg-app-primary/20 scale-105'
                            : 'border-app-line bg-app-surface hover:border-app-primary'
                        }`}
                      >
                        <div className="text-2xl">{av.emoji}</div>
                        <div className="text-[10px] font-bold truncate mt-1 text-app-text">{av.name.split(' ')[0]}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Legal & Parental Consent Checkbox (Kenya Data Protection Act, 2019) */}
                <div className="pt-2 pb-1">
                  <label className="flex items-start gap-2.5 cursor-pointer text-left select-none">
                    <input
                      type="checkbox"
                      required
                      checked={agreedToTerms}
                      onChange={e => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-app-line bg-app-surface text-app-primary focus:ring-app-primary cursor-pointer accent-app-primary shrink-0"
                    />
                    <span className="text-[11px] leading-relaxed text-app-text-muted">
                      I am a parent or guardian, or I have my parent or guardian&apos;s permission, and I agree to the{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          sound.playClick();
                          if (onNavigateLegal) onNavigateLegal('terms');
                          else window.location.href = '/terms';
                        }}
                        className="text-app-primary hover:underline font-semibold cursor-pointer inline"
                      >
                        Terms of Service
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          sound.playClick();
                          if (onNavigateLegal) onNavigateLegal('privacy');
                          else window.location.href = '/privacy';
                        }}
                        className="text-app-primary hover:underline font-semibold cursor-pointer inline"
                      >
                        Privacy Policy
                      </button>.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading || !agreedToTerms}
                  className="w-full py-3.5 px-4 rounded-2xl bg-app-primary hover:opacity-90 text-white font-black text-sm tracking-wide transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Create my account</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Child Safety & Educational Features Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-center text-xs text-app-text-muted">
            <div className="p-2.5 rounded-2xl bg-app-surface border border-app-line flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Parent-gated settings</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-app-surface border border-app-line flex items-center justify-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CBC aligned</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-app-surface border border-app-line flex items-center justify-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Low-data ready</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-app-surface border border-app-line text-app-primary flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Private by design</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer with Legal Links */}
      <footer className="border-t border-app-line bg-app-card px-4 py-4 text-center text-xs text-app-text-muted space-y-2">
        <p>
          <strong className="text-app-text">Jifuno</strong> • Learn. Play. Grow. • Designed for Kenyan Competency-Based Education (CBE / CBC).
        </p>
        <div className="flex items-center justify-center gap-4 text-xs text-app-text-muted">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              if (onNavigateLegal) onNavigateLegal('privacy');
              else window.location.href = '/privacy';
            }}
            className="hover:text-app-primary underline cursor-pointer"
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
            className="hover:text-app-primary underline cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
        <p className="text-[11px] text-app-text-muted">
          Curriculum-aligned practice for Mathematics, Science & Tech, Kiswahili, and English.
        </p>
      </footer>
    </div>
  );
};
