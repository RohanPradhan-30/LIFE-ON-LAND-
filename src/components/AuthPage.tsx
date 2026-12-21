import { useState, type FormEvent } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase.ts';
import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from '../lib/validation.ts';
import { HERO_FOREST_IMAGE } from '../data/awarenessDefaults.ts';

type AuthMode = 'login' | 'register' | 'forgot';

interface AuthPageProps {
  currentUser: User | null;
  onAuthComplete: (extra?: { fullName?: string; mobile?: string }) => Promise<void>;
  onSuccessNavigate: () => void;
}

function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. You can continue instantly with Google Sign-In below.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'Unable to complete authentication. Please try again.';
  }
}

export function AuthPage({
  currentUser,
  onAuthComplete,
  onSuccessNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const needsVerification = Boolean(currentUser && !currentUser.emailVerified);

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      await signInWithPopup(auth, googleProvider);
      await onAuthComplete();
      onSuccessNavigate();
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const trimmedEmail = email.trim();
    if (!VALIDATION_PATTERNS.email.test(trimmedEmail)) {
      setMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }

    setSubmitting(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (cred.user.emailVerified) {
        await onAuthComplete();
        onSuccessNavigate();
      } else {
        setMessage({
          type: 'success',
          text: 'Signed in. Please verify your email address from your inbox to save records.',
        });
      }
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedMobile = mobile.trim();

    if (trimmedName.length < VALIDATION_LIMITS.fullNameMin) {
      setMessage({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!VALIDATION_PATTERNS.email.test(trimmedEmail)) {
      setMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (trimmedMobile && !VALIDATION_PATTERNS.mobile.test(trimmedMobile)) {
      setMessage({ type: 'error', text: 'Please enter a valid mobile number.' });
      return;
    }
    if (password.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      await updateProfile(cred.user, { displayName: trimmedName });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Proceed with friendly verification guidance
      }
      setMessage({
        type: 'success',
        text: 'Account created! A verification link has been sent to your email. Verify it and click "I have verified" below.',
      });
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const trimmedEmail = email.trim();
    if (!VALIDATION_PATTERNS.email.test(trimmedEmail)) {
      setMessage({ type: 'error', text: 'Enter the email address for your account.' });
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setMessage({
        type: 'success',
        text: 'Password reset instructions have been sent to your email address.',
      });
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await sendEmailVerification(currentUser);
      setMessage({ type: 'success', text: 'Verification email sent again. Check your inbox.' });
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!currentUser) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await reload(currentUser);
      if (auth.currentUser?.emailVerified) {
        await onAuthComplete({
          fullName: fullName.trim() || undefined,
          mobile: mobile.trim() || undefined,
        });
        onSuccessNavigate();
      } else {
        setMessage({
          type: 'error',
          text: 'Your email is not verified yet. Click the link in your inbox and retry.',
        });
      }
    } catch (error) {
      setMessage({ type: 'error', text: mapAuthError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-6 py-12">
      <div className="bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left editorial image panel */}
        <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-end p-8 overflow-hidden bg-[#14532D]">
          <img
            src={HERO_FOREST_IMAGE}
            alt="Sunlit forest trees"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B2A17]/95 via-[#14532D]/55 to-transparent"
          />
          <div className="relative z-10 text-white space-y-3">
            <h2 className="font-display text-3xl font-semibold leading-tight balance-text">
              Join the community protecting our green cover
            </h2>
            <p className="text-sm text-[#DCEEE0] leading-relaxed">
              Sign in to log new tree plantations, track your personal impact history,
              and stay connected with local conservation drives.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="lg:col-span-7 p-8 md:p-10 space-y-6">
          {needsVerification ? (
            <div className="space-y-5 py-6">
              <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] text-[#14532D] flex items-center justify-center">
                <MailCheck className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-semibold text-[#14532D]">
                  Verify your email
                </h1>
                <p className="text-sm text-[#46604E] leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-medium text-[#14532D]">{currentUser?.email}</span>.
                  Confirm your email to protect account records and begin logging
                  plantations.
                </p>
              </div>
              {message ? (
                <p
                  className={`text-sm rounded-lg px-4 py-3 border ${
                    message.type === 'success'
                      ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  {message.text}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRefreshVerification}
                  className="px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  I have verified my email
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResendVerification}
                  className="px-5 py-2.5 rounded-lg border border-[#D8E4D5] text-[#14532D] text-sm font-medium hover:bg-[#F5F9F4] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  Resend email
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl font-semibold text-[#14532D]">
                  {mode === 'login'
                    ? 'Sign in'
                    : mode === 'register'
                      ? 'Create an account'
                      : 'Reset password'}
                </h1>
                <p className="text-sm text-[#46604E]">
                  {mode === 'login'
                    ? 'Access your plantation logs and personal conservation dashboard.'
                    : mode === 'register'
                      ? 'Register as a community member to record tree plantations.'
                      : 'Enter your registered email address to receive reset instructions.'}
                </p>
              </div>

              {mode !== 'forgot' ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 px-4 rounded-lg border border-[#14532D]/25 bg-[#F5F9F4] text-[#14532D] text-sm font-semibold hover:bg-[#DCFCE7] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="flex items-center gap-3 text-xs text-[#46604E]">
                    <span className="h-px bg-[#D8E4D5] flex-1" />
                    <span>or use email</span>
                    <span className="h-px bg-[#D8E4D5] flex-1" />
                  </div>
                </div>
              ) : null}

              {message ? (
                <p
                  role="alert"
                  className={`text-sm rounded-lg px-4 py-3 border ${
                    message.type === 'success'
                      ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  {message.text}
                </p>
              ) : null}

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="login-email" className="block text-sm font-medium text-[#14532D]">
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      maxLength={VALIDATION_LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#14532D]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#46604E] hover:text-[#14532D] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="inline-flex items-center gap-2 text-[#46604E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-[#D8E4D5] accent-[#14532D]"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setMessage(null);
                      }}
                      className="text-[#14532D] font-medium hover:text-[#16A34A] cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </button>

                  <p className="text-sm text-center text-[#46604E]">
                    New to Life on Land?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setMessage(null);
                      }}
                      className="font-semibold text-[#14532D] hover:text-[#16A34A] cursor-pointer"
                    >
                      Register here
                    </button>
                  </p>
                </form>
              ) : null}

              {mode === 'register' ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="reg-name" className="block text-sm font-medium text-[#14532D]">
                        Full name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.fullNameMax}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#14532D]">
                        Mobile number
                      </label>
                      <input
                        id="reg-mobile"
                        type="tel"
                        maxLength={VALIDATION_LIMITS.mobileMax}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="reg-email" className="block text-sm font-medium text-[#14532D]">
                      Email address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      maxLength={VALIDATION_LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="reg-pass" className="block text-sm font-medium text-[#14532D]">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="reg-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#46604E] hover:text-[#14532D] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-confirm"
                        className="block text-sm font-medium text-[#14532D]"
                      >
                        Confirm password
                      </label>
                      <div className="relative">
                        <input
                          id="reg-confirm"
                          type={showConfirm ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((p) => !p)}
                          aria-label={showConfirm ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#46604E] hover:text-[#14532D] cursor-pointer"
                        >
                          {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Creating account...' : 'Register'}
                  </button>

                  <p className="text-sm text-center text-[#46604E]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setMessage(null);
                      }}
                      className="font-semibold text-[#14532D] hover:text-[#16A34A] cursor-pointer"
                    >
                      Sign in
                    </button>
                  </p>
                </form>
              ) : null}

              {mode === 'forgot' ? (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="forgot-email"
                      className="block text-sm font-medium text-[#14532D]"
                    >
                      Registered email address
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      maxLength={VALIDATION_LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Sending link...' : 'Send Reset Link'}
                  </button>
                  <p className="text-sm text-center text-[#46604E]">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setMessage(null);
                      }}
                      className="font-semibold text-[#14532D] hover:text-[#16A34A] cursor-pointer"
                    >
                      Back to sign in
                    </button>
                  </p>
                </form>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
