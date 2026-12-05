import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AuthPage } from '#/components/AuthPage'
import { API_BASE_URL, authClient } from '#/lib/auth-client'
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Loader2,
  LogOut,
  ShieldAlert,
} from 'lucide-react'
import { RoastResult, type RoastApiResponse } from '#/components/RoastResult'

export const Route = createFileRoute('/')({ component: Home })

interface AccountStatus {
  googleConnected: boolean
  hasRefreshToken: boolean
  scope: string | null
  tokenExpiresAt: string | null
}

function Home() {
  const { data: session, isPending, refetch } = authClient.useSession()
  const [accountStatus, setAccountStatus] = useState<AccountStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [linkingGoogle, setLinkingGoogle] = useState(false)
  const [roasting, setRoasting] = useState(false)
  const [roastData, setRoastData] = useState<RoastApiResponse | null>(null)
  const [roastError, setRoastError] = useState<string | null>(null)

  useEffect(() => {
    if (!session?.user) {
      setAccountStatus(null)
      return
    }

    let cancelled = false
    setStatusLoading(true)
    fetch(`${API_BASE_URL}/api/me`, {
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return null
        return (await res.json()) as AccountStatus & { success: boolean }
      })
      .then((data) => {
        if (!cancelled && data?.success) {
          setAccountStatus({
            googleConnected: data.googleConnected,
            hasRefreshToken: data.hasRefreshToken,
            scope: data.scope,
            tokenExpiresAt: data.tokenExpiresAt,
          })
        }
      })
      .catch(() => {
        // Non-blocking status check
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [session?.user])

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0d0f] text-[#f7f5f0]">
        <Loader2 className="h-6 w-6 animate-spin text-[#e63926]" />
      </div>
    )
  }

  if (!session?.user) {
    return (
      <AuthPage
        onAuthenticated={() => {
          void refetch()
        }}
      />
    )
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await authClient.signOut()
      await refetch()
    } finally {
      setSigningOut(false)
    }
  }

  async function handleConnectGoogle() {
    setLinkingGoogle(true)
    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/`,
      })
    } catch {
      setLinkingGoogle(false)
    }
  }

  async function handleRoastMe() {
    setRoastError(null)
    setRoasting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/roast`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = (await response.json().catch(() => null)) as
        | (RoastApiResponse & { message?: string })
        | null

      if (!response.ok || !data?.success) {
        setRoastError(
          data?.message ||
            'Could not generate your roast. Make sure your Google account is connected and try again.',
        )
        return
      }

      setRoastData(data)
    } catch {
      setRoastError(
        'Could not reach the roast server. Make sure the backend is running and try again.',
      )
    } finally {
      setRoasting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0d0d0f] px-6 py-8 text-[#f7f5f0] sm:px-10">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between border-b border-[#26262c] pb-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e63926] text-white">
              <Flame className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              YT Roaster
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2f2f37] bg-[#16161b] px-3.5 py-2 text-sm font-medium text-[#f7f5f0] transition-colors hover:border-[#464652] hover:bg-[#1e1e24] disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span>Sign out</span>
          </button>
        </header>

        <section className="mt-10 rounded-2xl border border-[#26262c] bg-[#141418] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            {session.user.image ? (
              <img
                src={session.user.image}
                alt={session.user.name}
                className="h-14 w-14 rounded-full border border-[#2f2f37] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e63926] font-display text-xl font-bold text-white">
                {session.user.name.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#f7f5f0]">
                {session.user.name}
              </h1>
              <p className="mt-0.5 text-sm text-[#a6a29a]">
                {session.user.email}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[#26262c] pt-6">
            {statusLoading ? (
              <div className="flex items-center gap-2.5 text-sm text-[#a6a29a]">
                <Loader2 className="h-4 w-4 animate-spin text-[#e63926]" />
                <span>Checking stored Google OAuth token...</span>
              </div>
            ) : accountStatus?.googleConnected ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-semibold">
                    Google access token saved in database
                  </p>
                  <p className="mt-1 text-emerald-200/80">
                    Your Google OAuth session and YouTube read-only permissions
                    are linked to your account.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#2f2f37] bg-[#1a1a20] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#e63926]" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#f7f5f0]">
                      Google YouTube token not connected yet
                    </p>
                    <p className="mt-0.5 text-[#a6a29a]">
                      Connect Google so YT Roaster can store your access token
                      and read liked videos.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={linkingGoogle}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e63926] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#cc2d1b] disabled:opacity-60"
                >
                  {linkingGoogle ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  <span>Connect Google</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#26262c] bg-[#18181d] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-[#f7f5f0]">
                Ready for the truth?
              </h2>
              <p className="mt-0.5 text-sm text-[#a6a29a]">
                We&apos;ll inspect your liked YouTube videos and hand the mic to
                an unforgiving AI roaster.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRoastMe}
              disabled={roasting}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e63926] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(230,57,38,0.65)] transition-all hover:bg-[#cc2d1b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {roasting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Roasting...</span>
                </>
              ) : (
                <>
                  <Flame className="h-4 w-4" strokeWidth={2.2} />
                  <span>Roast Me</span>
                </>
              )}
            </button>
          </div>
        </section>

        {roastError ? (
          <div
            role="alert"
            className="roast-reveal mt-6 flex items-start gap-3 rounded-2xl border border-[#e63926]/40 bg-[#231416] p-4 text-sm text-[#ffd6d0]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#e63926]" />
            <div>
              <p className="font-semibold text-[#ffffff]">
                The roast misfired
              </p>
              <p className="mt-0.5 text-[#f0b9b1]">{roastError}</p>
            </div>
          </div>
        ) : null}

        {roastData ? (
          <RoastResult
            data={roastData}
            onRoastAgain={handleRoastMe}
            isRoasting={roasting}
          />
        ) : null}
      </div>
    </main>
  )
}
