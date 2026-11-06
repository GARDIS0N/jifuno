import React, { useState } from 'react';
import { ShieldCheck, Lock, UserPlus, ArrowLeft, AlertCircle, Sparkles, KeyRound } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { parentService } from '../../services/parentService.js';

export interface LearnerSelectionStepProps {
  hasGuardianSession: boolean;
  guardianName?: string;
  learners: StudentProfile[];
  loading?: boolean;
  onSelectLearner: (learner: StudentProfile) => void;
  onRequireGuardianLogin: () => void;
  onAddLearnerClick?: () => void;
  onOpenParentDashboard?: () => void;
}

const AVATAR_EMOJI_MAP: Record<string, string> = {
  cheetah: '🐆',
  lion: '🦁',
  elephant: '🐘',
  giraffe: '🦒',
  zebra: '🦓',
  owl: '🦉',
  eagle: '🦅',
  monkey: '🐒',
  gazelle: '🦌'
};

function renderAvatar(avatar?: string): string {
  if (!avatar) return '🦁';
  return AVATAR_EMOJI_MAP[avatar.toLowerCase()] || avatar;
}

export const LearnerSelectionStep: React.FC<LearnerSelectionStepProps> = ({
  hasGuardianSession,
  guardianName,
  learners,
  loading = false,
  onSelectLearner,
  onRequireGuardianLogin,
  onAddLearnerClick,
  onOpenParentDashboard
}) => {
  const [selectedLearner, setSelectedLearner] = useState<StudentProfile | null>(null);
  const [pin, setPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  // If guardian session is missing or expired, require guardian login first
  if (!hasGuardianSession) {
    return (
      <div className="space-y-5 text-center py-2 animate-fadeIn">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600 shadow-xs">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Parent or Guardian Sign-In Needed
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-sm mx-auto leading-relaxed">
            Ask a parent or guardian to sign in on this device once so we can show your family&apos;s learner profiles safely.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequireGuardianLogin}
          className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
        >
          <KeyRound className="w-4 h-4" />
          <span>Parent / Guardian Sign In</span>
        </button>
      </div>
    );
  }

  // If a learner is tapped and needs PIN entry
  if (selectedLearner) {
    const handleVerifyPin = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      const cleanPin = pin.replace(/\D/g, '').trim();
      if (selectedLearner.hasLearnerPin && cleanPin.length !== 4) {
        setError('Please enter your 4-digit Learner PIN.');
        return;
      }

      setVerifying(true);
      try {
        const result = await parentService.verifyLearnerPin(selectedLearner.id, cleanPin);
        if (!result.success) {
          setIsLocked(Boolean(result.locked));
          setError(result.error || 'Incorrect 4-digit Learner PIN.');
          setPin('');
          return;
        }
        onSelectLearner(result.student || selectedLearner);
      } catch (err: any) {
        const msg = err?.message || 'Incorrect 4-digit Learner PIN.';
        if (msg.toLowerCase().includes('locked') || msg.includes('429')) {
          setIsLocked(true);
        }
        setError(msg);
        setPin('');
      } finally {
        setVerifying(false);
      }
    };

    return (
      <div className="space-y-5 animate-fadeIn">
        <button
          type="button"
          onClick={() => {
            setSelectedLearner(null);
            setPin('');
            setError(null);
            setIsLocked(false);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Choose a different learner</span>
        </button>

        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-3xl mx-auto shadow-xs mb-2.5">
            {renderAvatar(selectedLearner.avatar)}
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Habari, {selectedLearner.fullName}!
          </h2>
          <p className="text-xs font-semibold text-emerald-700 mt-0.5">
            {selectedLearner.gradeId.replace('grade-', 'Grade ')} • Enter your 4-digit Learner PIN
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleVerifyPin} className="space-y-4">
          <div>
            <label htmlFor="learner-verify-pin" className="sr-only">
              4-Digit Learner PIN
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="learner-verify-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                disabled={isLocked || verifying}
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-slate-300 text-center text-xl font-mono tracking-[0.5em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 disabled:bg-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLocked || verifying || (selectedLearner.hasLearnerPin && pin.length < 4)}
            className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-50"
          >
            {verifying ? 'Opening your dashboard...' : 'Start Learning'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          {guardianName ? `${guardianName}'s Family` : 'Family Learner Profiles'}
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Who is learning today?
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Tap your avatar to open your learning dashboard.
        </p>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs font-semibold text-slate-500">
          Loading your learner profiles...
        </div>
      ) : learners.length === 0 ? (
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">
            No learner profiles have been added yet.
          </p>
          <p className="text-xs text-slate-600">
            A parent or guardian can add learner profiles for Grades 3–6 in less than a minute.
          </p>
          {onAddLearnerClick && (
            <button
              type="button"
              onClick={onAddLearnerClick}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Learner Profile</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {learners.map(learner => (
            <button
              key={learner.id}
              type="button"
              onClick={() => {
                if (learner.hasLearnerPin) {
                  setSelectedLearner(learner);
                  setPin('');
                  setError(null);
                } else {
                  setSelectedLearner(learner);
                }
              }}
              className="group p-4 rounded-2xl border-2 border-slate-200/90 bg-white hover:border-emerald-500 hover:bg-emerald-50/30 transition-all text-left flex items-center gap-3.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <div className="w-13 h-13 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform">
                {renderAvatar(learner.avatar)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold text-slate-900 text-base truncate">
                  {learner.fullName}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                    {learner.gradeId.replace('grade-', 'Grade ')}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> PIN
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
        {onAddLearnerClick && (
          <button
            type="button"
            onClick={onAddLearnerClick}
            className="font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add another learner</span>
          </button>
        )}
        {onOpenParentDashboard && (
          <button
            type="button"
            onClick={onOpenParentDashboard}
            className="font-semibold text-slate-600 hover:text-slate-900 ml-auto"
          >
            Parent Dashboard →
          </button>
        )}
      </div>
    </div>
  );
};
