import React, { useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types/moodmate';
import { BrandMark } from '../components/AppShell';
import { EditorialCornerMotif } from '../components/WellnessIllustrations';
import {
  getFirebaseAuthErrorMessage,
  loginUserWithEmail,
  registerUserWithEmail,
} from '../utils/authService';

interface AuthPageProps {
  onAuthSuccess: (profile: UserProfile, mode: 'login' | 'signup') => Promise<void> | void;
  onAuthPendingChange?: (pending: boolean) => void;
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onAuthSuccess,
  onAuthPendingChange,
  onBackToLanding,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Student');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});

  const validate = (): boolean => {
    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (mode === 'signup' && name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (mode === 'signup') {
      if (password.length < 6) {
        nextErrors.password = 'Password must be at least 6 characters.';
      }
    } else if (password.length === 0) {
      nextErrors.password = 'Please enter your password.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    onAuthPendingChange?.(true);

    try {
      const profile =
        mode === 'signup'
          ? await registerUserWithEmail({
              name,
              email,
              password,
              role,
            })
          : await loginUserWithEmail({
              email,
              password,
            });
      await onAuthSuccess(profile, mode);
    } catch (err) {
      setAuthError(getFirebaseAuthErrorMessage(err, mode));
    } finally {
      onAuthPendingChange?.(false);
      setIsSubmitting(false);
    }
  };

  const handleModeSwitch = (nextMode: 'login' | 'signup') => {
    if (isSubmitting) return;
    setMode(nextMode);
    setErrors({});
    setAuthError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F8F5EF] via-[#F8F5EF] to-[#E9E3F5]/40 text-[#202C46] flex flex-col">
      <header className="border-b border-[#202C46]/10 px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#556175] hover:text-[#202C46] disabled:opacity-50 transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to MoodMate</span>
        </button>
        <span className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#202C46]">
          <BrandMark className="w-6 h-6" />
          <span>MoodMate</span>
        </span>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          {/* Account & Privacy Notice */}
          <div className="mb-6 rounded-2xl bg-[#E9E3F5] border border-[#75649D]/25 px-4 py-3.5 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#4E3F73] shrink-0 mt-0.5" />
            <div className="text-xs text-[#3A2E57] leading-relaxed">
              <span className="font-semibold">Protected Workspace:</span>{' '}
              Sign in or create an account with your email and password to access your MoodMate dashboard and reflections.
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white to-[#FCFBF8] border border-[#202C46]/10 p-6 sm:p-8 mm-elevated-shadow">
            <EditorialCornerMotif
              variant="teal"
              className="absolute -right-8 -top-8 w-36 h-36 opacity-50 pointer-events-none"
            />
            <div className="relative z-10">
              {/* Segmented Mode Switch */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFEAE0] mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  disabled={isSubmitting}
                  onClick={() => handleModeSwitch('signup')}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                    mode === 'signup'
                      ? 'bg-white text-[#202C46] shadow-sm'
                      : 'text-[#556175] hover:text-[#202C46]'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  disabled={isSubmitting}
                  onClick={() => handleModeSwitch('login')}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-[#202C46] shadow-sm'
                      : 'text-[#556175] hover:text-[#202C46]'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <h1 className="font-display text-2xl font-bold text-[#202C46]">
                {mode === 'signup' ? 'Set up your private journal' : 'Welcome back'}
              </h1>
              <p className="text-sm text-[#556175] mt-1">
                {mode === 'signup'
                  ? 'Create your MoodMate account to keep your personal space protected.'
                  : 'Sign in with your MoodMate email and password to continue.'}
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mt-5 rounded-2xl bg-[#FCEEE9] border border-[#E99A85]/60 px-4 py-3 flex items-start gap-2.5 text-xs text-[#8D3B26]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A34A34]" />
                  <p className="leading-relaxed font-medium">{authError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold text-[#202C46] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      disabled={isSubmitting}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        if (authError) setAuthError(null);
                      }}
                      placeholder="e.g., Jordan Patel"
                      className="w-full min-h-[44px] rounded-xl border border-[#202C46]/15 bg-[#F8F5EF] px-3.5 text-sm text-[#202C46] placeholder:text-[#8691A3] focus:bg-white focus:border-[#238783] focus:outline-none disabled:opacity-60 transition-colors"
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs text-[#A34A34]" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#202C46] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    disabled={isSubmitting}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      if (authError) setAuthError(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#202C46]/15 bg-[#F8F5EF] px-3.5 text-sm text-[#202C46] placeholder:text-[#8691A3] focus:bg-white focus:border-[#238783] focus:outline-none disabled:opacity-60 transition-colors"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[#A34A34]" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#202C46] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      disabled={isSubmitting}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                        if (authError) setAuthError(null);
                      }}
                      placeholder={
                        mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'
                      }
                      className="w-full min-h-[44px] rounded-xl border border-[#202C46]/15 bg-[#F8F5EF] pl-3.5 pr-11 text-sm text-[#202C46] placeholder:text-[#8691A3] focus:bg-white focus:border-[#238783] focus:outline-none disabled:opacity-60 transition-colors"
                    />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#556175] hover:text-[#202C46] disabled:opacity-50"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-[#A34A34]" role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                {mode === 'signup' && (
                  <div>
                    <span className="block text-xs font-semibold text-[#202C46] mb-1.5">
                      Primary Routine
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Student', 'Working Adult', 'Both'] as UserRole[]).map((option) => (
                        <button
                          key={option}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => setRole(option)}
                          aria-pressed={role === option}
                          className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                            role === option
                              ? 'bg-[#E4F3F2] border-[#238783] text-[#1A6A67]'
                              : 'bg-[#F8F5EF] border-[#202C46]/12 text-[#556175] hover:text-[#202C46]'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] mt-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-sm shadow-[#238783]/20 inline-flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? mode === 'signup'
                        ? 'Creating account...'
                        : 'Signing in...'
                      : mode === 'signup'
                        ? 'Create Account'
                        : 'Sign In'}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
