import React, { useState, useEffect } from 'react';
import {
  generateParentMathChallenge,
  verifyParentMathAnswer,
  isParentGateUnlocked,
  unlockParentGate,
  recordParentGateFailure,
  getParentGateLockoutRemainingMs,
  getParentGateFailedAttempts,
  resetParentGateFailures,
  PARENT_GATE_MAX_WRONG,
  ParentMathChallenge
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
  const [challenge, setChallenge] = useState<ParentMathChallenge>(() => generateParentMathChallenge());
  const [inputAnswer, setInputAnswer] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedTries, setFailedTries] = useState<number>(() => getParentGateFailedAttempts());
  const [lockoutSec, setLockoutSec] = useState<number>(() =>
    Math.ceil(getParentGateLockoutRemainingMs() / 1000)
  );

  useEffect(() => {
    setIsUnlocked(isParentGateUnlocked());
  }, []);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil(getParentGateLockoutRemainingMs() / 1000);
      setLockoutSec(rem);
      if (rem <= 0) {
        setFailedTries(0);
        setErrorMsg(null);
        setChallenge(generateParentMathChallenge());
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [lockoutSec]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const activeRem = Math.ceil(getParentGateLockoutRemainingMs() / 1000);
    if (activeRem > 0) {
      setLockoutSec(activeRem);
      return;
    }

    setErrorMsg(null);
    const ok = verifyParentMathAnswer(inputAnswer, challenge);
    if (ok) {
      sound.playCorrect();
      resetParentGateFailures();
      unlockParentGate();
      setIsUnlocked(true);
      return;
    }

    sound.playIncorrect();
    const failState = recordParentGateFailure();
    setInputAnswer('');
    setChallenge(generateParentMathChallenge());

    if (failState.remainingMs > 0) {
      const sec = Math.ceil(failState.remainingMs / 1000);
      setLockoutSec(sec);
      setFailedTries(PARENT_GATE_MAX_WRONG);
      setErrorMsg(
        language === 'sw'
          ? `Umejibu vibaya mara 3. Tafadhali subiri sekunde ${sec}.`
          : `Too many wrong tries. Please wait ${sec} seconds before trying again.`
      );
    } else {
      setFailedTries(failState.failedAttempts);
      setErrorMsg(
        language === 'sw'
          ? `Jibu si sahihi (${failState.failedAttempts}/${PARENT_GATE_MAX_WRONG}). Jaribu swali jipya.`
          : `Incorrect answer (${failState.failedAttempts}/${PARENT_GATE_MAX_WRONG}). Try this new question.`
      );
    }
  };

  if (isUnlocked) {
    return <>{children}</>;
  }

  const isLockedOut = lockoutSec > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || (language === 'sw' ? 'Sehemu ya Mzazi' : 'Grown-Ups Only')}
      className="p-6 rounded-3xl bg-app-card border-2 border-app-line shadow-2xl max-w-md mx-auto space-y-5 text-app-text"
    >
      <div className="text-center space-y-1.5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-app-surface border border-app-line flex items-center justify-center text-2xl font-black text-app-primary">
          PG
        </div>
        <h2 className="text-xl font-black text-app-text">
          {title || (language === 'sw' ? 'Sehemu ya Mzazi / Mlezi Pekee' : 'Grown-Ups Only')}
        </h2>
        <p className="text-sm text-app-text-muted">
          {description ||
            (actionDescription
              ? language === 'sw'
                ? `Mzazi au mlezi ajibu swali hili la hesabu ili ${actionDescription}.`
                : `Ask a parent or guardian to solve this quick maths question to ${actionDescription}.`
              : language === 'sw'
              ? 'Mzazi au mlezi ajibu swali hili la hesabu kuendelea.'
              : 'Ask a parent or guardian to answer this maths check to continue.')}
        </p>
      </div>

      {/* Randomised Adult Math Challenge (Strictly NO hints) */}
      <div className="p-4 rounded-2xl bg-app-surface border border-app-line text-center space-y-2">
        <span className="text-xs font-bold text-app-text-muted uppercase tracking-wider block">
          {language === 'sw' ? 'Kokotoa jawabu:' : 'Solve without a hint:'}
        </span>
        <div className="text-3xl font-black text-app-primary tracking-wide select-none py-1 tabular-nums">
          {challenge.expression} = ?
        </div>
      </div>

      {(errorMsg || isLockedOut) && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-error-soft border border-app-line text-error-soft-text text-xs font-bold text-center"
        >
          {isLockedOut
            ? language === 'sw'
              ? `Imefungwa kwa sekunde ${lockoutSec} baada ya majibu 3 yasiyo sahihi.`
              : `Locked for ${lockoutSec}s after 3 wrong tries.`
            : errorMsg}
        </div>
      )}

      {!isLockedOut && failedTries > 0 && !errorMsg && (
        <p className="text-xs text-center font-bold text-app-text-muted">
          Attempts used: {failedTries} / {PARENT_GATE_MAX_WRONG}
        </p>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label htmlFor="parent-gate-math-input" className="sr-only">
            {language === 'sw' ? 'Weka jibu la hesabu' : 'Enter maths answer'}
          </label>
          <input
            id="parent-gate-math-input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            disabled={isLockedOut}
            value={inputAnswer}
            onChange={e => setInputAnswer(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder={language === 'sw' ? 'Andika jibu...' : 'Type answer...'}
            className="w-full min-h-[52px] px-4 rounded-xl bg-app-bg border-2 border-app-line text-app-text text-center text-xl font-bold tracking-wider focus:outline-none focus:border-app-primary disabled:opacity-50"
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
              className="flex-1 min-h-[48px] py-3 px-4 rounded-xl border-2 border-app-line bg-app-card hover:bg-app-surface text-app-text text-sm font-bold cursor-pointer flex items-center justify-center"
            >
              {language === 'sw' ? 'Ghairi' : 'Cancel'}
            </button>
          )}

          <button
            type="submit"
            disabled={isLockedOut}
            className="flex-1 min-h-[48px] py-3 px-4 rounded-xl bg-app-primary text-white font-black text-sm uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {language === 'sw' ? 'Thibitisha' : 'Verify'}
          </button>
        </div>
      </form>
    </div>
  );
};
