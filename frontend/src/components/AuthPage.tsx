import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Loader2,
} from 'lucide-react'
import { authClient } from '#/lib/auth-client'

type AuthMode = 'signin' | 'signup'

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0"
      viewBox="0 0 24 24"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

export function AuthPage({
  onAuthenticated,
}: {
  onAuthenticated?: () => void
}) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isGooglePending, setIsGooglePending] = useState(false)
  const [isEmailPending, setIsEmailPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isBusy = isGooglePending || isEmailPending

  function switchMode(nextMode: AuthMode) {
    if (isBusy) return
    setMode(nextMode)
    setErrorMessage(null)
  }

  async function handleGoogleLogin() {
    setErrorMessage(null)
    setIsGooglePending(true)
    try {
      const callbackURL = `${window.location.origin}/`
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL,
      })
      if (result.error) {
        setErrorMessage(
          result.error.message ||
            'Could not start Google sign-in. Check your connection and try again.',
        )
        setIsGooglePending(false)
      }
    } catch {
      setErrorMessage(
        'Could not reach the authentication server. Make sure the server is running and try again.',
      )
      setIsGooglePending(false)
    }
  }

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const trimmedEmail = email.trim()
    const trimmedName = name.trim()

    if (mode === 'signup' && trimmedName.length < 2) {
      setErrorMessage(
        'Enter your name (at least 2 characters) to create an account.',
      )
      return
    }
    if (!trimmedEmail) {
      setErrorMessage('Enter your email address to continue.')
      return
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.')
      return
    }

    setIsEmailPending(true)
    try {
      if (mode === 'signin') {
        const result = await authClient.signIn.email({
          email: trimmedEmail,
          password,
          callbackURL: `${window.location.origin}/`,
        })
        if (result.error) {
          setErrorMessage(
            result.error.message ||
              'Invalid email or password. Double-check your credentials or switch to Create account.',
          )
          return
        }
      } else {
        const result = await authClient.signUp.email({
          name: trimmedName,
          email: trimmedEmail,
          password,
          callbackURL: `${window.location.origin}/`,
        })
        if (result.error) {
          setErrorMessage(
            result.error.message ||
              'Could not create your account. Try a different email or sign in instead.',
          )
          return
        }
      }

      onAuthenticated?.()
    } catch {
      setErrorMessage(
        'Could not reach the authentication server. Verify the backend is running on port 8080.',
      )
    } finally {
      setIsEmailPending(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0d0d0f] text-[#f7f5f0] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left editorial stage */}
      <section className="relative flex flex-col justify-between border-b border-[#26262c] px-6 py-8 sm:px-10 sm:py-10 lg:border-r lg:border-b-0 lg:px-14 lg:py-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e63926] text-white">
              <Flame className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#f7f5f0]">
              YT Roaster
            </span>
          </div>
          <span className="text-xs font-medium text-[#a6a29a]">
            YouTube Taste Audit
          </span>
        </div>

        <div className="my-10 max-w-xl lg:my-0">
          <h1 className="font-display text-4xl leading-[1.04] font-bold tracking-[-0.03em] text-[#f7f5f0] sm:text-5xl lg:text-[3.35rem]">
            Your liked videos say more than you think.
          </h1>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#b9b4ab] sm:text-lg">
            Sign in with Google to pull your liked YouTube history and get an
            unfiltered AI roast of your late-night rabbit holes.
          </p>

          <dl className="mt-10 grid gap-6 border-t border-[#26262c] pt-7 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-semibold text-[#f7f5f0]">
                Read-only YouTube scope
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-[#a6a29a]">
                Reads only your liked and disliked video list. Never edits
                playlists or subscriptions.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-[#f7f5f0]">
                Persistent OAuth session
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-[#a6a29a]">
                Your Google access token and profile are saved securely to the
                database when you log in.
              </dd>
            </div>
          </dl>
        </div>

        <p className="hidden text-xs text-[#7d7972] lg:block">
          Built for brutally honest YouTube taste critiques.
        </p>
      </section>

      {/* Right unified Sign In / Sign Up surface */}
      <section className="flex items-center justify-center bg-[#f7f5f0] px-5 py-10 text-[#141418] sm:px-10 lg:px-14">
        <div className="w-full max-w-[420px]">
          {/* Single-page mode switcher */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-xl border border-[#dfdcd3] bg-[#ece8df] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              disabled={isBusy}
              onClick={() => switchMode('signin')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                mode === 'signin'
                  ? 'bg-[#ffffff] text-[#141418] shadow-[0_1px_3px_rgba(20,20,24,0.1)]'
                  : 'text-[#4e4d49] hover:text-[#141418]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              disabled={isBusy}
              onClick={() => switchMode('signup')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                mode === 'signup'
                  ? 'bg-[#ffffff] text-[#141418] shadow-[0_1px_3px_rgba(20,20,24,0.1)]'
                  : 'text-[#4e4d49] hover:text-[#141418]'
              }`}
            >
              Create account
            </button>
          </div>

          <div className="mt-7">
            <h2 className="font-display text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-[#141418]">
              {mode === 'signin'
                ? 'Welcome back'
                : 'Create your YT Roaster account'}
            </h2>
            <p className="mt-1.5 text-sm text-[#4e4d49]">
              {mode === 'signin'
                ? 'Continue with Google to sync your YouTube access token, or sign in with email.'
                : 'Start with Google for instant YouTube access, or register with your email.'}
            </p>
          </div>

          {/* Primary Google OAuth action */}
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isBusy}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#cfc9bc] bg-[#ffffff] px-4 py-3 text-sm font-semibold text-[#141418] shadow-[0_2px_6px_rgba(20,20,24,0.06)] transition-all hover:border-[#b8b0a0] hover:bg-[#fcfbf8] active:translate-y-[0.5px] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGooglePending ? (
                <Loader2 className="h-[18px] w-[18px] animate-spin text-[#4e4d49]" />
              ) : (
                <GoogleMark />
              )}
              <span>
                {isGooglePending
                  ? 'Connecting to Google...'
                  : 'Continue with Google'}
              </span>
            </button>
            <p className="mt-2 text-center text-xs text-[#5d5b55]">
              Connects read-only YouTube permissions and stores your OAuth
              token.
            </p>
          </div>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#dfdcd3]" />
            <span className="text-xs font-medium text-[#5d5b55]">
              or continue with email
            </span>
            <div className="h-px flex-1 bg-[#dfdcd3]" />
          </div>

          {/* Error banner */}
          {errorMessage ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#e63926]/35 bg-[#e63926]/8 px-3.5 py-3 text-sm text-[#991f13]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#e63926]" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {/* Email + password form */}
          <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
            {mode === 'signup' ? (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-[#141418]"
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  disabled={isBusy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#141418] placeholder-[#827e75] transition-colors focus:border-[#141418] focus:outline-none disabled:bg-[#f0ede6]"
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-[#141418]"
              >
                Email address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={isBusy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#d6d2c7] bg-[#ffffff] px-3.5 py-2.5 text-sm text-[#141418] placeholder-[#827e75] transition-colors focus:border-[#141418] focus:outline-none disabled:bg-[#f0ede6]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-[#141418]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  required
                  minLength={8}
                  disabled={isBusy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signin'
                      ? 'Enter your password'
                      : 'At least 8 characters'
                  }
                  className="w-full rounded-xl border border-[#d6d2c7] bg-[#ffffff] py-2.5 pr-10 pl-3.5 text-sm text-[#141418] placeholder-[#827e75] transition-colors focus:border-[#141418] focus:outline-none disabled:bg-[#f0ede6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-[#5d5b55] hover:text-[#141418]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e63926] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(230,57,38,0.28)] transition-all hover:bg-[#cc2d1b] active:translate-y-[0.5px] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isEmailPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'signin'
                      ? 'Signing in...'
                      : 'Creating account...'}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'signin' ? 'Sign in' : 'Create account'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#4e4d49]">
            {mode === 'signin' ? (
              <>
                New to YT Roaster?{' '}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => switchMode('signup')}
                  className="cursor-pointer font-semibold text-[#141418] underline decoration-[#e63926] decoration-2 underline-offset-4 hover:text-[#e63926]"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => switchMode('signin')}
                  className="cursor-pointer font-semibold text-[#141418] underline decoration-[#e63926] decoration-2 underline-offset-4 hover:text-[#e63926]"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </section>
    </main>
  )
}
