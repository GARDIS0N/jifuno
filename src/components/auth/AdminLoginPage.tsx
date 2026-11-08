import React, { useState, useEffect } from 'react';
import { User } from '../../types/cbe.js';
import {
  supabase,
  signInWithEmail,
  signOut,
  getSession,
  isSupabaseConfigured,
  resetPasswordForEmail,
  updateUserPassword,
  exchangeCodeForSession,
  verifyRecoveryTokenHash,
  isPasswordRecoveryFlow,
  clearPasswordRecoveryFlow,
  getInitialRecoveryError
} from '../../services/supabaseClient.js';
import { adminService } from '../../services/adminService.js';
import { sound } from '../../utils/soundEffects.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { savePersistedUserProfile, clearPersistedUserProfile } from '../../services/onboardingStorage.js';

interface Props {
  onLoginSuccess: (user: User) => void;
  onNavigateHome?: () => void;
}

export interface PasswordStrengthInfo {
  score: number; // 0..4
  label: 'Enter a password' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  hasMinLength: boolean;
  hasMixedCase: boolean;
  hasNumberOrSymbol: boolean;
}

export function evaluatePasswordStrength(pwd: string): PasswordStrengthInfo {
  const hasMinLength = pwd.length >= 8;
  const hasMixedCase = /[a-z]/.test(pwd) && /[A-Z]/.test(pwd);
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\;/]/.test(pwd);
  const isLong = pwd.length >= 12;

  if (!pwd) {
    return {
      score: 0,
      label: 'Enter a password',
      hasMinLength: false,
      hasMixedCase: false,
      hasNumberOrSymbol: false
    };
  }

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasMixedCase) score += 1;
  if (hasNumberOrSymbol) score += 1;
  if (isLong && hasMinLength && (hasMixedCase || hasNumberOrSymbol)) score += 1;

  const labels: Record<number, PasswordStrengthInfo['label']> = {
    0: 'Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong'
  };

  return {
    score,
    label: labels[score] || 'Weak',
    hasMinLength,
    hasMixedCase,
    hasNumberOrSymbol
  };
}

