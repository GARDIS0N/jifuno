import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface AuthProgressHeaderProps {
  currentStep: number;
  totalSteps: number;
  stepLabel?: string;
  canGoBack: boolean;
  onBack: () => void;
  flowMode: 'SIGNIN' | 'SIGNUP';
}

export const AuthProgressHeader: React.FC<AuthProgressHeaderProps> = ({
  currentStep,
  totalSteps,
  stepLabel,
  canGoBack,
  onBack,
  flowMode,
}) => {
  return (
    <div className="flex items-center justify-between gap-4 pb-2">
      {/* Back Button or Spacer */}
      <div className="w-20 flex items-center">
        {canGoBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back to previous step"
            className="inline-flex items-center gap-1.5 px-3 py-2 -ml-1 rounded-xl text-xs font-bold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/80 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full">
            {flowMode === 'SIGNIN' ? 'Sign In' : 'Join'}
          </span>
        )}
      </div>

      {/* Subtle Step Progress Indicator */}
      <div
        className="flex flex-col items-center gap-1"
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={stepLabel || `Step ${currentStep} of ${totalSteps}`}
      >
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSteps }, (_, index) => {
            const stepNum = index + 1;
            const isCompleted = stepNum < currentStep;
            const isCurrent = stepNum === currentStep;
            return (
              <span
                key={stepNum}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-7 bg-amber-400 shadow-xs'
                    : isCompleted
                    ? 'w-4 bg-emerald-600'
                    : 'w-2.5 bg-stone-200'
                }`}
              />
            );
          })}
        </div>
        <span className="text-[11px] font-semibold text-slate-400">
          Step {currentStep} of {totalSteps}
        </span>
      </div>

      {/* Right alignment balance */}
      <div className="w-20 flex justify-end">
        {stepLabel && (
          <span className="text-[11px] font-semibold text-slate-500 truncate">
            {stepLabel}
          </span>
        )}
      </div>
    </div>
  );
};
