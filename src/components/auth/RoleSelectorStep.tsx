import React from 'react';
import { UserRole } from '../../types/cbe.js';
import { ArrowRight, Check } from 'lucide-react';

export interface RoleOption {
  role: UserRole;
  title: string;
  subtitle: string;
  icon: string;
  badge?: string;
}

export interface RoleSelectorStepProps {
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onContinue: () => void;
  onChooseParent?: () => void;
  onChooseLearner?: () => void;
  onAlreadyHaveAccount?: () => void;
  flowMode: 'SIGNIN' | 'SIGNUP';
  onToggleFlowMode: () => void;
  onGoogleAuth?: () => void;
  loading?: boolean;
  errorMsg?: string | null;
}

const PRIMARY_ROLES: RoleOption[] = [
  {
    role: 'PARENT',
    title: "I'm a Parent / Guardian",
    subtitle: 'Create a family account, manage learner profiles & track progress',
    icon: '🦉',
    badge: 'Parent / Guardian',
  },
  {
    role: 'STUDENT',
    title: "I'm a Learner",
    subtitle: 'Tap your avatar & enter your 4-digit PIN to start Grades 3–6 quests',
    icon: '🐆',
    badge: 'Grades 3–6',
  },
];

export const RoleSelectorStep: React.FC<RoleSelectorStepProps> = ({
  selectedRole,
  onSelectRole,
  onContinue,
  onChooseParent,
  onChooseLearner,
  onAlreadyHaveAccount,
  loading = false,
  errorMsg = null,
}) => {
  return (
    <div className="space-y-6">
      {/* Screen 1: Welcome Header */}
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/90 border border-amber-300/80 text-amber-900 text-xs font-bold">
          <span>☀️</span>
          <span>Learn. Play. Grow.</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Welcome to Jifuno
        </h1>
        <p className="text-sm text-slate-600 font-medium">
          Choose how you want to continue.
        </p>
      </div>

      {/* Contextual Error */}
      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2.5"
        >
          <span className="text-base shrink-0">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two Prominent Options: I'm a Parent / Guardian & I'm a Learner */}
      <div
        role="radiogroup"
        aria-label="Choose how you want to continue"
        className="grid grid-cols-1 gap-3.5"
      >
        {PRIMARY_ROLES.map((option) => {
          const isSelected = selectedRole === option.role;
          return (
            <button
              key={option.role}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={loading}
              onClick={() => {
                onSelectRole(option.role);
                if (option.role === 'PARENT' && onChooseParent) {
                  onChooseParent();
                } else if (option.role === 'STUDENT' && onChooseLearner) {
                  onChooseLearner();
                }
              }}
              className={`group relative p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40 flex items-center gap-4 ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/60 shadow-md shadow-emerald-900/5'
                  : 'border-stone-200 bg-white hover:border-emerald-400 hover:bg-stone-50/60'
              }`}
            >
              <div
                className={`w-13 h-13 rounded-2xl flex items-center justify-center text-2xl shrink-0 transition-transform group-hover:scale-105 ${
                  isSelected
                    ? 'bg-amber-400/25 border border-amber-400/60'
                    : 'bg-stone-100 border border-stone-200/80'
                }`}
              >
                {option.icon}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base sm:text-lg text-slate-900">
                    {option.title}
                  </span>
                  {option.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-stone-100 text-slate-600'
                      }`}
                    >
                      {option.badge}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  {option.subtitle}
                </div>
              </div>

              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-700'
                }`}
              >
                {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : <ArrowRight className="w-4 h-4" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle Link Below Options: Already have an account? Log in. */}
      <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
        <button
          type="button"
          onClick={() => {
            if (onAlreadyHaveAccount) {
              onAlreadyHaveAccount();
            } else {
              onContinue();
            }
          }}
          className="font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-4 cursor-pointer"
        >
          Already have an account? Log in.
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectRole('TEACHER');
            onContinue();
          }}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          Educator / Teacher Portal →
        </button>
      </div>
    </div>
  );
};
