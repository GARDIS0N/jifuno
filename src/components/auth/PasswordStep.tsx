import React, { useState } from 'react';
import { Grade, UserRole } from '../../types/cbe.js';
import { AVATARS } from '../../utils/avatars.js';
import { Eye, EyeOff, Lock, Sparkles, ChevronDown, ChevronUp, KeyRound } from 'lucide-react';

export interface PasswordStepProps {
  flowMode: 'SIGNIN' | 'SIGNUP';
  selectedRole: UserRole;
  loginMode: 'email' | 'phone';
  identifierDisplay: string;
  onEditIdentifier: () => void;
  // Sign-In password / PIN
  password: string;
  onChangePassword: (val: string) => void;
  pin: string;
  onChangePin: (val: string) => void;
  rememberMe: boolean;
  onChangeRememberMe: (val: boolean) => void;
  // Sign-Up fields
  grades: Grade[];
  gradeId: string;
  onChangeGradeId: (val: string) => void;
  avatar: string;
  onChangeAvatar: (val: string) => void;
  county: string;
  onChangeCounty: (val: string) => void;
  counties: string[];
  schoolName: string;
  onChangeSchoolName: (val: string) => void;
  agreedToTerms: boolean;
  onChangeAgreedToTerms: (val: boolean) => void;
  // Actions
  onSubmit: (e: React.FormEvent) => void;
  onForgotPassword?: () => Promise<void> | void;
  onNavigateLegal?: (doc: 'privacy' | 'terms') => void;
  loading: boolean;
  errorMsg?: string | null;
  successMsg?: string | null;
}

