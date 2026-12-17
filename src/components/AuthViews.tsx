import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import {
  registerWithEmail,
  resendVerificationEmail,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import { SUPPORTED_CURRENCIES, SUPPORTED_TIMEZONES } from '../lib/format';
import type { AuthView, Profile, ThemePreference } from '../types';
import { DayNestLogo } from './DayNestLogo';
import { inputBaseCls, labelBaseCls, secondaryBtnCls } from './ui/Primitives';

interface AuthScreenProps {
  view: AuthView;
  onChangeView: (view: AuthView) => void;
  onBackHome: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  view,
  onChangeView,
  onBackHome,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      if (view === 'forgot') {
        await resetPassword(email.trim());
        setInfo('Password reset link sent to your email address.');
      } else if (view === 'signup') {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        await registerWithEmail(email.trim(), password, fullName.trim());
        onChangeView('verify');
      } else if (view === 'login') {
        if (!password) {
          setError('Please enter your password.');
          setLoading(false);
          return;
        }
        await signInWithEmail(email.trim(), password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/password sign-in is not enabled in Firebase Console yet. Please use Continue with Google below.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EEF0FF] dark:bg-[#080D1D] dn-ambient-light dn-ambient-dark px-4 py-12">
      <div className="dn-modal-enter w-full max-w-md rounded-2xl border border-[#4385FF]/28 dark:border-[#4385FF]/25 bg-gradient-to-br from-[#E8EEFF] via-[#EEF0FF] to-[#EDE2FF] dark:from-[#141D36] dark:via-[#162040] dark:to-[#1B2745] p-8 shadow-[0_20px_48px_-16px_rgba(23,26,58,0.24)] dark:shadow-[0_26px_58px_-18px_rgba(0,0,0,0.8)]">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E2548]/75 hover:text-[#171A3A] dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to DayNest</span>
        </button>

        <div className="mt-6">
          <DayNestLogo />
          <h1 className="font-heading mt-4 text-2xl font-bold text-[#171A3A] dark:text-white">
            {view === 'login' && 'Sign in to your workspace'}
            {view === 'signup' && 'Create your DayNest account'}
            {view === 'forgot' && 'Reset your password'}
            {view === 'verify' && 'Verify your email'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
            {view === 'login' && 'Access your tasks, calendar, money, smart lists, and notes.'}
            {view === 'signup' && 'Free personal life management in one organized place.'}
            {view === 'forgot' && 'Enter your account email and we will send a recovery link.'}
            {view === 'verify' &&
              'We sent a verification link to your inbox. Confirm it and continue.'}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-[#F47BAE]/45 bg-[#FFE2F0] dark:bg-[#281734] p-3.5 text-xs text-[#9D174D] dark:text-[#F9A8D4]">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-5 rounded-xl border border-[#21C9AC]/45 bg-[#D5F5ED] dark:bg-[#102937] p-3.5 text-xs text-[#0F766E] dark:text-[#5EEAD4]">
            {info}
          </div>
        )}

        {view === 'verify' ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-[#4385FF]/30 dark:border-[#4385FF]/25 bg-[#DCE8FF] dark:bg-[#1B2745] p-4">
              <Mail className="h-5 w-5 text-[#2563EB] dark:text-[#7EB0FF] shrink-0" />
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Verification email dispatched. Refresh or sign in after confirming your inbox.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await resendVerificationEmail();
                  setInfo('Verification email resent.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Unable to resend.');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className={`${secondaryBtnCls} w-full py-2.5`}
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => onChangeView('login')}
              className="dn-brand-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
            >
              Return to Sign In
            </button>
          </div>
        ) : (
          <>
            {(view === 'login' || view === 'signup') && (
              <div className="mt-6">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogle}
                  className={`${secondaryBtnCls} w-full py-2.5 px-4 disabled:opacity-60`}
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-indigo-200 dark:bg-[#4385FF]/20" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">or with email</span>
                  <div className="h-px flex-1 bg-indigo-200 dark:bg-[#4385FF]/20" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {view === 'signup' && (
                <div>
                  <label className={labelBaseCls}>Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Nair"
                    className={inputBaseCls}
                  />
                </div>
              )}

              <div>
                <label className={labelBaseCls}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputBaseCls}
                />
              </div>

              {view !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#1E2548] dark:text-slate-300">
                      Password
                    </label>
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => onChangeView('forgot')}
                        className="text-xs font-semibold text-[#2563EB] dark:text-[#7EB0FF] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputBaseCls}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="dn-brand-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-6px_rgba(124,58,237,0.5)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : view === 'login'
                    ? 'Sign In'
                    : view === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-700 dark:text-slate-400">
              {view === 'login' && (
                <>
                  New to DayNest?{' '}
                  <button
                    type="button"
                    onClick={() => onChangeView('signup')}
                    className="font-bold text-[#2563EB] dark:text-[#7EB0FF] hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              )}
              {(view === 'signup' || view === 'forgot') && (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onChangeView('login')}
                    className="font-bold text-[#2563EB] dark:text-[#7EB0FF] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface OnboardingModalProps {
  profile: Profile;
  onComplete: (updates: {
    fullName: string;
    currency: string;
    timezone: string;
    theme: ThemePreference;
    onboardingCompleted: boolean;
  }) => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingModalProps> = ({ profile, onComplete }) => {
  const [fullName, setFullName] = useState(profile.fullName ?? '');
  const [currency, setCurrency] = useState(profile.currency || 'INR');
  const [timezone, setTimezone] = useState(profile.timezone || 'Asia/Kolkata');
  const [theme, setTheme] = useState<ThemePreference>(profile.theme || 'system');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onComplete({
        fullName: fullName.trim() || profile.email.split('@')[0],
        currency,
        timezone,
        theme,
        onboardingCompleted: true,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EEF0FF] dark:bg-[#080D1D] dn-ambient-light dn-ambient-dark px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="dn-modal-enter w-full max-w-lg rounded-2xl border border-[#4385FF]/28 dark:border-[#4385FF]/25 bg-gradient-to-br from-[#E8EEFF] via-[#EEF0FF] to-[#EDE2FF] dark:from-[#141D36] dark:via-[#162040] dark:to-[#1B2745] p-8 shadow-[0_20px_48px_-16px_rgba(23,26,58,0.24)] dark:shadow-[0_26px_58px_-18px_rgba(0,0,0,0.8)] space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <DayNestLogo compact />
          <div className="flex items-center gap-1.5 text-[#0F766E] dark:text-[#21C9AC]">
            <CheckCircle2 className="h-4 w-4" />
            <span className="text-xs font-bold">Workspace Setup</span>
          </div>
        </div>
        <h1 className="font-heading text-2xl font-bold text-[#171A3A] dark:text-white">
          Set up your personal workspace
        </h1>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Confirm your preferred currency, timezone, and appearance. You can adjust these anytime in
          Settings.
        </p>

        <div>
          <label className={labelBaseCls}>Your Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your display name"
            className={inputBaseCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelBaseCls}>Default Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputBaseCls}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelBaseCls}>Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className={inputBaseCls}
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelBaseCls}>Appearance</label>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTheme(opt)}
                className={`rounded-xl border py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  theme === opt
                    ? 'dn-brand-gradient border-transparent text-white shadow-xs'
                    : 'border-indigo-200/90 dark:border-[#4385FF]/22 bg-[#F7F8FF] dark:bg-[#1B2745] text-[#171A3A] dark:text-slate-300 hover:bg-[#DCE8FF] dark:hover:bg-[#233258]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="dn-brand-gradient w-full rounded-xl py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-6px_rgba(124,58,237,0.5)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Saving workspace...' : 'Enter My DayNest'}
        </button>
      </form>
    </div>
  );
};
