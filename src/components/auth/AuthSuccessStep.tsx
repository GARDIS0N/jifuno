import React from 'react';
import { User } from '../../types/cbe.js';
import { CheckCircle2, ArrowRight } from 'lucide-react';

export interface AuthSuccessStepProps {
  user: User;
  message?: string | null;
  onProceedNow: () => void;
}

export const AuthSuccessStep: React.FC<AuthSuccessStepProps> = ({
  user,
  message,
  onProceedNow,
}) => {
  const destinationName =
    user.role === 'PARENT'
      ? 'Parent Portal'
      : user.role === 'TEACHER'
      ? 'Teacher Dashboard'
      : user.role === 'ADMIN'
      ? 'Admin Control Panel'
      : 'Learner Dashboard';

  return (
    <div className="py-6 text-center space-y-5" role="status" aria-live="polite">
      <div className="w-16 h-16 rounded-3xl bg-emerald-100 border-2 border-amber-400 text-emerald-700 flex items-center justify-center mx-auto shadow-md shadow-emerald-600/10">
        <CheckCircle2 className="w-9 h-9 text-emerald-600" />
      </div>

      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
          <span>✨</span>
          <span>Hongera! You’re signed in</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          Welcome, {user.name}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          {message || `Opening your ${destinationName}...`}
        </p>
      </div>

      <button
        type="button"
        onClick={onProceedNow}
        className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span>Continue to {destinationName}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