export const PasswordStep: React.FC<PasswordStepProps> = ({
  flowMode,
  selectedRole,
  loginMode,
  identifierDisplay,
  onEditIdentifier,
  password,
  onChangePassword,
  pin,
  onChangePin,
  rememberMe,
  onChangeRememberMe,
  grades,
  gradeId,
  onChangeGradeId,
  avatar,
  onChangeAvatar,
  county,
  onChangeCounty,
  counties,
  schoolName,
  onChangeSchoolName,
  agreedToTerms,
  onChangeAgreedToTerms,
  onSubmit,
  onForgotPassword,
  onNavigateLegal,
  loading,
  errorMsg,
  successMsg,
}) => {
  const [showSecret, setShowSecret] = useState(false);
  const [isRecoveryView, setIsRecoveryView] = useState(false);
  const [showSchoolDetails, setShowSchoolDetails] = useState(false);

  // Focused Forgot Password Recovery View
  if (flowMode === 'SIGNIN' && isRecoveryView) {
    return (
      <div className="space-y-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
            <KeyRound className="w-3 h-3" />
            <span>Password Recovery</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Reset your password
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            We will send a password recovery link to your account email.
          </p>
        </div>

        {/* Account Summary Pill */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-100 border border-stone-200/80 text-xs">
          <span className="font-bold text-slate-700 truncate">{identifierDisplay}</span>
          <button
            type="button"
            onClick={onEditIdentifier}
            className="text-emerald-700 hover:text-emerald-800 font-bold underline cursor-pointer shrink-0 ml-2"
          >
            Change
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            aria-live="polite"
            className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
          >
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
          >
            <span>✉️</span>
            <span>{successMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => onForgotPassword && onForgotPassword()}
          className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <span>Send Reset Link</span>
          )}
        </button>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setIsRecoveryView(false)}
            className="text-xs font-bold text-slate-500 hover:text-emerald-700 cursor-pointer"
          >
            ← Back to password sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {/* Step Header */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          {flowMode === 'SIGNIN'
            ? loginMode === 'phone'
              ? 'Enter your 4-digit PIN'
              : 'Enter your password'
            : selectedRole === 'STUDENT'
            ? 'Set up learner profile & password'
            : 'Secure your account'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          {flowMode === 'SIGNIN'
            ? 'Almost there — verify your credentials to continue.'
            : 'Choose a password or 6-character PIN to protect your account.'}
        </p>
      </div>

      {/* Identifier Summary Chip */}
      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-100/90 border border-stone-200/80 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-bold text-slate-700 truncate">{identifierDisplay}</span>
        </div>
        <button
          type="button"
          onClick={onEditIdentifier}
          className="text-emerald-700 hover:text-emerald-800 font-bold underline cursor-pointer shrink-0 ml-2"
        >
          Change
        </button>
      </div>

      {/* Contextual Error / Success Feedback */}
      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
        >
          <span className="shrink-0">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
        >
          <span className="shrink-0">🎉</span>
          <span>{successMsg}</span>
        </div>
      )}

      {/* SIGN-IN: Phone 4-Digit PIN */}
      {flowMode === 'SIGNIN' && loginMode === 'phone' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="jifuno-auth-pin" className="text-xs font-bold text-slate-700">
                4-Digit Parent PIN
              </label>
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSecret ? 'Hide PIN' : 'Show PIN'}</span>
              </button>
            </div>
            <input
              id="jifuno-auth-pin"
              type={showSecret ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              required
              autoFocus
              value={pin}
              onChange={(e) => onChangePin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="••••"
              className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-lg tracking-[0.5em] text-center font-mono outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => onChangeRememberMe(e.target.checked)}
              className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
            />
            <span>Remember on this device</span>
          </label>
        </div>
      )}

      {/* SIGN-IN: Email Password / PIN */}
      {flowMode === 'SIGNIN' && loginMode === 'email' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="jifuno-auth-password" className="text-xs font-bold text-slate-700">
                Password / PIN
              </label>
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSecret ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="jifuno-auth-password"
                type={showSecret ? 'text' : 'password'}
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="Enter your password or PIN"
                className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => onChangeRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
              />
              <span>Remember me</span>
            </label>

            {onForgotPassword && (
              <button
                type="button"
                onClick={() => setIsRecoveryView(true)}
                className="font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-2 cursor-pointer"
              >
                Forgot password?
              </button>
            )}
          </div>
        </div>
      )}

      {/* SIGN-UP: Learner Grade + Avatar + Password + Consent */}
      {flowMode === 'SIGNUP' && (
        <div className="space-y-4">
          {selectedRole === 'STUDENT' && (
            <>
              {/* Grade Pill Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Select CBC Grade
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {grades.map((g) => {
                    const isSelected = g.id === gradeId;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeGradeId(g.id)}
                        className={`py-2.5 px-3 rounded-2xl border text-xs font-extrabold transition-all cursor-pointer ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                            : 'border-stone-200 bg-stone-50 text-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Safari Avatar Picker */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Choose Safari Mascot
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {Object.values(AVATARS).map((av) => {
                    const isSelected = avatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => onChangeAvatar(av.id)}
                        className={`p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-400/40 scale-105'
                            : 'border-stone-200 bg-stone-50/60 hover:border-stone-300'
                        }`}
                      >
                        <div className="text-xl">{av.emoji}</div>
                        <div className="text-[10px] font-bold text-slate-600 truncate mt-0.5">
                          {av.name.split(' ')[0]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Collapsible School & County Details */}
              <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSchoolDetails(!showSchoolDetails)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>School & County ({county}) • Optional</span>
                  {showSchoolDetails ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {showSchoolDetails && (
                  <div className="p-3.5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-stone-200/60">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">County</label>
                      <select
                        value={county}
                        onChange={(e) => onChangeCounty(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-stone-300 text-slate-800 text-xs outline-none"
                      >
                        {counties.map((c) => (
                          <option key={c} value={c}>
                            {c} County
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">School Name</label>
                      <input
                        type="text"
                        value={schoolName}
                        onChange={(e) => onChangeSchoolName(e.target.value)}
                        placeholder="e.g. Simba Primary Academy"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-stone-300 text-slate-800 text-xs outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Sign-Up Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="jifuno-signup-password"
                className="text-xs font-bold text-slate-700"
              >
                Password / PIN (min 6 characters)
              </label>
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSecret ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="jifuno-signup-password"
                type={showSecret ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="Create a password or 6-digit PIN"
                className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Parental Consent Checkbox (Kenya DPA 2019) */}
          <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 cursor-pointer text-left select-none">
            <input
              type="checkbox"
              required
              checked={agreedToTerms}
              onChange={(e) => onChangeAgreedToTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-emerald-600 cursor-pointer shrink-0"
            />
            <span className="text-[11px] leading-relaxed text-slate-600">
              I am a parent or guardian (or have parental permission) and agree to the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateLegal) onNavigateLegal('terms');
                  else window.location.href = '/terms';
                }}
                className="text-emerald-700 hover:text-emerald-800 underline font-bold cursor-pointer inline"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateLegal) onNavigateLegal('privacy');
                  else window.location.href = '/privacy';
                }}
                className="text-emerald-700 hover:text-emerald-800 underline font-bold cursor-pointer inline"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>
        </div>
      )}

      {/* Single Primary Submit CTA */}
      <button
        type="submit"
        disabled={loading || (flowMode === 'SIGNUP' && !agreedToTerms)}
        className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
      >
        {loading ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : flowMode === 'SIGNIN' ? (
          <span>Sign In to Jifuno</span>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Start Learning on Jifuno</span>
          </>
        )}
      </button>
    </form>
  );
};
