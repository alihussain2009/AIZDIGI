import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  Mail,
  Lock,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  KeyRound,
  UserCheck,
  Eye,
  EyeOff,
  ArrowRight,
  User,
} from 'lucide-react';
import { apiClient, type AuthSessionResponse } from '../services/apiClient';

interface Props {
  initialScreen?:
    | 'login'
    | 'register'
    | 'forgot-password'
    | 'reset-password'
    | 'google-auth'
    | 'staff-invite';
  inviteToken?: string;
  onSuccess: (session: AuthSessionResponse) => void;
  onClose?: () => void;
  isStandalone?: boolean;
}

export const AuthSystemModal: React.FC<Props> = ({
  initialScreen = 'login',
  inviteToken,
  onSuccess,
  onClose,
  isStandalone = false,
}) => {
  const [screen, setScreen] = useState<
    | 'login'
    | 'register'
    | 'forgot-password'
    | 'reset-password'
    | 'google-auth'
    | 'staff-invite'
  >(initialScreen);
  const [selectedRole, setSelectedRole] = useState<'business' | 'freelancer'>('business');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [urlToken, setUrlToken] = useState(() => {
    if (typeof window === 'undefined') return '';
    return initialScreen === 'reset-password'
      ? new URLSearchParams(window.location.search).get('token')?.trim() || ''
      : '';
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState(() => {
    if (typeof window === 'undefined') return '';
    const tokenFromUrl = new URLSearchParams(window.location.search).get('token')?.trim();
    if (initialScreen === 'reset-password' && tokenFromUrl) {
      return 'Reset link verified. Choose your new password below.';
    }
    return '';
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setErrorMessage(
        'Please enter your name, email address, and a password of at least 8 characters.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const session = await apiClient.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role: selectedRole,
      });
      setPassword('');
      onSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create your account. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const session = await apiClient.login({
        email: email.trim(),
        password,
      });
      onSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to log in with those credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    if (!fullName.trim() || password.length < 8) {
      setErrorMessage('Please set your full name and a password of at least 8 characters.');
      return;
    }
    if (!inviteToken?.trim()) {
      setErrorMessage('Invitation token is missing from this link.');
      return;
    }
    setIsLoading(true);
    try {
      const session = await apiClient.acceptStaffInvite({
        token: inviteToken.trim(),
        fullName: fullName.trim(),
        password,
      });
      onSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to activate invitation. Check your link.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await apiClient.forgotPassword({ email: email.trim() });
      setInfoMessage(res.message);
      setResetCode('');
      setPassword('');
      setScreen('reset-password');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process password reset request.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    if (password.length < 8) {
      setErrorMessage('Please choose a password with at least 8 characters.');
      return;
    }
    const tokenOrCode = urlToken.trim() || resetCode.trim();
    if (!tokenOrCode) {
      setErrorMessage('Please enter the reset code sent to your email.');
      return;
    }
    if (!urlToken.trim() && !email.trim()) {
      setErrorMessage('Please enter your account email address.');
      return;
    }
    setIsLoading(true);
    try {
      const isLongToken = urlToken.trim().length > 0 || tokenOrCode.length >= 24;
      const res = await apiClient.resetPassword(
        isLongToken
          ? { token: tokenOrCode, newPassword: password }
          : { email: email.trim(), code: tokenOrCode, newPassword: password }
      );
      setInfoMessage(res.message);
      setPassword('');
      setResetCode('');
      setUrlToken('');
      setScreen('login');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to reset password. Please request a new link.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const screenId =
    screen === 'register'
      ? 'AUTH-01'
      : screen === 'forgot-password'
        ? 'AUTH-04'
        : screen === 'reset-password'
          ? 'AUTH-05'
          : screen === 'google-auth'
            ? 'AUTH-06'
            : screen === 'staff-invite'
              ? 'AUTH-07'
              : 'AUTH-03';

  const inputBaseClass =
    'w-full h-11 bg-page/60 hover:bg-page focus:bg-surface border border-line rounded-lg text-sm text-bodytext placeholder:text-sectext/70 transition-all duration-150 focus:outline-none focus:border-brand focus:ring-3 focus:ring-brand/10';

  const primaryButtonClass =
    'w-full h-11 bg-brand hover:bg-brand-hover active:bg-brand-active text-white text-sm font-semibold rounded-lg shadow-subtle hover:shadow-card transition-all duration-150 active:scale-[0.985] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed';

  const secondaryButtonClass =
    'w-full h-11 bg-surface hover:bg-secbg/70 text-bodytext text-xs font-semibold rounded-lg border border-line hover:border-lineinput/60 transition-all duration-150 active:scale-[0.985] flex items-center justify-center gap-2';

  const formBody = (
    <div className="space-y-6">
      {/* Heading */}
      <div className={isStandalone ? 'space-y-2 text-left' : 'text-center space-y-1.5'}>
        {!isStandalone && (
          <div className="flex items-center justify-center gap-2 mb-2">
            <img
              src="/logo.jpg"
              alt="AIZDIGI"
              className="h-7 w-auto object-contain rounded"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-lg font-bold text-brand-dark tracking-tight">AIZDIGI</span>
          </div>
        )}

        {screen === 'login' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand">
                Workspace Sign In
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">
              {isStandalone ? 'Log in to AIZDIGI' : 'Welcome back'}
            </h1>
            <p className="text-sm text-sectext">
              Enter your account email and password to open your workspace.
            </p>
          </>
        )}

        {screen === 'register' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand">
                Get Started
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-sectext">
              Choose whether you are joining as a business owner or freelancer.
            </p>
          </>
        )}

        {screen === 'google-auth' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand">
                Single Sign-On Preview
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">
              Continue with Google
            </h1>
            <p className="text-sm text-sectext">Demo preview — Google sign-in confirmation</p>
          </>
        )}

        {screen === 'staff-invite' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-ai">
                Invitation Access
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">
              Accept team invitation
            </h1>
            <p className="text-sm text-sectext">
              Complete your staff account setup ({inviteToken || 'invite'}).
            </p>
          </>
        )}

        {screen === 'forgot-password' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand">
                Account Recovery
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">Reset your password</h1>
            <p className="text-sm text-sectext">
              Enter your email address and we’ll prepare password reset steps.
            </p>
          </>
        )}

        {screen === 'reset-password' && (
          <>
            {isStandalone && (
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand">
                Set New Password
              </span>
            )}
            <h1 className="text-2xl font-bold text-bodytext tracking-tight">
              Choose a new password
            </h1>
            <p className="text-sm text-sectext">Enter a strong new password for your account.</p>
          </>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 bg-status-errortint text-status-error text-xs font-medium rounded-lg border border-status-error/25 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {infoMessage && (
        <div
          role="status"
          className="p-3.5 bg-status-infotint text-brand text-xs font-medium rounded-lg border border-brand/20 flex items-start gap-2.5"
        >
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {/* LOGIN (AUTH-03) */}
      {screen === 'login' && (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="auth-login-email"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Work or business email
            </label>
            <div className="relative group">
              <Mail className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@yourbusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="auth-login-password"
                className="text-xs font-semibold text-bodytext"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setScreen('forgot-password');
                }}
                className="text-xs text-brand hover:text-brand-hover hover:underline font-medium transition-colors"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative group">
              <Lock className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-sectext hover:text-bodytext rounded-md transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-1 space-y-3">
            <button type="submit" disabled={isLoading} className={primaryButtonClass}>
              {isLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Log in</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="relative py-1 flex items-center">
              <div className="flex-1 border-t border-line" />
              <span className="px-3 text-[11px] font-medium text-sectext uppercase tracking-wider">
                or
              </span>
              <div className="flex-1 border-t border-line" />
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setInfoMessage('');
                setScreen('google-auth');
              }}
              className={secondaryButtonClass}
            >
              <span>Continue with Google (Preview)</span>
            </button>
          </div>

          <div className="text-center pt-4 border-t border-line text-sectext text-xs">
            New to AIZDIGI?{' '}
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setInfoMessage('');
                setScreen('register');
              }}
              className="text-brand font-semibold hover:text-brand-hover hover:underline transition-colors"
            >
              Create an account
            </button>
          </div>
        </form>
      )}

      {/* REGISTER (AUTH-01): Public choice strictly between Business & Freelancer */}
      {screen === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-bodytext mb-2">
              I want to join as a
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={selectedRole === 'business'}
                onClick={() => setSelectedRole('business')}
                className={`p-3.5 rounded-xl border-2 text-left transition-all duration-150 active:scale-[0.985] flex flex-col gap-1 ${
                  selectedRole === 'business'
                    ? 'border-brand bg-status-infotint/70 text-brand shadow-subtle'
                    : 'border-line bg-page/60 text-sectext hover:border-brand/40 hover:text-bodytext'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Business owner</span>
                </span>
                <span className="text-[11px] opacity-85">Grow and hire talent</span>
              </button>

              <button
                type="button"
                aria-pressed={selectedRole === 'freelancer'}
                onClick={() => setSelectedRole('freelancer')}
                className={`p-3.5 rounded-xl border-2 text-left transition-all duration-150 active:scale-[0.985] flex flex-col gap-1 ${
                  selectedRole === 'freelancer'
                    ? 'border-verify bg-verify-tint/70 text-verify shadow-subtle'
                    : 'border-line bg-page/60 text-sectext hover:border-verify/40 hover:text-bodytext'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Freelancer</span>
                </span>
                <span className="text-[11px] opacity-85">Offer services and deliver</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-register-name"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Full name
            </label>
            <div className="relative group">
              <User className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-register-name"
                type="text"
                required
                autoComplete="name"
                placeholder="e.g. Ali Hussain"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-register-email"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Email address
            </label>
            <div className="relative group">
              <Mail className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-register-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@yourbusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-3.5`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-register-password"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Password
            </label>
            <div className="relative group">
              <Lock className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-register-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-sectext hover:text-bodytext rounded-md transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-1 space-y-2.5">
            <button type="submit" disabled={isLoading} className={primaryButtonClass}>
              {isLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setScreen('google-auth')}
              className={secondaryButtonClass}
            >
              Sign up with Google (Demo)
            </button>
          </div>

          <div className="text-center pt-4 border-t border-line text-sectext text-xs">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setScreen('login');
              }}
              className="text-brand font-semibold hover:text-brand-hover hover:underline transition-colors"
            >
              Log in
            </button>
          </div>
        </form>
      )}

      {/* GOOGLE AUTH PREVIEW (AUTH-06) */}
      {screen === 'google-auth' && (
        <div className="space-y-4">
          <div className="p-4 bg-page rounded-xl border border-line text-xs text-sectext leading-relaxed">
            Google Single Sign-On requires live OAuth client credentials and is not enabled in
            this local environment. Please sign in with your registered email and password or
            create a verified account.
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setScreen('login');
            }}
            className={primaryButtonClass}
          >
            <span>Return to email log in</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setScreen('register');
            }}
            className="w-full py-2 text-xs font-medium text-brand hover:underline transition-colors"
          >
            Create a new account
          </button>
        </div>
      )}

      {/* STAFF INVITATION (AUTH-07): Admin/Expert invitation-only onboarding */}
      {screen === 'staff-invite' && (
        <form onSubmit={handleStaffInviteSubmit} className="space-y-4">
          <div className="p-3.5 bg-ai-tint rounded-xl border border-ai/20 text-xs text-ai flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Staff and Expert accounts are created by invitation only.</span>
          </div>
          <div>
            <label
              htmlFor="auth-staff-name"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Full name
            </label>
            <input
              id="auth-staff-name"
              type="text"
              required
              placeholder="Enter your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`${inputBaseClass} px-3.5`}
            />
          </div>
          <div>
            <label
              htmlFor="auth-staff-password"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Create password
            </label>
            <input
              id="auth-staff-password"
              type="password"
              required
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputBaseClass} px-3.5`}
            />
          </div>
          <button type="submit" disabled={isLoading} className={primaryButtonClass}>
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <span>Activate staff account</span>
            )}
          </button>
        </form>
      )}

      {/* FORGOT PASSWORD (AUTH-04) */}
      {screen === 'forgot-password' && (
        <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="auth-forgot-email"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              Email address
            </label>
            <div className="relative group">
              <Mail className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-forgot-email"
                type="email"
                required
                placeholder="you@yourbusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-3.5`}
              />
            </div>
          </div>
          <button type="submit" disabled={isLoading} className={primaryButtonClass}>
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <span>Send reset link</span>
            )}
          </button>
          <div className="text-center pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setScreen('login')}
              className="text-xs text-brand font-semibold hover:text-brand-hover hover:underline transition-colors"
            >
              Back to log in
            </button>
          </div>
        </form>
      )}

      {/* RESET PASSWORD (AUTH-05) */}
      {screen === 'reset-password' && (
        <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
          {!urlToken && (
            <>
              <div>
                <label
                  htmlFor="auth-reset-email"
                  className="block text-xs font-semibold text-bodytext mb-1.5"
                >
                  Account email
                </label>
                <input
                  id="auth-reset-email"
                  type="email"
                  required
                  placeholder="you@yourbusiness.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputBaseClass} px-3.5`}
                />
              </div>
              <div>
                <label
                  htmlFor="auth-reset-code"
                  className="block text-xs font-semibold text-bodytext mb-1.5"
                >
                  Reset code or token
                </label>
                <input
                  id="auth-reset-code"
                  type="text"
                  required
                  placeholder="Enter your 6-digit reset code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className={`${inputBaseClass} px-3.5`}
                />
              </div>
            </>
          )}
          <div>
            <label
              htmlFor="auth-reset-password"
              className="block text-xs font-semibold text-bodytext mb-1.5"
            >
              New password
            </label>
            <div className="relative group">
              <KeyRound className="w-4 h-4 text-sectext group-focus-within:text-brand transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-reset-password"
                type="password"
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputBaseClass} pl-10 pr-3.5`}
              />
            </div>
          </div>
          <button type="submit" disabled={isLoading} className={primaryButtonClass}>
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <span>Update password</span>
            )}
          </button>
          <div className="text-center pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setScreen('login');
              }}
              className="text-xs text-brand font-semibold hover:text-brand-hover hover:underline transition-colors"
            >
              Back to log in
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (isStandalone) {
    return (
      <div data-screen-id={screenId} className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-line bg-surface shadow-elevated overflow-hidden">
          {/* Left Executive Context Column */}
          <aside className="lg:col-span-5 bg-brand-dark text-white p-8 sm:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-blue-200">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>AIZDIGI Workspace</span>
              </div>

              <div className="space-y-3">
                <h2 className="text-2xl sm:text-[1.75rem] font-bold tracking-tight leading-snug text-white">
                  Practical growth planning and verified expertise in one workspace.
                </h2>
                <p className="text-sm text-white/75 leading-relaxed">
                  Review your business priorities, hire vetted specialists under clear terms, and
                  keep every milestone on track.
                </p>
              </div>

              <ul className="space-y-3 pt-2 text-sm text-white/85">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                  <span>Focused recommendations matched to your business stage</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                  <span>Professionals vetted across 12 business service areas</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                  <span>Structured agreements and milestone delivery tracking</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-white/60">
              Dedicated workspaces for business owners, verified freelancers, and growth advisors.
            </div>
          </aside>

          {/* Right Form Surface */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 bg-surface flex flex-col justify-center">
            <div className="w-full max-w-md mx-auto">{formBody}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-brand-dark/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-modal-backdrop">
      <div
        data-screen-id={screenId}
        className="bg-surface rounded-2xl border border-line shadow-elevated max-w-md w-full p-6 sm:p-8 relative animate-modal-panel"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-sectext hover:text-bodytext rounded-lg hover:bg-secbg transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {formBody}
      </div>
    </div>
  );
};
