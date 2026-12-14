import React, { useEffect, useState } from 'react';
import {
  PASSWORD_RESET_CODE_TTL_MS,
  sendPasswordResetCode,
  verifyPasswordResetCode,
  completePasswordReset,
  cancelPasswordReset
} from '../../services/supabaseClient.js';

type Step = 'EMAIL' | 'CODE' | 'NEW_PASSWORD';

interface Props {
  initialEmail?: string;
  initialStep?: Step;
  /** 'dark' for the learner/parent screens, 'light' for the admin card. */
  variant?: 'dark' | 'light';
  /** Called after the new password is saved. */
  onDone: (message: string) => void;
  onCancel: () => void;
}

const RESEND_COOLDOWN_S = 60;

const THEME = {
  dark: {
    label: 'text-xs font-bold text-app-text block mb-1',
    input:
      'w-full px-4 py-3 rounded-2xl bg-app-bg border border-app-line focus:border-app-primary text-app-text text-sm outline-none placeholder:text-app-text-muted/60',
    button:
      'w-full py-3.5 px-4 rounded-2xl bg-app-primary hover:bg-app-primary-hover text-white font-black text-sm disabled:opacity-50 cursor-pointer',
    muted: 'text-xs text-app-text-muted',
    link: 'text-xs text-app-primary hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline font-semibold',
    error: 'p-3 rounded-xl bg-error-soft border border-error-soft-border text-error-soft-text text-xs',
    ok: 'p-3 rounded-xl bg-success-soft border border-success-soft-border text-success-soft-text text-xs'
  },
  light: {
    label: 'block text-xs font-bold text-app-text uppercase tracking-wider mb-1.5',
    input:
      'w-full px-4 py-3 rounded-xl border border-app-line focus:outline-none focus:border-app-primary text-sm bg-app-surface text-app-text placeholder:text-app-text-muted/60',
    button:
      'w-full py-3.5 px-4 bg-app-primary hover:bg-app-primary-hover text-white font-bold rounded-2xl text-sm disabled:opacity-50 cursor-pointer',
    muted: 'text-xs text-app-text-muted',
    link: 'text-xs text-app-primary hover:underline font-bold cursor-pointer disabled:opacity-40',
    error: 'p-3 rounded-xl bg-error-soft border border-error-soft-border text-error-soft-text text-xs',
    ok: 'p-3 rounded-xl bg-success-soft border border-success-soft-border text-success-soft-text text-xs'
  }
} as const;

export const PasswordResetFlow: React.FC<Props> = ({
  initialEmail = '',
  initialStep = 'EMAIL',
  variant = 'dark',
  onDone,
  onCancel
}) => {
  const t = THEME[variant];
  const [step, setStep] = useState<Step>(initialStep);
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const [sentAt, setSentAt] = useState<number | null>(null);
  const cooldown = sentAt ? Math.max(0, RESEND_COOLDOWN_S - Math.floor((now - sentAt) / 1000)) : 0;
  const msLeft = expiresAt ? Math.max(0, expiresAt - now) : 0;
  const codeExpired = step === 'CODE' && expiresAt !== null && msLeft === 0;
  const mm = String(Math.floor(msLeft / 60000)).padStart(1, '0');
  const ss = String(Math.floor((msLeft % 60000) / 1000)).padStart(2, '0');

  const send = async () => {
    setError(null);
    setInfo(null);
    const clean = email.trim();
    if (!clean) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await sendPasswordResetCode(clean);
      if (err && (err.message?.includes('429') || err.message?.toLowerCase().includes('rate limit'))) {
        setError('Too many requests. Please wait a minute before asking for another code.');
        return;
      }
      // Same message whether or not the account exists (no account enumeration).
      const t0 = Date.now();
      setSentAt(t0);
      setExpiresAt(t0 + PASSWORD_RESET_CODE_TTL_MS);
      setCode('');
      setStep('CODE');
      setInfo('If an account matches that email, a one-time code has been sent. It expires in 10 minutes.');
    } catch (e: any) {
      setError(e?.message || 'Could not send the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (codeExpired) {
      setError('This code has expired. Please request a new one.');
      return;
    }
    const clean = code.replace(/\s+/g, '');
    if (!/^\d{6,10}$/.test(clean)) {
      setError('Enter the numeric code from your email.');
      return;
    }
    setLoading(true);
    try {
      const { data, error: err } = await verifyPasswordResetCode(email, clean);
      if (err || !data?.session) {
        setError('That code is invalid or has expired. Check it, or request a new code.');
        return;
      }
      setStep('NEW_PASSWORD');
    } catch (e2: any) {
      setError(e2?.message || 'Could not verify the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const pw = newPassword.trim();
    if (pw.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }
    if (pw !== confirmPassword.trim()) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await completePasswordReset(pw);
      if (err) {
        setError(err.message || 'Could not save the new password. Please try again.');
        return;
      }
      onDone('Your password has been changed. Please log in with your new password.');
    } catch (e2: any) {
      setError(e2?.message || 'Could not save the new password.');
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    await cancelPasswordReset();
    onCancel();
  };

  return (
    <div className="space-y-4" data-testid="password-reset-flow">
      {error && (
        <div role="alert" className={t.error}>
          {error}
        </div>
      )}
      {info && !error && (
        <div role="status" className={t.ok}>
          {info}
        </div>
      )}

      {step === 'EMAIL' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="space-y-4"
        >
          <p className={t.muted}>Enter your account email and we will send you a one-time code.</p>
          <div>
            <label className={t.label}>Email address</label>
            <input
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={t.input}
            />
          </div>
          <button type="submit" disabled={loading} className={t.button}>
            {loading ? 'Sending code…' : 'Send one-time code'}
          </button>
        </form>
      )}

      {step === 'CODE' && (
        <form onSubmit={verify} className="space-y-4">
          <div>
            <label className={t.label}>One-time code</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter code"
              className={`${t.input} tracking-[0.4em] text-center font-mono`}
            />
            <p className={`${t.muted} mt-1.5`}>
              {codeExpired ? 'Code expired.' : `Expires in ${mm}:${ss}`}
            </p>
          </div>
          <button type="submit" disabled={loading || codeExpired} className={t.button}>
            {loading ? 'Verifying…' : 'Verify code'}
          </button>
          <div className="flex items-center justify-between">
            <button type="button" disabled={loading || cooldown > 0} onClick={() => void send()} className={t.link}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
            <button type="button" onClick={() => setStep('EMAIL')} className={t.link}>
              Change email
            </button>
          </div>
        </form>
      )}

      {step === 'NEW_PASSWORD' && (
        <form onSubmit={save} className="space-y-4">
          <p className={t.muted}>Code verified. Register your new password to finish.</p>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={t.label.replace('mb-1.5', '').replace('mb-1', '')}>New password</label>
              <button type="button" onClick={() => setShowPassword(!showPassword)} className={t.link}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoFocus
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={t.input}
            />
          </div>
          <div>
            <label className={t.label}>Confirm new password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={t.input}
            />
          </div>
          <button type="submit" disabled={loading} className={t.button}>
            {loading ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}

      <div className="text-center">
        <button type="button" onClick={() => void cancel()} className={t.link}>
          ← Back to log in
        </button>
      </div>
    </div>
  );
};
