import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AuthPage } from '#/components/AuthPage'
import { API_BASE_URL, authClient } from '#/lib/auth-client'
import { CheckCircle2, Flame, Loader2, LogOut, ShieldAlert } from 'lucide-react'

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
        </section>
      </div>
    </main>
  )
}
