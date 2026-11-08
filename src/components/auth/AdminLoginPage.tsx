import React, { useState, useEffect } from 'react';
import { User } from '../../types/cbe.js';
import {
  supabase,
  signInWithEmail,
  signOut,
  getSession,
  isSupabaseConfigured
} from '../../services/supabaseClient.js';
import { adminService } from '../../services/adminService.js';
import { sound } from '../../utils/soundEffects.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { savePersistedUserProfile, clearPersistedUserProfile } from '../../services/onboardingStorage.js';

async function resetPasswordForEmail(email: string, redirectTo: string) {
  return supabase.auth.resetPasswordForEmail(email, { redirectTo });
}

async function updateUserPassword(password: string) {
  return supabase.auth.updateUser({ password });
}

async function exchangeCodeForSession(authCode: string) {
  return supabase.auth.exchangeCodeForSession(authCode);
}

interface Props {
  onLoginSuccess: (user: User) => void;
  onNavigateHome?: () => void;
}

export const AdminLoginPage: React.FC<Props> = ({ onLoginSuccess, onNavigateHome }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Recovery & Password Reset states
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Detect recovery URL query params & PKCE code exchange on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      const modeParam = params.get('mode');
      const errorCode = params.get('error_code');
      const authCode = params.get('code');

      if (errorCode || hash.includes('error_code=otp_expired') || hash.includes('error=access_denied')) {
        setIsRecoveryMode(false);
        setIsForgotMode(false);
        setErrorMsg('This recovery link is invalid, expired, or has already been used. Please request a new link.');
        return;
      }

      // Handle PKCE auth code on admin recovery
      if (authCode && isSupabaseConfigured()) {
        exchangeCodeForSession(authCode).then(({ data, error }: { data: any; error: any }) => {
          if (error) {
            setErrorMsg('This password reset link is invalid or has expired. Please request a new one.');
          } else if (data?.session) {
            setIsRecoveryMode(true);
            setSuccessMsg('Recovery session verified. Please set your new administrator password.');
          }
        });
        return;
      }

      if (modeParam === 'reset-password' || hash.includes('type=recovery')) {
        if (isSupabaseConfigured()) {
          getSession().then((session) => {
            if (session || hash.includes('access_token')) {
              setIsRecoveryMode(true);
            } else {
              setErrorMsg('No active password recovery session found. Please request a new link below.');
            }
          });
        } else {
          setIsRecoveryMode(true);
        }
      }
    } catch {
      // Non-critical URL inspection
    }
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
          // Check for rate limits
          if (error.message?.includes('429') || error.message?.toLowerCase().includes('rate limit')) {
            setErrorMsg('Too many recovery requests. Please wait a few minutes before trying again.');
            return;
          }
        }
      }

      // Safe, non-enumerating confirmation message
      sound.playCorrect();
      setSuccessMsg(
        'If an authorized administrator account matches that email address, recovery instructions have been sent.'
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

    if (newPassword.length < 8) {
      setErrorMsg('Administrator passwords must be at least 8 characters long.');
      sound.playIncorrect();
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Passwords do not match. Please re-enter both fields.');
      sound.playIncorrect();
      return;
    }

    setLoading(true);
    sound.playClick();

    try {
      if (isSupabaseConfigured()) {
        const { error } = await updateUserPassword(newPassword.trim());
        if (error) {
          sound.playIncorrect();
          setErrorMsg(error.message || 'Failed to update administrator password.');
          return;
        }
      }

      sound.playCorrect();
      setIsRecoveryMode(false);
      setIsForgotMode(false);
      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
      setSuccessMsg('Your administrator password has been updated successfully! Please sign in with your new credentials.');

      // Clean address bar of recovery tokens
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', '/admin/login');
      }
    } catch (err: any) {
      sound.playIncorrect();
      setErrorMsg(err?.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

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

          <h1 className="text-3xl lg:text-4xl font-black text-[#14532D] leading-tight tracking-tight">
            Institutional Oversight & Learning Operations
          </h1>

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
                🔒
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#14532D] tracking-tight">
                {isRecoveryMode
                  ? 'Set New Password'
                  : isForgotMode
                  ? 'Password Recovery'
                  : 'Welcome back, Administrator'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isRecoveryMode
                  ? 'Choose a strong, unique password for your administrator account.'
                  : isForgotMode
                  ? 'Enter your administrator email to receive secure recovery instructions.'
                  : 'Sign in to manage and oversee the Jifuno learning platform.'}
              </p>
            </div>

            {/* Error Notification */}
            {errorMsg && (
              <div
                role="alert"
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
                className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-200"
              >
                <span className="text-base shrink-0 mt-0.5">✅</span>
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            {/* Form View 1: Set New Password Form */}
            {isRecoveryMode ? (
              <form onSubmit={handleSaveNewPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    New Administrator Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent text-sm bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Repeat new password"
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
                      <span>Saving Password...</span>
                    </>
                  ) : (
                    <span>Save New Password</span>
                  )}
                </button>
              </form>
            ) : isForgotMode ? (
              /* Form View 2: Forgot Password Recovery Form */
              <form onSubmit={handleSendRecoveryLink} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Administrator Email Address
                  </label>
                  <input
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
              <form onSubmit={handleCredentialsLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Administrator Email
                  </label>
                  <input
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
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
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
