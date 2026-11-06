import React from 'react';
import { UserPlus, LogIn, ArrowRight, ShieldCheck } from 'lucide-react';

export interface ParentAccountChoiceStepProps {
  onCreateParentAccount: () => void;
  onParentLogin: () => void;
  onGoogleAuth?: () => void;
  loading?: boolean;
}

export const ParentAccountChoiceStep: React.FC<ParentAccountChoiceStepProps> = ({
  onCreateParentAccount,
  onParentLogin,
  onGoogleAuth,
  loading = false,
}) => {
  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Parent / Guardian</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Parent &amp; Family Account
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          One parent account manages all your children&apos;s learning profiles.
        </p>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          disabled={loading}
          onClick={onCreateParentAccount}
          className="w-full p-4 sm:p-5 rounded-2xl border-2 border-emerald-600 bg-emerald-50/50 hover:bg-emerald-50 text-left transition-all flex items-center gap-4 cursor-pointer shadow-xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <UserPlus className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-base text-slate-900">
              Create Parent Account
            </div>
            <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Register as a parent or guardian and add learner profiles for Grades 3–6.
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" />
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onParentLogin}
          className="w-full p-4 sm:p-5 rounded-2xl border-2 border-stone-200 bg-white hover:border-emerald-400 hover:bg-stone-50/60 text-left transition-all flex items-center gap-4 cursor-pointer shadow-2xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 border border-amber-300 flex items-center justify-center shrink-0">
            <LogIn className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-base text-slate-900">
              Parent Login
            </div>
            <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Sign in with your Email &amp; Password or Phone Number &amp; 4-digit PIN.
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      </div>

      {onGoogleAuth && (
        <div className="space-y-3 pt-1">
          <div className="relative flex items-center justify-center">
            <div className="border-t border-stone-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              or
            </span>
            <div className="border-t border-stone-200 w-full" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onGoogleAuth}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-2xl bg-white hover:bg-stone-50 border border-stone-300 text-slate-700 font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-2xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>
      )}
    </div>
  );
};