export const AdminLoginPage: React.FC<Props> = ({ onLoginSuccess, onNavigateHome }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Recovery & Password Reset states
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isPasswordRecoveryFlow();
  });
  const [verifyingRecovery, setVerifyingRecovery] = useState<boolean>(false);
  const [recoverySessionValid, setRecoverySessionValid] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Scrub sensitive recovery tokens/codes from browser URL bar without losing mode=reset-password
  const scrubSensitiveRecoveryParamsFromUrl = (keepResetMode: boolean) => {
    if (typeof window === 'undefined') return;
    try {
      const targetUrl = keepResetMode ? '/admin/login?mode=reset-password' : '/admin/login';
      window.history.replaceState({}, '', targetUrl);
    } catch {
      // Non-critical history update
    }
  };

  // Detect recovery URL query params, PKCE code, token_hash, & PASSWORD_RECOVERY event on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let isMounted = true;

    const verifyRecoveryFlow = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const hash = (window.location.hash || '').toLowerCase();
        const modeParam = params.get('mode');
        const typeParam = params.get('type');
        const tokenHash = params.get('token_hash');
        const authCode = params.get('code');
        const path = window.location.pathname.toLowerCase();

        // 1. Check for explicit error parameters in URL (expired/invalid/used link)
        const initialError = getInitialRecoveryError();
        if (initialError) {
          if (!isMounted) return;
          clearPasswordRecoveryFlow();
          scrubSensitiveRecoveryParamsFromUrl(false);
          setIsRecoveryMode(false);
          setIsForgotMode(true);
          setRecoverySessionValid(false);
          setErrorMsg(initialError);
          return;
        }

        const isRecoveryTriggered =
          isPasswordRecoveryFlow() ||
          modeParam === 'reset-password' ||
          typeParam === 'recovery' ||
          hash.includes('type=recovery') ||
          path === '/admin/reset-password' ||
          path === '/admin/recovery' ||
          Boolean(tokenHash && typeParam === 'recovery');

        if (!isRecoveryTriggered && !authCode) {
          return;
        }

        if (isMounted) {
          setIsRecoveryMode(true);
          setIsForgotMode(false);
          setVerifyingRecovery(true);
          setErrorMsg(null);
        }

        if (!isSupabaseConfigured()) {
          if (isMounted) {
            setVerifyingRecovery(false);
            setRecoverySessionValid(true);
          }
          return;
        }

        // 2. If token_hash & type=recovery are present in query params, verify OTP directly
        if (tokenHash) {
          const { data, error } = await verifyRecoveryTokenHash(tokenHash);
          scrubSensitiveRecoveryParamsFromUrl(true);
          if (!isMounted) return;
          if (error || !data?.session) {
            clearPasswordRecoveryFlow();
            setVerifyingRecovery(false);
            setRecoverySessionValid(false);
            setErrorMsg(
              'This password reset link is invalid, expired, or has already been used. Please request a new password reset link.'
            );
            return;
          }
          setVerifyingRecovery(false);
          setRecoverySessionValid(true);
          setSuccessMsg('Recovery session verified. Please set your new administrator password below.');
          return;
        }

        // 3. Check if Supabase (detectSessionInUrl: true) has already established the session
        let existingSession = await getSession();
        if (!existingSession && (authCode || hash.includes('access_token') || hash.includes('type=recovery'))) {
          // Give detectSessionInUrl a brief window to finish its in-flight token/code exchange
          await new Promise((resolve) => setTimeout(resolve, 350));
          existingSession = await getSession();
        }

        if (existingSession?.user) {
          scrubSensitiveRecoveryParamsFromUrl(true);
          if (!isMounted) return;
          setVerifyingRecovery(false);
          setRecoverySessionValid(true);
          setSuccessMsg('Recovery session verified. Please set your new administrator password below.');
          return;
        }

        // 4. Fallback: If PKCE ?code= was not yet consumed by detectSessionInUrl, exchange it once
        if (authCode) {
          const { data, error } = await exchangeCodeForSession(authCode);
          scrubSensitiveRecoveryParamsFromUrl(true);
          if (!isMounted) return;
          if (!error && data?.session) {
            setVerifyingRecovery(false);
            setRecoverySessionValid(true);
            setSuccessMsg('Recovery session verified. Please set your new administrator password below.');
            return;
          }
          // Double-check getSession() in case detectSessionInUrl finished concurrently
          const fallbackSession = await getSession();
          if (!isMounted) return;
          if (fallbackSession?.user) {
            setVerifyingRecovery(false);
            setRecoverySessionValid(true);
            setSuccessMsg('Recovery session verified. Please set your new administrator password below.');
            return;
          }
          clearPasswordRecoveryFlow();
          setVerifyingRecovery(false);
          setRecoverySessionValid(false);
          setErrorMsg(
            'This password reset link is invalid, expired, or has already been used. Please request a new password reset link.'
          );
          return;
        }

        // 5. If opened with ?mode=reset-password without any active session or valid token,
        // keep the Set a New Password form rendered and validate session on submit.
        if (!isMounted) return;
        setVerifyingRecovery(false);
      } catch {
        if (!isMounted) return;
        setVerifyingRecovery(false);
        setRecoverySessionValid(false);
        setErrorMsg('Unable to verify the password recovery link. Please request a new password reset link.');
      }
    };

    verifyRecoveryFlow();

    // Listen for PASSWORD_RECOVERY or recovery SIGNED_IN event from Supabase Auth
    let unsubscribe: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!isMounted) return;
        if (event === 'PASSWORD_RECOVERY') {
          scrubSensitiveRecoveryParamsFromUrl(true);
          setIsRecoveryMode(true);
          setIsForgotMode(false);
          setVerifyingRecovery(false);
          setRecoverySessionValid(true);
          setErrorMsg(null);
          setSuccessMsg('Recovery session verified. Please set your new administrator password below.');
        } else if (event === 'SIGNED_IN' && session?.user && isPasswordRecoveryFlow()) {
          scrubSensitiveRecoveryParamsFromUrl(true);
          setIsRecoveryMode(true);
          setIsForgotMode(false);
          setVerifyingRecovery(false);
          setRecoverySessionValid(true);
          setErrorMsg(null);
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your administrator email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your administrator password.');
      return;
    }

    setLoading(true);
    sound.playClick();

    try {
      if (!isSupabaseConfigured()) {
        if (DEMO_MODE_ENABLED) {
          const demoAdminUser: User = {
            id: 'user-admin-demo',
            name: 'Kibet Kemboi (Admin)',
            email: cleanEmail || 'admin@jifuno.ke',
            role: 'ADMIN',
            avatar: 'eagle',
            createdAt: '2026-09-01T08:00:00Z'
          };
          savePersistedUserProfile(demoAdminUser);
          sound.playCorrect();
          onLoginSuccess(demoAdminUser);
          return;
        }
        setErrorMsg('Cloud authentication services are currently unreachable. Please try again later.');
        return;
      }

      // Step 1: Authenticate with Supabase Auth
      const { data, error } = await signInWithEmail(cleanEmail, password);
      if (error || !data?.user) {
        sound.playIncorrect();
        setErrorMsg('Invalid email or password. Please verify your credentials and try again.');
        return;
      }

      // Step 2: Strict Server-Side Role Verification
      const { roleInfo, error: roleError } = await adminService.getAdminRoles(data.user.id);
      const isAuthorized = roleInfo && roleInfo.role !== null && roleInfo.userId === data.user.id;

      if (!isAuthorized) {
        sound.playIncorrect();
        // Immediately revoke unauthorized session so non-admins don't retain an active token
        await signOut();
        clearPersistedUserProfile();
        setErrorMsg(
          roleError?.message ||
            'Access Denied: Your account does not have verified administrative privileges. This sign-in attempt has been logged.'
        );
        return;
      }

      // Step 3: Success — Construct authorized admin user object
      clearPasswordRecoveryFlow();
      sound.playCorrect();
      const adminUser: User = {
        id: data.user.id,
        email: data.user.email || cleanEmail,
        name: data.user.user_metadata?.name || 'Administrator',
        role: 'ADMIN',
        avatar: 'eagle',
        createdAt: data.user.created_at || new Date().toISOString()
      };

      if (rememberMe) {
        savePersistedUserProfile(adminUser);
      }
      onLoginSuccess(adminUser);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err?.message || 'A network error occurred while connecting to authentication services.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRecoveryLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your administrator email address.');
      return;
    }

    setLoading(true);
    sound.playClick();

    try {
      if (isSupabaseConfigured()) {
        const redirectUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}/admin/login?mode=reset-password`
            : 'https://jifuno.com/admin/login?mode=reset-password';

        const { error } = await resetPasswordForEmail(cleanEmail, redirectUrl);
        if (error) {
          if (error.message?.includes('429') || error.message?.toLowerCase().includes('rate limit')) {
            setErrorMsg('Too many recovery requests. Please wait a few minutes before trying again.');
            return;
          }
        }
      }

      // Safe, non-enumerating confirmation message
      sound.playCorrect();
      setSuccessMsg(
        'If an authorized administrator account matches that email address, recovery instructions have been sent. Open the reset link in your email to set a new password.'
      );
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err?.message || 'Failed to dispatch recovery request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedPassword = newPassword.trim();
    const trimmedConfirm = confirmNewPassword.trim();

    if (trimmedPassword.length < 8) {
      setErrorMsg('Administrator passwords must be at least 8 characters long.');
      sound.playIncorrect();
      return;
    }
    if (trimmedPassword !== trimmedConfirm) {
      setErrorMsg('Passwords do not match. Please ensure both password fields are identical.');
      sound.playIncorrect();
      return;
    }

    setLoading(true);
    sound.playClick();

    try {
      if (isSupabaseConfigured()) {
        const session = await getSession();
        if (!session?.user) {
          sound.playIncorrect();
          setRecoverySessionValid(false);
          setErrorMsg(
            'Your password recovery session has expired or is no longer active. Please request a new password reset link.'
          );
          return;
        }

        const { data, error } = await updateUserPassword(trimmedPassword);
        if (error || !data?.user) {
          sound.playIncorrect();
          setErrorMsg(error?.message || 'Failed to update administrator password. Please try again.');
          return;
        }

        // Clear recovery flow state and sign out the temporary recovery session
        // so the administrator signs in cleanly with their new password.
        clearPasswordRecoveryFlow();
        await signOut();
        clearPersistedUserProfile();
      } else {
        clearPasswordRecoveryFlow();
      }

      sound.playCorrect();
      setIsRecoveryMode(false);
      setIsForgotMode(false);
      setRecoverySessionValid(false);
      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setSuccessMsg(
        'Your administrator password has been updated successfully! Please sign in below with your new password.'
      );

      // Clean address bar of recovery tokens and redirect to /admin/login
      scrubSensitiveRecoveryParamsFromUrl(false);
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err?.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  const strength = evaluatePasswordStrength(newPassword);
  const passwordsMatch = newPassword.length > 0 && confirmNewPassword.length > 0 && newPassword === confirmNewPassword;
  const passwordsMismatch = confirmNewPassword.length > 0 && newPassword !== confirmNewPassword;

  return (
    <div className="min-h-screen bg-[#FFFDF2] text-slate-800 flex flex-col justify-between font-sans">
      {/* Top Header */}
      <header className="w-full bg-[#14532D] text-white px-6 py-4 flex items-center justify-between border-b border-emerald-950/40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#14532D] font-black flex items-center justify-center text-xl shadow-inner">
            🦅
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-lg tracking-tight">Jifuno</span>
              <span className="text-[11px] bg-emerald-800/80 text-emerald-200 font-mono px-2 py-0.5 rounded border border-emerald-700/50">
                Admin Control
              </span>
            </div>
            <span className="text-xs text-emerald-200/80 font-medium hidden sm:inline">
              Learn. Play. Grow. • Kenyan CBC Learning Platform
            </span>
          </div>
        </div>

        {onNavigateHome && (
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs text-emerald-200 hover:text-white font-semibold transition-colors flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg hover:bg-emerald-800/50"
          >
            ← Return to Jifuno
          </button>
        )}
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-12 flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16">
        {/* Left Side: Jifuno Brand & Governance Message (Desktop) */}
        <section className="hidden md:flex flex-col flex-1 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#14532D] text-xs font-bold w-fit border border-emerald-200">
            <span>🛡️</span>
            <span>Restricted Governance Portal</span>
          </div>

          <h2 className="text-3xl lg:text-4xl font-black text-[#14532D] leading-tight tracking-tight">
            Institutional Oversight & Learning Operations
          </h2>

          <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
            Manage Kenyan CBC curriculum strands, review AI-assisted lesson generation, inspect student competency analytics, and enforce parental governance under Kenya DPA 2019 standards.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-lg bg-emerald-100 text-[#14532D] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </div>
              <div>
                <strong className="text-xs font-bold text-slate-800 block">Curriculum & Competency Management</strong>
                <span className="text-xs text-slate-500">Grades 3–6 CBC alignment with multi-layered review workflows.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-lg bg-emerald-100 text-[#14532D] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </div>
              <div>
                <strong className="text-xs font-bold text-slate-800 block">Multi-Tier Role-Based Security</strong>
                <span className="text-xs text-slate-500">Independent Postgres RLS enforcement across Super Admin, Content Editor, and Analyst roles.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-lg bg-emerald-100 text-[#14532D] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </div>
              <div>
                <strong className="text-xs font-bold text-slate-800 block">Child Data Protection (DPA 2019)</strong>
                <span className="text-xs text-slate-500">Parental consent tracking, anonymized progress, and zero-compromise security.</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-emerald-900/10 text-xs text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Encrypted Session • Rate-Limited Authentication • Zero Public Registration</span>
          </div>
        </section>

        {/* Right Side: Secure Administrator Card */}
        <section className="w-full max-w-md">
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-900/10">
            {/* Form Header */}
            <div className="text-center sm:text-left mb-6">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#14532D] flex items-center justify-center text-2xl mb-3 mx-auto sm:mx-0 shadow-sm">
                {isRecoveryMode ? '🔑' : isForgotMode ? '✉️' : '🔒'}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#14532D] tracking-tight">
                {isRecoveryMode
                  ? 'Set a New Password'
                  : isForgotMode
                  ? 'Password Recovery'
                  : 'Welcome back, Administrator'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isRecoveryMode
                  ? 'Choose a strong, unique password for your Jifuno administrator account.'
                  : isForgotMode
                  ? 'Enter your administrator email to receive secure recovery instructions.'
                  : 'Sign in to manage and oversee the Jifuno learning platform.'}
              </p>
            </div>

            {/* Error Notification */}
            {errorMsg && (
              <div
                role="alert"
                data-testid="admin-auth-error"
                className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-200"
              >
                <span className="text-base shrink-0 mt-0.5">⚠️</span>
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* Success Notification */}
            {successMsg && (
              <div
                role="status"
                data-testid="admin-auth-success"
                className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-200"
              >
                <span className="text-base shrink-0 mt-0.5">✅</span>
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            {/* Form View 1: Dedicated Set a New Password Screen */}
            {isRecoveryMode ? (
              verifyingRecovery ? (
                <div className="py-8 flex flex-col items-center justify-center space-y-3 text-center">
                  <div className="w-8 h-8 border-3 border-[#14532D] border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs font-semibold text-slate-600">
                    Verifying your administrator recovery session...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSaveNewPassword} className="space-y-4" data-testid="admin-reset-password-form">
                  {errorMsg && !recoverySessionValid && (
                    <div className="pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          clearPasswordRecoveryFlow();
                          scrubSensitiveRecoveryParamsFromUrl(false);
                          setIsRecoveryMode(false);
                          setIsForgotMode(true);
                          setErrorMsg(null);
                          setSuccessMsg(null);
                        }}
                        className="w-full py-2.5 px-4 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-xl border border-amber-300 transition-all text-xs cursor-pointer"
                      >
                        Request New Reset Link
                      </button>
                    </div>
                  )}
                  {/* New Password Field */}
                  <div>
                    <label
                      htmlFor="admin-new-password"
                      className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                    >
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Enter new password (min. 8 characters)"
                        className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm bg-slate-50/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm p-1 cursor-pointer transition-colors"
                      >
                        {showNewPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                  </div>

                  {/* Password Strength Guidance */}
                  <div
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                    data-testid="password-strength-guidance"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-600">Password Strength</span>
                      <span
                        className={`font-bold ${
                          strength.score >= 3
                            ? 'text-emerald-700'
                            : strength.score === 2
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {strength.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 h-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`rounded-full transition-colors ${
                            strength.score >= level
                              ? strength.score >= 3
                                ? 'bg-emerald-600'
                                : strength.score === 2
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>

                    <ul className="space-y-1 text-[11px] text-slate-600 pt-1">
                      <li className="flex items-center gap-1.5">
                        <span className={strength.hasMinLength ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                          {strength.hasMinLength ? '✓' : '○'}
                        </span>
                        <span>At least 8 characters long</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className={strength.hasMixedCase ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                          {strength.hasMixedCase ? '✓' : '○'}
                        </span>
                        <span>Includes uppercase and lowercase letters</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className={strength.hasNumberOrSymbol ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                          {strength.hasNumberOrSymbol ? '✓' : '○'}
                        </span>
                        <span>Includes at least one number or symbol</span>
                      </li>
                    </ul>
                  </div>

                  {/* Confirm New Password Field */}
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                    >
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        className={`w-full px-4 py-3 pr-11 rounded-xl border focus:outline-none focus:ring-2 text-sm bg-slate-50/50 ${
                          passwordsMismatch
                            ? 'border-rose-400 focus:ring-rose-500'
                            : passwordsMatch
                            ? 'border-emerald-500 focus:ring-emerald-600'
                            : 'border-slate-300 focus:ring-emerald-600 focus:border-transparent'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm p-1 cursor-pointer transition-colors"
                      >
                        {showConfirmPassword ? '🙈' : '👁️'}
                      </button>
                    </div>

                    {/* Password Matching Validation Indicator */}
                    {confirmNewPassword.length > 0 && (
                      <p
                        data-testid="password-match-feedback"
                        className={`text-[11px] font-semibold mt-1.5 ${
                          passwordsMatch ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || newPassword.length < 8 || newPassword !== confirmNewPassword}
                    className="w-full py-3.5 px-4 bg-[#14532D] hover:bg-emerald-800 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <span>Update Password</span>
                    )}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        clearPasswordRecoveryFlow();
                        scrubSensitiveRecoveryParamsFromUrl(false);
                        setIsRecoveryMode(false);
                        setIsForgotMode(false);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="text-xs text-slate-600 hover:text-[#14532D] font-bold underline cursor-pointer"
                    >
                      ← Back to Administrator Sign In
                    </button>
                  </div>
                </form>
              )
            ) : isForgotMode ? (
              /* Form View 2: Forgot Password Recovery Form */
              <form onSubmit={handleSendRecoveryLink} className="space-y-4" data-testid="admin-forgot-password-form">
                <div>
                  <label
                    htmlFor="admin-recovery-email"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                  >
                    Administrator Email Address
                  </label>
                  <input
                    id="admin-recovery-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    autoComplete="email"
                    placeholder="admin@jifuno.ke"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm bg-slate-50/50"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-[#14532D] hover:bg-emerald-800 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Dispatching Link...</span>
                    </>
                  ) : (
                    <span>Send Password Recovery Link</span>
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotMode(false);
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-xs text-slate-600 hover:text-[#14532D] font-bold underline cursor-pointer"
                  >
                    ← Back to Administrator Sign In
                  </button>
                </div>
              </form>
            ) : (
              /* Form View 3: Normal Administrator Credentials Login */
              <form onSubmit={handleCredentialsLogin} className="space-y-4" data-testid="admin-login-form">
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
                  >
                    Administrator Email
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    autoComplete="email"
                    placeholder="admin@jifuno.ke"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm bg-slate-50/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="admin-login-password"
                      className="text-xs font-bold text-slate-700 uppercase tracking-wider"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotMode(true);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="text-xs text-emerald-800 hover:text-emerald-900 font-semibold cursor-pointer underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm p-1 cursor-pointer transition-colors"
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-700 focus:ring-emerald-600 border-slate-300"
                    />
                    <span>Remember this device</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-[#14532D] hover:bg-emerald-800 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <span>Sign In to Admin Control</span>
                  )}
                </button>
              </form>
            )}

            {/* Public Registration Notice */}
            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Administrator accounts cannot be registered publicly. To request access, contact your Jifuno Super Administrator.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full py-4 px-6 text-center text-xs text-slate-400 border-t border-emerald-900/10">
        <span>🇰🇪 Jifuno Admin Control • Version 1.2.0 • Strictly Authorized Personnel Only</span>
      </footer>
    </div>
  );
};
