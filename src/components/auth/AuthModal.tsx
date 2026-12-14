import React, { useState, useEffect } from 'react';
import { User, UserRole, Grade } from '../../types/cbe.js';
import { cbeApi } from '../../services/cbeApi.js';
import { sound } from '../../utils/soundEffects.js';
import { AVATARS } from '../../utils/avatars.js';
import { PasswordResetFlow } from './PasswordResetFlow.js';
import { LEGAL_VERSION } from '../../content/legal/constants.js';
import { signInWithEmail, signUpWithEmail, isSupabaseConfigured } from '../../services/supabaseClient.js';
import { DEMO_MODE_ENABLED } from '../../utils/demoMode.js';
import { friendlyAuthError } from '../../utils/authMessages.js';
import { ArrowRight, BookOpen, KeyRound, LogOut, X } from 'lucide-react';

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
  'Nairobi', 'Nakuru', 'Mombasa', 'Kisumu', 'Uasin Gishu', 
  'Machakos', 'Kiambu', 'Nyeri', 'Kilifi', 'Kakamega', 'Meru'
];

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  grades,
  onAuthSuccess,
  onOpenLoginPage,
  onLogout,
  onNavigateLegal
}) => {
  const [mode, setMode] = useState<'QUICK_SWITCH' | 'REGISTER' | 'LOGIN' | 'RESET'>('LOGIN');
  const [role, setRole] = useState<UserRole>('STUDENT');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [gradeId, setGradeId] = useState(grades[1]?.id || 'grade-4');
  const [county, setCounty] = useState('Nakuru');
  const [schoolName, setSchoolName] = useState('Simba Primary Academy');
  const [selectedAvatar, setSelectedAvatar] = useState('cheetah');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
      setErrorMsg('That demo account is not available.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg('Please enter name and email');
      return;
    }
    if (isSupabaseConfigured() && password.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters long');
      return;
    }
    if (!agreedToTerms) {
      setErrorMsg('Please confirm parental consent and agree to the Terms of Service and Privacy Policy.');
      return;
    }
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);
      const consentTime = new Date().toISOString();

      if (isSupabaseConfigured()) {
        const { data: sbData, error: sbError } = await signUpWithEmail(email.trim(), password.trim(), {
          fullName: name.trim(),
          role,
          gradeId,
          county,
          schoolName: schoolName.trim(),
          avatar: selectedAvatar,
          consentAgreedAt: consentTime,
          consentVersion: LEGAL_VERSION
        });

        if (sbError) {
          setErrorMsg(friendlyAuthError(sbError, 'signup'));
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
          consentVersion: LEGAL_VERSION
        });
        sound.playCorrect();
        onAuthSuccess(res.user);
        onClose();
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
        consentVersion: LEGAL_VERSION
      });
      sound.playCorrect();
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(friendlyAuthError(err, 'signup'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Please enter account email');
      return;
    }
    try {
      sound.playClick();
      setLoading(true);
      setErrorMsg(null);

      if (isSupabaseConfigured() && password.trim().length >= 6) {
        const { data: sbData, error: sbError } = await signInWithEmail(email.trim(), password.trim());
        if (sbError) {
          setErrorMsg(friendlyAuthError(sbError, 'signin'));
          return;
        }

        if (sbData?.user) {
          const authMe = await cbeApi.getMe();
          sound.playCorrect();
          onAuthSuccess(authMe.user);
          onClose();
          return;
        }
      }

      const res = await cbeApi.login(email.trim());
      sound.playCorrect();
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(friendlyAuthError(err, 'signin'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Jifuno"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fade-in overflow-y-auto"
    >
      <div className="bg-app-card border border-app-line rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-5 my-6 text-app-text">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-app-line pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-app-primary" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-black text-app-text">Welcome to Jifuno</h3>
              <p className="text-xs text-app-primary font-bold">Learn. Play. Grow.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close"
            className="text-app-text-muted hover:text-app-text font-bold"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2 p-1 bg-app-surface rounded-2xl border border-app-line">
          <button
            type="button"
            onClick={() => setMode('LOGIN')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'LOGIN' ? 'bg-app-primary text-white shadow-sm' : 'text-app-text-muted hover:text-app-text'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setMode('REGISTER')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'REGISTER' ? 'bg-app-primary text-white shadow-sm' : 'text-app-text-muted hover:text-app-text'
            }`}
          >
            New Student Sign Up
          </button>
          {DEMO_MODE_ENABLED && (
            <button
              type="button"
              onClick={() => setMode('QUICK_SWITCH')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'QUICK_SWITCH' ? 'bg-app-primary text-white shadow-sm' : 'text-app-text-muted hover:text-app-text'
              }`}
            >
              Demo Accounts
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-error-soft border border-app-line text-error-soft-text text-xs text-center font-bold">
            {errorMsg}
          </div>
        )}

        {/* Mode 1: Quick Role Switcher for Test / Demo */}
        {DEMO_MODE_ENABLED && mode === 'QUICK_SWITCH' && (
          <div className="space-y-3">
            <p className="text-xs text-app-text-muted">
              Select any pre-configured Kenyan CBE demo persona to test that role's complete experience:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('STUDENT')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'STUDENT'
                    ? 'border-app-primary bg-app-primary/10 ring-2 ring-app-primary/30'
                    : 'border-app-line bg-app-surface/60 hover:border-app-primary'
                }`}
              >
                <span className="text-3xl">🐆</span>
                <div>
                  <h4 className="text-xs font-black text-app-text">Amina Kiprono</h4>
                  <span className="text-[10px] text-app-primary font-bold block">STUDENT • Grade 4</span>
                  <span className="text-[10px] text-app-text-muted">Simba Academy, Nakuru</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('PARENT')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'PARENT'
                    ? 'border-app-primary bg-app-primary/10 ring-2 ring-app-primary/30'
                    : 'border-app-line bg-app-surface/60 hover:border-app-primary'
                }`}
              >
                <span className="text-3xl">🦉</span>
                <div>
                  <h4 className="text-xs font-black text-app-text">Mama Amina</h4>
                  <span className="text-[10px] text-app-primary font-bold block">PARENT PORTAL</span>
                  <span className="text-[10px] text-app-text-muted">Home coaching & progress</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('TEACHER')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'TEACHER'
                    ? 'border-app-primary bg-app-primary/10 ring-2 ring-app-primary/30'
                    : 'border-app-line bg-app-surface/60 hover:border-app-primary'
                }`}
              >
                <span className="text-3xl">🦁</span>
                <div>
                  <h4 className="text-xs font-black text-app-text">Mwalimu Ochieng</h4>
                  <span className="text-[10px] text-app-primary font-bold block">TEACHER PORTAL</span>
                  <span className="text-[10px] text-app-text-muted">Grade 4 Simba Champions</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('ADMIN')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'ADMIN'
                    ? 'border-app-primary bg-app-primary/10 ring-2 ring-app-primary/30'
                    : 'border-app-line bg-app-surface/60 hover:border-app-primary'
                }`}
              >
                <span className="text-3xl">🦅</span>
                <div>
                  <h4 className="text-xs font-black text-app-text">CBE Admin Wanjala</h4>
                  <span className="text-[10px] text-app-primary font-bold block">CONTENT ADMIN</span>
                  <span className="text-[10px] text-app-text-muted">Curriculum approval pipeline</span>
                </div>
              </button>
            </div>

            {currentUser && onLogout && (
              <div className="pt-3 border-t border-app-line">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLogout();
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-xl border border-error-soft hover:bg-error-soft/30 text-error-soft-text font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Log Out to Welcome Screen / Ondoka</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Register New Student */}
        {mode === 'REGISTER' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="text-xs text-app-text font-bold block mb-1">Student Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Juma Mwangi"
                className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs focus:outline-none focus:border-app-primary"
              />
            </div>

            <div>
              <label className="text-xs text-app-text font-bold block mb-1">Email / Parent Contact</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. juma@jifuno.ke"
                className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs focus:outline-none focus:border-app-primary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-app-text font-bold">Password / PIN (min 6 characters)</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] text-app-primary hover:underline cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required={isSupabaseConfigured()}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password or 6-digit PIN"
                className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs focus:outline-none focus:border-app-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-app-text font-bold block mb-1">Select Grade</label>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value)}
                  className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs"
                >
                  {grades.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-app-text font-bold block mb-1">Kenyan County</label>
                <select
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs"
                >
                  {KENYAN_COUNTIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-app-text font-bold block mb-1">School Name</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Nairobi Primary School"
                className="w-full bg-app-surface border border-app-line rounded-xl p-2.5 text-app-text text-xs"
              />
            </div>

            {/* Choose Avatar */}
            <div>
              <label className="text-xs text-app-text font-bold block mb-1.5">Choose Your Mascot Avatar</label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {Object.values(AVATARS).map(av => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setSelectedAvatar(av.id)}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 transition-all ${
                      selectedAvatar === av.id
                        ? 'border-2 border-app-primary bg-app-primary/20 scale-110 shadow-md'
                        : 'border border-app-line bg-app-surface opacity-75 hover:opacity-100'
                    }`}
                  >
                    {av.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Legal & Parental Consent Checkbox (Kenya Data Protection Act, 2019) */}
            <div className="pt-1">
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
                      onClose();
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
                      onClose();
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
              className="w-full py-3.5 rounded-2xl bg-app-primary hover:opacity-90 text-white font-black text-sm shadow-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create my account
            </button>
          </form>
        )}

        {/* Mode 3: Log In */}
        {mode === 'RESET' && (
          <PasswordResetFlow
            variant="dark"
            initialEmail={email}
            onCancel={() => setMode('LOGIN')}
            onDone={() => {
              setPassword('');
              setErrorMsg(null);
              setMode('LOGIN');
            }}
          />
        )}

        {mode === 'LOGIN' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs text-app-text font-bold block mb-1">Account Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. parent@example.com"
                className="w-full bg-app-surface border border-app-line rounded-xl p-3 text-app-text text-xs focus:outline-none focus:border-app-primary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-app-text font-bold">Password / PIN</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] text-app-primary hover:underline cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password or PIN"
                className="w-full bg-app-surface border border-app-line rounded-xl p-3 text-app-text text-xs focus:outline-none focus:border-app-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-app-primary hover:opacity-90 text-white font-black text-sm shadow-xl transition-all cursor-pointer"
            >
              Log in
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode('RESET');
              }}
              className="block mx-auto text-xs text-app-primary hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </form>
        )}

        {onOpenLoginPage && (
          <div className="pt-2 border-t border-app-line text-center space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLoginPage();
              }}
              className="text-xs font-bold text-app-primary hover:opacity-90 flex items-center justify-center gap-1.5 mx-auto cursor-pointer hover:underline"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Open the full log in page</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Legal links footer */}
        <div className="flex items-center justify-center gap-3 text-[11px] text-app-text-muted pt-1 border-t border-app-line">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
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
              onClose();
              if (onNavigateLegal) onNavigateLegal('terms');
              else window.location.href = '/terms';
            }}
            className="hover:text-app-primary underline cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </div>
    </div>
  );
};
