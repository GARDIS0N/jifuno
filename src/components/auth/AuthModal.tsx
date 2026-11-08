import React, { useState } from 'react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fade-in overflow-y-auto">
      <div className="bg-slate-900 border-2 border-emerald-500/50 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-5 my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-black text-white">Welcome to Jifuno</h3>
              <p className="text-xs text-emerald-400">Learn. Play. Level Up.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close"
            className="text-gray-400 hover:text-white font-bold"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2 p-1 bg-slate-950 rounded-2xl border border-emerald-950">
          <button
            type="button"
            onClick={() => setMode('LOGIN')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'LOGIN' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setMode('REGISTER')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'REGISTER' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            New Student Sign Up
          </button>
          {DEMO_MODE_ENABLED && (
            <button
              type="button"
              onClick={() => setMode('QUICK_SWITCH')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'QUICK_SWITCH' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Demo Accounts
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-200 text-xs text-center font-bold">
            {errorMsg}
          </div>
        )}

        {/* Mode 1: Quick Role Switcher for Test / Demo */}
        {DEMO_MODE_ENABLED && mode === 'QUICK_SWITCH' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-400">
              Select any pre-configured Kenyan CBE demo persona to test that role's complete experience:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('STUDENT')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'STUDENT'
                    ? 'border-emerald-400 bg-emerald-950/80 ring-2 ring-emerald-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-emerald-700'
                }`}
              >
                <span className="text-3xl">🐆</span>
                <div>
                  <h4 className="text-xs font-black text-white">Amina Kiprono</h4>
                  <span className="text-[10px] text-emerald-400 font-bold block">STUDENT • Grade 4</span>
                  <span className="text-[10px] text-gray-400">Simba Academy, Nakuru</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('PARENT')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'PARENT'
                    ? 'border-teal-400 bg-teal-950/80 ring-2 ring-teal-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-teal-700'
                }`}
              >
                <span className="text-3xl">🦉</span>
                <div>
                  <h4 className="text-xs font-black text-white">Mama Amina</h4>
                  <span className="text-[10px] text-teal-400 font-bold block">PARENT PORTAL</span>
                  <span className="text-[10px] text-gray-400">Home coaching & progress</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('TEACHER')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'TEACHER'
                    ? 'border-blue-400 bg-blue-950/80 ring-2 ring-blue-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-blue-700'
                }`}
              >
                <span className="text-3xl">🦁</span>
                <div>
                  <h4 className="text-xs font-black text-white">Mwalimu Ochieng</h4>
                  <span className="text-[10px] text-blue-400 font-bold block">TEACHER PORTAL</span>
                  <span className="text-[10px] text-gray-400">Grade 4 Simba Champions</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickSwitch('ADMIN')}
                className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                  currentUser?.role === 'ADMIN'
                    ? 'border-purple-400 bg-purple-950/80 ring-2 ring-purple-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-purple-700'
                }`}
              >
                <span className="text-3xl">🦅</span>
                <div>
                  <h4 className="text-xs font-black text-white">CBE Admin Wanjala</h4>
                  <span className="text-[10px] text-purple-400 font-bold block">CONTENT ADMIN</span>
                  <span className="text-[10px] text-gray-400">Curriculum approval pipeline</span>
                </div>
              </button>
            </div>

            {currentUser && onLogout && (
              <div className="pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onLogout();
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-xl border border-rose-500/40 hover:bg-rose-950/40 text-rose-300 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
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
              <label className="text-xs text-gray-300 font-bold block mb-1">Student Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Juma Mwangi"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 font-bold block mb-1">Email / Parent Contact</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. juma@jifuno.ke"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-gray-300 font-bold">Password / PIN (min 6 characters)</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] text-emerald-400 hover:underline cursor-pointer"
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
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-300 font-bold block mb-1">Select Grade</label>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs"
                >
                  {grades.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-300 font-bold block mb-1">Kenyan County</label>
                <select
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs"
                >
                  {KENYAN_COUNTIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-300 font-bold block mb-1">School Name</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Nairobi Primary School"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs"
              />
            </div>

            {/* Choose Avatar */}
            <div>
              <label className="text-xs text-gray-300 font-bold block mb-1.5">Choose Your Mascot Avatar</label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {Object.values(AVATARS).map(av => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setSelectedAvatar(av.id)}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 transition-all ${
                      selectedAvatar === av.id
                        ? 'border-2 border-amber-400 bg-amber-500/20 scale-110 shadow-md'
                        : 'border border-slate-700 bg-slate-950 opacity-60 hover:opacity-100'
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
                  className="mt-0.5 w-4 h-4 rounded border-emerald-800 bg-slate-950 text-emerald-500 focus:ring-emerald-400 focus:ring-offset-slate-900 cursor-pointer accent-emerald-500 shrink-0"
                />
                <span className="text-[11px] leading-relaxed text-gray-300">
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
                    className="text-emerald-400 hover:text-emerald-300 underline font-semibold cursor-pointer inline"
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
                    className="text-emerald-400 hover:text-emerald-300 underline font-semibold cursor-pointer inline"
                  >
                    Privacy Policy
                  </button>.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !agreedToTerms}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
              <label className="text-xs text-gray-300 font-bold block mb-1">Account Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. amina@jifuno.ke"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-gray-300 font-bold">Password / PIN</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] text-emerald-400 hover:underline cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password or PIN"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-xl transition-all cursor-pointer"
            >
              Log in
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode('RESET');
              }}
              className="block mx-auto text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </form>
        )}

        {onOpenLoginPage && (
          <div className="pt-2 border-t border-slate-800 text-center space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLoginPage();
              }}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5 mx-auto cursor-pointer hover:underline"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Open the full log in page</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Legal links footer */}
        <div className="flex items-center justify-center gap-3 text-[11px] text-gray-400 pt-1 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
              if (onNavigateLegal) onNavigateLegal('privacy');
              else window.location.href = '/privacy';
            }}
            className="hover:text-emerald-400 underline cursor-pointer"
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
            className="hover:text-emerald-400 underline cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </div>
    </div>
  );
};
