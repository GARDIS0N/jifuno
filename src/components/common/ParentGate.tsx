import React, { useState, useEffect } from 'react';
import {
  generateParentGateChallenge,
  verifyParentGateAnswer,
  isParentGateUnlocked,
  unlockParentGate,
  ParentGateChallenge
} from '../../utils/parentGate.js';
import { sound } from '../../utils/soundEffects.js';

interface ParentGateProps {
  children: React.ReactNode;
  language?: 'en' | 'sw';
  onCancel?: () => void;
  title?: string;
  description?: string;
  actionDescription?: string;
}

export const ParentGate: React.FC<ParentGateProps> = ({
  children,
  language = 'en',
  onCancel,
  title,
  description,
  actionDescription
}) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isParentGateUnlocked());
  const [challenge, setChallenge] = useState<ParentGateChallenge>(() => generateParentGateChallenge(language));
  const [inputAnswer, setInputAnswer] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsUnlocked(isParentGateUnlocked());
  }, []);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const ok = verifyParentGateAnswer(inputAnswer, challenge);
    if (ok) {
      sound.playCorrect();
      unlockParentGate();
      setIsUnlocked(true);
    } else {
      sound.playIncorrect();
      setErrorMsg(
        language === 'sw'
          ? 'Jibu si sahihi. Tafadhali jaribu tena au weka PIN yako ya tarakimu 4.'
          : 'Incorrect answer. Please try again or enter your 4-digit Parent PIN.'
      );
      setInputAnswer('');
      // Refresh challenge for safety
      setChallenge(generateParentGateChallenge(language));
    }
  };

  // If already unlocked, render children seamlessly
  if (isUnlocked) {
    return <>{children}</>;
  }

  return (
    <div className="p-6 rounded-3xl bg-slate-900/95 border-2 border-amber-500/50 shadow-2xl backdrop-blur-md max-w-md mx-auto space-y-5 animate-fade-in text-white">
      {/* Adult Header */}
      <div className="text-center space-y-1.5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-3xl shadow-lg shadow-amber-500/10">
          <span>🔒</span>
        </div>
        <h2 className="text-xl font-black text-white">
          {title || (language === 'sw' ? 'Sehemu ya Mzazi / Mlezi Pekee' : 'Grown-Ups Only')}
        </h2>
        <p className="text-xs text-gray-300">
          {description ||
            (actionDescription
              ? (language === 'sw'
                  ? `Tafadhali thibitisha wewe ni mtu mzima ili ${actionDescription}.`
                  : `Please ask a parent or guardian to verify this to ${actionDescription}.`)
              : (language === 'sw'
                  ? 'Tafadhali thibitisha wewe ni mtu mzima ili kuendelea.'
                  : 'Please ask a parent or guardian to solve this challenge to continue.'))}
        </p>
      </div>

      {/* Challenge Display */}
      <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-2">
        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
          {language === 'sw' ? 'Weka nambari hizi kwa tarakimu:' : 'Enter these numbers in digits:'}
        </span>
        <div className="text-lg font-black text-amber-300 tracking-wide select-none py-1">
          &ldquo;{challenge.displayWords}&rdquo;
        </div>
        <span className="text-[10px] text-gray-400 block">
          {language === 'sw'
            ? '(Au weka PIN ya Mzazi ya tarakimu 4 uliyoweka wakati wa usajili)'
            : '(Or enter your 4-digit Parent PIN from onboarding)'}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-300 text-xs font-bold flex items-center gap-2">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Answer Form with 48px touch targets */}
      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={inputAnswer}
            onChange={e => setInputAnswer(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder={language === 'sw' ? 'Mfano: 732' : 'e.g. 732'}
            className="w-full min-h-[50px] px-4 rounded-xl bg-slate-950 border-2 border-slate-700 text-white text-center text-xl font-mono tracking-widest focus:outline-none focus:border-amber-400 transition-colors"
            autoFocus
            required
          />
        </div>

        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onCancel();
              }}
              className="flex-1 min-h-[48px] py-3 px-4 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-gray-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center"
            >
              {language === 'sw' ? 'Ghairi' : 'Cancel'}
            </button>
          )}

          <button
            type="submit"
            className="flex-1 min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>🔓</span>
            <span>{language === 'sw' ? 'Thibitisha' : 'Verify'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
