import React from 'react';
import { UserRole } from '../../types/cbe.js';
import { ArrowRight, Mail, Phone, User as UserIcon } from 'lucide-react';

export interface IdentifierStepProps {
  flowMode: 'SIGNIN' | 'SIGNUP';
  selectedRole: UserRole;
  loginMode: 'email' | 'phone';
  onChangeLoginMode: (mode: 'email' | 'phone') => void;
  email: string;
  onChangeEmail: (val: string) => void;
  phone: string;
  onChangePhone: (val: string) => void;
  fullName?: string;
  onChangeFullName?: (val: string) => void;
  onContinue: (e: React.FormEvent) => void;
  errorMsg?: string | null;
}

export const IdentifierStep: React.FC<IdentifierStepProps> = ({
  flowMode,
  selectedRole,
  loginMode,
  onChangeLoginMode,
  email,
  onChangeEmail,
  phone,
  onChangePhone,
  fullName = '',
  onChangeFullName,
  onContinue,
  errorMsg = null,
}) => {
  const roleLabel =
    selectedRole === 'PARENT'
      ? 'Parent'
      : selectedRole === 'TEACHER'
      ? 'Teacher'
      : 'Learner';

  return (
    <form onSubmit={onContinue} className="space-y-5" noValidate>
      {/* Focused Step Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
          <span>{selectedRole === 'PARENT' ? '🦉' : selectedRole === 'TEACHER' ? '🦁' : '🐆'}</span>
          <span>{roleLabel} Account</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          {flowMode === 'SIGNIN'
            ? loginMode === 'phone'
              ? 'Enter parent phone number'
              : 'Enter your email address'
            : 'Tell us who is joining'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          {flowMode === 'SIGNIN'
            ? loginMode === 'phone'
              ? 'Use the Kenyan mobile number linked during onboarding.'
              : 'Use the email address connected to your Jifuno account.'
            : 'We will use this to save learning progress and streaks.'}
        </p>
      </div>

      {/* Sign-In Identifier Method Toggle (Email vs Parent Phone) */}
      {flowMode === 'SIGNIN' && (
        <div
          role="tablist"
          aria-label="Choose sign-in identifier type"
          className="grid grid-cols-2 gap-1.5 p-1 bg-stone-100 rounded-2xl border border-stone-200/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'email'}
            onClick={() => onChangeLoginMode('email')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              loginMode === 'email'
                ? 'bg-white text-emerald-800 shadow-xs border border-stone-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Address</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'phone'}
            onClick={() => onChangeLoginMode('phone')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              loginMode === 'phone'
                ? 'bg-white text-emerald-800 shadow-xs border border-stone-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Parent Phone</span>
          </button>
        </div>
      )}

      {/* Contextual Error Banner */}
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

      {/* Sign-Up Name & Phone Fields (Parent / Guardian Registration) */}
      {flowMode === 'SIGNUP' && onChangeFullName && (
        <>
          <div className="space-y-1.5">
            <label
              htmlFor="jifuno-auth-fullname"
              className="block text-xs font-bold text-slate-700"
            >
              {selectedRole === 'TEACHER' ? 'Educator Full Name' : 'Parent / Guardian Full Name'}
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="jifuno-auth-fullname"
                type="text"
                required
                autoFocus
                autoComplete="name"
                value={fullName}
                onChange={(e) => onChangeFullName(e.target.value)}
                placeholder="e.g. Grace Kiprono"
                className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="jifuno-signup-phone"
              className="block text-xs font-bold text-slate-700"
            >
              Phone Number (M-PESA &amp; Account Recovery)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="jifuno-signup-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => onChangePhone(e.target.value)}
                placeholder="e.g. 0712 345 678"
                className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
              />
            </div>
          </div>
        </>
      )}

      {/* Email or Phone Input */}
      {flowMode === 'SIGNIN' && loginMode === 'phone' ? (
        <div className="space-y-1.5">
          <label
            htmlFor="jifuno-auth-phone"
            className="block text-xs font-bold text-slate-700"
          >
            Parent / Guardian Phone Number
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="jifuno-auth-phone"
              type="tel"
              inputMode="tel"
              required
              autoFocus
              autoComplete="tel"
              value={phone}
              onChange={(e) => onChangePhone(e.target.value)}
              placeholder="e.g. 0712 345 678"
              className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label
            htmlFor="jifuno-auth-email"
            className="block text-xs font-bold text-slate-700"
          >
            {selectedRole === 'STUDENT' && flowMode === 'SIGNUP'
              ? 'Parent or Learner Email Address'
              : 'Email Address'}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="jifuno-auth-email"
              type="email"
              inputMode="email"
              required
              autoFocus={flowMode === 'SIGNIN'}
              autoComplete="email"
              value={email}
              onChange={(e) => onChangeEmail(e.target.value)}
              placeholder={
                selectedRole === 'PARENT'
                  ? 'e.g. parent@jifuno.ke'
                  : selectedRole === 'TEACHER'
                  ? 'e.g. teacher@jifuno.ke'
                  : 'e.g. amina@jifuno.ke'
              }
              className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-2xl bg-stone-50/70 border border-stone-300 focus:bg-white focus:border-emerald-600 focus:ring-3 focus:ring-emerald-500/15 text-slate-900 text-sm outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>
      )}

      {/* Primary Step 2 CTA */}
      <button
        type="submit"
        className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
      >
        <span>Continue</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
};
