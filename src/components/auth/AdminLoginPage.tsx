import React, { useState } from 'react';
import { signInWithEmail, signOut } from '../../services/supabaseClient.js';
import { adminService } from '../../services/adminService.js';
import { User } from '../../types/cbe.js';

interface Props {
  onLoginSuccess: (user: User) => void;
}

export const AdminLoginPage: React.FC<Props> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const auth = await signInWithEmail(email.trim(), password);
      if (auth.error || !auth.data?.user) {
        setError(auth.error?.message || 'Sign-in failed. Check your details and try again.');
        return;
      }

      const userId = auth.data.user.id;
      const { roleInfo } = await adminService.getAdminRoles(userId);
      if (!roleInfo || roleInfo.userId !== userId || roleInfo.role === null) {
        await signOut();
        setError("This account does not have administrator access. Contact the Jifuno system owner.");
        return;
      }

      onLoginSuccess({
        id: userId,
        email: auth.data.user.email || email.trim(),
        name: auth.data.user.user_metadata?.name || 'Administrator',
        role: 'ADMIN',
        avatar: 'eagle',
        createdAt: auth.data.user.created_at || new Date().toISOString()
      });
    } catch {
      setError('We could not complete sign-in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-10">
      <section className="w-full max-w-md">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-bold text-emerald-300 hover:text-emerald-200 mb-8">
          <span aria-hidden="true">←</span> Back to Jifuno
        </a>

        <div className="rounded-3xl border border-emerald-900/60 bg-slate-900/90 p-7 sm:p-9 shadow-2xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-400/10 text-3xl" aria-hidden="true">
            🦅
          </div>
          <p className="text-center text-xs font-black uppercase tracking-[0.22em] text-emerald-300">Jifuno • Secure access</p>
          <h1 className="mt-2 text-center text-2xl font-black text-white">Administrator sign in</h1>
          <p className="mt-2 text-center text-sm leading-6 text-slate-400">
            This portal is reserved for approved Jifuno administrators.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold text-slate-200">Administrator email</label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@jifuno.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-slate-200">Password</label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-20 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute inset-y-0 right-3 text-xs font-bold text-emerald-300 hover:text-emerald-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-500 px-4 py-3.5 font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Verifying access…' : 'Sign in to admin portal'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-slate-500">
            Access is checked against Jifuno’s administrator records after sign-in. A regular parent or learner account cannot enter this portal.
          </p>
        </div>
        <p className="mt-5 text-center text-xs text-slate-600">Learn. Play. Grow.</p>
      </section>
    </main>
  );
};
