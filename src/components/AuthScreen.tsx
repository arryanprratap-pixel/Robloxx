import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Gamepad2,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { RobloxLogoMark } from './RobloxIcons';
import {
  AuthSessionUser,
  getFriendlyAuthError,
  recoverWithGoogleAccount,
  resetPassword,
  signInWithEmail,
  signUpWithDetails,
} from '../auth/firebaseAuth';

interface AuthScreenProps {
  onAuthenticated?: (user: AuthSessionUser) => void;
}

type AuthMode = 'login' | 'signup';
type RecoveryMethodTab = 'google' | 'email' | 'phone';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const YEARS = Array.from({ length: 75 }, (_, i) => String(2020 - i));

/** Crisp Google "G" emblem SVG */
const GoogleIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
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
);

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up state (Username -> DOB -> Name -> Phone or Google Recovery -> Password -> Gender)
  const [signupUsername, setSignupUsername] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [signupName, setSignupName] = useState('');
  const [recoveryType, setRecoveryType] = useState<'phone' | 'google'>('phone');
  const [recoveryPhone, setRecoveryPhone] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [gender, setGender] = useState<'female' | 'male' | null>(null);

  // Shared auth loading, error & toast state
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Account Recovery Modal state
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryTab, setRecoveryTab] = useState<RecoveryMethodTab>('google');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 5000);
  };

  // Subtle angled background collage tiles
  const collageTiles = useMemo(
    () =>
      Array.from({ length: 36 }, (_, idx) => ({
        id: idx,
        tone:
          idx % 3 === 0
            ? 'bg-[#191b1d]'
            : idx % 3 === 1
            ? 'bg-[#1f2124]'
            : 'bg-[#16181a]',
      })),
    []
  );

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setAuthError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim()) {
      setAuthError('Please enter your username or email.');
      return;
    }
    if (!loginPassword.trim()) {
      setAuthError('Please enter your password.');
      return;
    }

    setAuthError('');
    setIsSubmitting(true);
    try {
      const user = await signInWithEmail(loginIdentifier, loginPassword);
      onAuthenticated?.(user);
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = signupUsername.trim().replace(/^@/, '');
    if (cleanUser.length < 3) {
      setAuthError('Username must be at least 3 characters.');
      return;
    }
    if (!birthMonth || !birthDay || !birthYear) {
      setAuthError('Please select your Date of Birth.');
      return;
    }
    if (signupName.trim().length < 2) {
      setAuthError('Please enter your Name.');
      return;
    }
    if (recoveryType === 'phone') {
      const digits = recoveryPhone.replace(/\D/g, '');
      if (digits.length < 7) {
        setAuthError('Please enter a valid phone number for account recovery.');
        return;
      }
    } else if (!recoveryEmail.trim() || !recoveryEmail.includes('@')) {
      setAuthError('Please enter your Google email address for account recovery.');
      return;
    }
    if (signupPassword.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }

    setAuthError('');
    setIsSubmitting(true);
    try {
      const user = await signUpWithDetails({
        username: cleanUser,
        name: signupName.trim(),
        password: signupPassword,
        birthday: {
          month: birthMonth,
          day: birthDay,
          year: birthYear,
        },
        recoveryType,
        recoveryPhone: recoveryType === 'phone' ? recoveryPhone.trim() : undefined,
        recoveryEmail: recoveryEmail.trim() || undefined,
        gender,
      });
      onAuthenticated?.(user);
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRecoveryModal = () => {
    setRecoveryOpen(true);
    setRecoveryTab('google');
    setRecoveryInput(loginIdentifier.includes('@') ? loginIdentifier : '');
    setRecoveryError('');
  };

  const handleRecoverWithGoogle = async () => {
    setRecoveryError('');
    setRecoveryLoading(true);
    try {
      const user = await recoverWithGoogleAccount();
      setRecoveryOpen(false);
      onAuthenticated?.(user);
    } catch (err) {
      setRecoveryError(getFriendlyAuthError(err));
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleRecoveryFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');

    if (recoveryTab === 'email') {
      if (!recoveryInput.trim() || !recoveryInput.includes('@')) {
        setRecoveryError('Please enter your account or recovery email address.');
        return;
      }
      setRecoveryLoading(true);
      try {
        await resetPassword(recoveryInput);
        setRecoveryOpen(false);
        showToast(`Password recovery email sent to ${recoveryInput.trim()}.`);
      } catch (err) {
        setRecoveryError(getFriendlyAuthError(err));
      } finally {
        setRecoveryLoading(false);
      }
      return;
    }

    if (recoveryTab === 'phone') {
      const digits = recoveryInput.replace(/\D/g, '');
      if (digits.length < 7) {
        setRecoveryError('Please enter the phone number linked to your account.');
        return;
      }
      setRecoveryLoading(true);
      window.setTimeout(() => {
        setRecoveryLoading(false);
        setRecoveryOpen(false);
        showToast(
          `Recovery check started for ${recoveryInput.trim()}. If you also linked a Google Account, you can recover instantly via Google.`
        );
      }, 600);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#111214] text-white overflow-y-auto flex flex-col pb-safe">
      {/* Angled Dark Placeholder Thumbnail Collage Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden select-none"
      >
        <div className="absolute -inset-32 -rotate-12 scale-110 grid grid-cols-4 sm:grid-cols-6 gap-4 opacity-55">
          {collageTiles.map((tile) => (
            <div
              key={tile.id}
              className={`aspect-video rounded-xl border border-white/[0.06] ${tile.tone} flex flex-col justify-between p-3`}
            >
              <div className="flex items-center justify-between opacity-30">
                <div className="w-8 h-2 rounded bg-white/20" />
                <Gamepad2 className="w-4 h-4 text-white/40" />
              </div>
              <div className="space-y-1.5 opacity-25">
                <div className="w-3/4 h-2.5 rounded bg-white/20" />
                <div className="w-1/2 h-2 rounded bg-white/15" />
              </div>
            </div>
          ))}
        </div>

        {/* Dark Vignette Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(17, 18, 20, 0.58) 0%, rgba(17, 18, 20, 0.88) 58%, #111214 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#111214]/80 via-transparent to-[#111214]/95" />
      </div>

      {/* Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#191b1d] border border-[#00b06f]/50 text-white px-4 py-2.5 rounded-lg shadow-2xl flex items-center gap-2.5 text-[13px] font-medium max-w-[92vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#00b06f] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-[#8a8d93] hover:text-white cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <header className="relative z-10 h-14 pt-safe px-5 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 select-none">
          <RobloxLogoMark className="w-8 h-8 text-white" />
          <span className="text-[18px] font-extrabold tracking-tight text-white">
            ROBLOXX
          </span>
        </div>

        <button
          type="button"
          onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
          disabled={isSubmitting}
          className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.14] text-[13px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50"
        >
          {mode === 'login' ? 'Sign Up' : 'Log In'}
        </button>
      </header>

      {/* Centered Auth Card Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6">
        {mode === 'login' ? (
          <div className="w-full max-w-[420px] bg-[#191b1d] border border-white/[0.1] rounded-xl p-6 sm:p-7 shadow-2xl">
            <div className="text-center mb-5">
              <h1 className="text-[22px] font-bold text-white tracking-tight">
                Login to Robloxx
              </h1>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-500/12 border border-red-500/35 text-[13px] text-red-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3.5" noValidate>
              <div>
                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => {
                    setLoginIdentifier(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Username or Email"
                  aria-label="Username or Email"
                  autoComplete="username"
                  disabled={isSubmitting}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                />
              </div>

              <div className="relative">
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Password"
                  aria-label="Password"
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={
                    showLoginPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded flex items-center justify-center text-[#8a8d93] hover:text-white cursor-pointer"
                >
                  {showLoginPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg bg-white hover:bg-[#e4e4e7] active:scale-[0.99] text-[#111214] text-[14px] font-bold transition-all cursor-pointer mt-1 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-white"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>{isSubmitting ? 'Logging In...' : 'Log In'}</span>
              </button>
            </form>

            {/* Account Recovery Link (Phone / Email / Google Account) */}
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={openRecoveryModal}
                disabled={isSubmitting}
                className="text-[13px] font-medium text-[#bdbebf] hover:text-white hover:underline cursor-pointer disabled:opacity-50"
              >
                Forgot Password or Account Recovery?
              </button>
            </div>

            {/* Footer Sign Up Link */}
            <div className="mt-6 pt-4 border-t border-white/[0.08] text-center text-[13px] text-[#bdbebf]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-white font-semibold hover:underline cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[460px] bg-[#191b1d] border border-white/[0.1] rounded-xl p-6 sm:p-7 shadow-2xl">
            <div className="text-center mb-5">
              <h1 className="text-[21px] sm:text-[22px] font-bold text-white tracking-tight">
                Sign Up and Start Having Fun!
              </h1>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-500/12 border border-red-500/35 text-[13px] text-red-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form
              onSubmit={handleSignupSubmit}
              className="space-y-3.5"
              noValidate
            >
              {/* 1. Username Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-username"
                  className="block text-[13px] font-semibold text-[#bdbebf]"
                >
                  Username
                </label>
                <input
                  id="signup-username"
                  type="text"
                  value={signupUsername}
                  onChange={(e) => {
                    setSignupUsername(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Don't use your real name"
                  autoComplete="username"
                  disabled={isSubmitting}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                />
              </div>

              {/* 2. Date of Birth (DOB) Dropdowns */}
              <div className="space-y-1.5">
                <label className="block text-[13px] font-semibold text-[#bdbebf]">
                  Date of Birth
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Birth Month"
                    value={birthMonth}
                    onChange={(e) => {
                      setBirthMonth(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    disabled={isSubmitting}
                    className="h-10 px-2.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white focus:outline-none focus:border-white/40 cursor-pointer"
                  >
                    <option value="">Month</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Birth Day"
                    value={birthDay}
                    onChange={(e) => {
                      setBirthDay(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    disabled={isSubmitting}
                    className="h-10 px-2.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white focus:outline-none focus:border-white/40 cursor-pointer"
                  >
                    <option value="">Day</option>
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Birth Year"
                    value={birthYear}
                    onChange={(e) => {
                      setBirthYear(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    disabled={isSubmitting}
                    className="h-10 px-2.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white focus:outline-none focus:border-white/40 cursor-pointer"
                  >
                    <option value="">Year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3. Name (Display Name) Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-name"
                  className="block text-[13px] font-semibold text-[#bdbebf]"
                >
                  Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={signupName}
                  onChange={(e) => {
                    setSignupName(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Enter your display name"
                  autoComplete="name"
                  disabled={isSubmitting}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                />
              </div>

              {/* 4. Account Recovery (Phone Number or Google Account) */}
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#bdbebf]">
                    Account Recovery Method
                  </span>
                  <span className="text-[11px] text-[#8a8d93]">
                    Used to recover your account
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryType('phone');
                      setAuthError('');
                    }}
                    disabled={isSubmitting}
                    className={`h-9 rounded-lg border text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      recoveryType === 'phone'
                        ? 'bg-[#232527] border-white text-white'
                        : 'bg-[#111214] border-white/[0.12] text-[#bdbebf] hover:text-white'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Phone No.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryType('google');
                      setAuthError('');
                    }}
                    disabled={isSubmitting}
                    className={`h-9 rounded-lg border text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      recoveryType === 'google'
                        ? 'bg-[#232527] border-white text-white'
                        : 'bg-[#111214] border-white/[0.12] text-[#bdbebf] hover:text-white'
                    }`}
                  >
                    <GoogleIcon className="w-3.5 h-3.5" />
                    <span>Google Account</span>
                  </button>
                </div>

                {recoveryType === 'phone' ? (
                  <div className="space-y-2">
                    <input
                      id="signup-phone"
                      type="tel"
                      value={recoveryPhone}
                      onChange={(e) => {
                        setRecoveryPhone(e.target.value);
                        if (authError) setAuthError('');
                      }}
                      placeholder="Phone Number (e.g. +1 555-019-2834)"
                      aria-label="Recovery Phone Number"
                      autoComplete="tel"
                      disabled={isSubmitting}
                      className="w-full h-11 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                    />
                    <input
                      id="signup-recovery-email"
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => {
                        setRecoveryEmail(e.target.value);
                        if (authError) setAuthError('');
                      }}
                      placeholder="Email (optional, for password reset)"
                      aria-label="Recovery Email"
                      autoComplete="email"
                      disabled={isSubmitting}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      id="signup-google-email"
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => {
                        setRecoveryEmail(e.target.value);
                        if (authError) setAuthError('');
                      }}
                      placeholder="Google email for recovery (e.g. you@gmail.com)"
                      aria-label="Google Recovery Email"
                      autoComplete="email"
                      disabled={isSubmitting}
                      className="w-full h-11 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                    />
                    <p className="text-[11px] text-[#8a8d93] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#00b06f] shrink-0" />
                      <span>
                        Saved as your Google recovery account for password &amp; account recovery.
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* 5. Password Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="block text-[13px] font-semibold text-[#bdbebf]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showSignupPassword ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => {
                      setSignupPassword(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40 transition-colors disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    aria-label={
                      showSignupPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded flex items-center justify-center text-[#8a8d93] hover:text-white cursor-pointer"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Optional Gender Toggle */}
              <div className="space-y-1.5">
                <span className="block text-[13px] font-semibold text-[#bdbebf]">
                  Gender (optional)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setGender((prev) => (prev === 'female' ? null : 'female'))
                    }
                    aria-pressed={gender === 'female'}
                    disabled={isSubmitting}
                    className={`h-10 rounded-lg border flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                      gender === 'female'
                        ? 'bg-[#232527] border-white text-white'
                        : 'bg-[#111214] border-white/[0.12] text-[#bdbebf] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-4 h-4"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="9" r="5" />
                      <path d="M12 14v7M9 18h6" strokeLinecap="round" />
                    </svg>
                    <span>Female</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setGender((prev) => (prev === 'male' ? null : 'male'))
                    }
                    aria-pressed={gender === 'male'}
                    disabled={isSubmitting}
                    className={`h-10 rounded-lg border flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                      gender === 'male'
                        ? 'bg-[#232527] border-white text-white'
                        : 'bg-[#111214] border-white/[0.12] text-[#bdbebf] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-4 h-4"
                      aria-hidden="true"
                    >
                      <circle cx="10" cy="14" r="5" />
                      <path
                        d="M14 10l6-6M15 4h5v5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>Male</span>
                  </button>
                </div>
              </div>

              {/* Bright Green Sign Up Button (#00b06f) */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg bg-[#00b06f] hover:bg-[#029d63] active:scale-[0.99] text-white text-[14px] font-bold transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-white"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>{isSubmitting ? 'Creating Account...' : 'Sign Up'}</span>
              </button>
            </form>

            {/* Footer Log In Link */}
            <div className="mt-5 pt-4 border-t border-white/[0.08] text-center text-[13px] text-[#bdbebf]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-white font-semibold hover:underline cursor-pointer"
              >
                Log In
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Account Recovery Modal (Google Account / Phone Number / Email Reset) */}
      {recoveryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setRecoveryOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-[#191b1d] border border-white/[0.12] rounded-t-2xl sm:rounded-xl p-5 pb-safe shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-[15px]">
                <KeyRound className="w-4 h-4 text-[#00b06f]" />
                <span>Account Recovery</span>
              </div>
              <button
                type="button"
                onClick={() => setRecoveryOpen(false)}
                aria-label="Close modal"
                className="w-7 h-7 rounded flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Recovery Method Tabs */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#111214] p-1 rounded-lg border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setRecoveryTab('google');
                  setRecoveryError('');
                }}
                className={`h-8 rounded-md text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  recoveryTab === 'google'
                    ? 'bg-[#232527] text-white'
                    : 'text-[#8a8d93] hover:text-white'
                }`}
              >
                <GoogleIcon className="w-3.5 h-3.5" />
                <span>Google</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRecoveryTab('phone');
                  setRecoveryInput('');
                  setRecoveryError('');
                }}
                className={`h-8 rounded-md text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  recoveryTab === 'phone'
                    ? 'bg-[#232527] text-white'
                    : 'text-[#8a8d93] hover:text-white'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Phone</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRecoveryTab('email');
                  setRecoveryInput(
                    loginIdentifier.includes('@') ? loginIdentifier : ''
                  );
                  setRecoveryError('');
                }}
                className={`h-8 rounded-md text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  recoveryTab === 'email'
                    ? 'bg-[#232527] text-white'
                    : 'text-[#8a8d93] hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>
            </div>

            {recoveryTab === 'google' ? (
              <div className="space-y-4">
                <p className="text-[13px] text-[#bdbebf] leading-relaxed">
                  Select the Google account you linked during sign-up to verify your identity and recover access to your Robloxx account.
                </p>

                {recoveryError && (
                  <p className="text-[12px] text-red-400">{recoveryError}</p>
                )}

                <button
                  type="button"
                  onClick={handleRecoverWithGoogle}
                  disabled={recoveryLoading}
                  className="w-full h-10 rounded-lg bg-white hover:bg-[#e4e4e7] text-[#111214] text-[13px] font-bold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {recoveryLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleIcon className="w-4 h-4" />
                  )}
                  <span>
                    {recoveryLoading
                      ? 'Verifying Google Account...'
                      : 'Recover with Google Account'}
                  </span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleRecoveryFormSubmit} className="space-y-4">
                {recoveryTab === 'phone' ? (
                  <>
                    <p className="text-[13px] text-[#bdbebf]">
                      Enter the phone number you set for account recovery during sign-up.
                    </p>
                    <input
                      type="tel"
                      value={recoveryInput}
                      onChange={(e) => {
                        setRecoveryInput(e.target.value);
                        if (recoveryError) setRecoveryError('');
                      }}
                      placeholder="+1 555-019-2834"
                      className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40"
                    />
                  </>
                ) : (
                  <>
                    <p className="text-[13px] text-[#bdbebf]">
                      Enter your account email address and we&apos;ll send you a password reset link.
                    </p>
                    <input
                      type="email"
                      value={recoveryInput}
                      onChange={(e) => {
                        setRecoveryInput(e.target.value);
                        if (recoveryError) setRecoveryError('');
                      }}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/40"
                    />
                  </>
                )}

                {recoveryError && (
                  <p className="text-[12px] text-red-400">{recoveryError}</p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRecoveryOpen(false)}
                    className="h-9 px-3.5 rounded-lg bg-[#232527] hover:bg-[#2c2e31] text-[13px] font-semibold text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={recoveryLoading}
                    className="h-9 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {recoveryLoading && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {recoveryTab === 'phone'
                        ? 'Recover via Phone'
                        : 'Send Reset Email'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
