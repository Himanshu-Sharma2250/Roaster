import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AuthPage } from '#/components/AuthPage'
import { Navbar, type AccountStatus } from '#/components/Navbar'
import { RoastResult, type RoastApiResponse } from '#/components/RoastResult'
import { API_BASE_URL, authClient } from '#/lib/auth-client'
import {
  AlertCircle,
  Flame,
  Loader2,
  ShieldAlert,
  TvMinimalPlay,
} from 'lucide-react'

export const Route = createFileRoute('/')({ component: Home })

function RoastSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Generating your roast"
      className="mt-6 overflow-hidden rounded-2xl border border-[#26262c] bg-[#141418]"
    >
      <div className="flex items-center justify-between border-b border-[#26262c] bg-[#181517] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-xl bg-[#e63926]/25" />
          <div className="space-y-1.5">
            <div className="h-4 w-36 animate-pulse rounded bg-[#26262c]" />
            <div className="h-3 w-48 animate-pulse rounded bg-[#202026]" />
          </div>
        </div>
      </div>

      <div className="space-y-4 px-6 py-7 sm:px-8">
        <div className="h-4 w-11/12 animate-pulse rounded bg-[#26262c]" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-[#26262c]" />
        <div className="pt-2">
          <div className="h-5 w-32 animate-pulse rounded bg-[#2a2a31]" />
        </div>
        <div className="space-y-2.5 pl-4">
          <div className="h-3.5 w-full animate-pulse rounded bg-[#202026]" />
          <div className="h-3.5 w-10/12 animate-pulse rounded bg-[#202026]" />
          <div className="h-3.5 w-9/12 animate-pulse rounded bg-[#202026]" />
        </div>
        <div className="pt-2">
          <div className="h-12 w-full animate-pulse rounded-xl bg-[#1b1517]" />
        </div>
      </div>
    </section>
  )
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
            'Could not generate your roast. Make sure your Google account is connected with YouTube permissions and try again.',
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

  const hasYoutubeScope = Boolean(
    accountStatus?.scope?.includes('youtube.readonly'),
  )
  const needsGoogleAction =
    !statusLoading &&
    accountStatus !== null &&
    (!accountStatus.googleConnected || !hasYoutubeScope)

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-[#f7f5f0]">
      <Navbar
        user={session.user}
        accountStatus={accountStatus}
        statusLoading={statusLoading}
        signingOut={signingOut}
        linkingGoogle={linkingGoogle}
        onSignOut={handleSignOut}
        onConnectGoogle={handleConnectGoogle}
      />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
        {needsGoogleAction ? (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-[#2f2f37] bg-[#16161b] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#e63926]" />
              <div className="text-sm">
                <p className="font-semibold text-[#f7f5f0]">
                  {accountStatus?.googleConnected
                    ? 'YouTube read-only permission is missing'
                    : 'Google YouTube token not connected yet'}
                </p>
                <p className="mt-0.5 text-[#a6a29a]">
                  {accountStatus?.googleConnected
                    ? 'Reconnect Google and check "View your YouTube account" on the consent screen.'
                    : 'Connect Google so YT Roaster can store your access token and read your liked videos.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleConnectGoogle}
              disabled={linkingGoogle}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#e63926] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#cc2d1b] disabled:opacity-60"
            >
              {linkingGoogle ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>
                {accountStatus?.googleConnected
                  ? 'Reconnect Google'
                  : 'Connect Google'}
              </span>
            </button>
          </div>
        ) : null}

        <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#26262c] bg-[#141418] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#f7f5f0] sm:text-3xl">
              Ready for the truth?
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#a6a29a]">
              We&apos;ll pull your liked YouTube videos and hand the mic to an
              unforgiving AI roaster.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRoastMe}
            disabled={roasting}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e63926] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(230,57,38,0.65)] transition-all duration-150 hover:bg-[#cc2d1b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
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
        </section>

        {roastError ? (
          <div
            role="alert"
            className="roast-reveal mt-6 flex items-start gap-3 rounded-2xl border border-[#e63926]/40 bg-[#231416] p-4 text-sm text-[#ffd6d0]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#e63926]" />
            <div>
              <p className="font-semibold text-[#ffffff]">The roast misfired</p>
              <p className="mt-0.5 text-[#f0b9b1]">{roastError}</p>
            </div>
          </div>
        ) : null}

        {roasting && !roastData ? (
          <RoastSkeleton />
        ) : roastData ? (
          <RoastResult
            data={roastData}
            onRoastAgain={handleRoastMe}
            isRoasting={roasting}
          />
        ) : !roastError ? (
          <section className="mt-6 flex items-start gap-4 rounded-2xl border border-dashed border-[#26262c] bg-[#111115] p-6 text-sm text-[#a6a29a]">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#26262c] bg-[#16161b] text-[#e63926]">
              <TvMinimalPlay className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold text-[#f7f5f0]">
                Nothing roasted yet
              </p>
              <p className="mt-1 leading-relaxed">
                Click <strong className="text-[#f7f5f0]">Roast Me</strong> above
                to analyze your liked video titles, channels, and tags. Your
                YouTube data is read-only and never modified.
              </p>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  )
}
