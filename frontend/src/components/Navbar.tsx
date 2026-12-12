import { useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  Database,
  Flame,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'

export interface AccountStatus {
  googleConnected: boolean
  hasRefreshToken: boolean
  scope: string | null
  tokenExpiresAt: string | null
}

interface NavbarProps {
  user: {
    name: string
    email: string
    image?: string | null
  }
  accountStatus: AccountStatus | null
  statusLoading: boolean
  signingOut: boolean
  linkingGoogle: boolean
  onSignOut: () => void
  onConnectGoogle: () => void
}

function formatExpiry(iso: string | null): string {
  if (!iso) return 'Unknown'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function Navbar({
  user,
  accountStatus,
  statusLoading,
  signingOut,
  linkingGoogle,
  onSignOut,
  onConnectGoogle,
}: NavbarProps) {
  const [tokenMenuOpen, setTokenMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const tokenRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const hasYoutubeScope = Boolean(
    accountStatus?.scope?.includes('youtube.readonly'),
  )
  const isFullyConnected = Boolean(
    accountStatus?.googleConnected && hasYoutubeScope,
  )

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node
      if (tokenRef.current && !tokenRef.current.contains(target)) {
        setTokenMenuOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setTokenMenuOpen(false)
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b border-[#26262c] bg-[#0d0d0f]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-8">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e63926] text-white">
            <Flame className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="text-base font-bold tracking-tight text-[#f7f5f0]">
            YT Roaster
          </span>
        </div>

        {/* Right controls: Google DB token status + User profile */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Google Access Token Status */}
          <div ref={tokenRef} className="relative">
            {statusLoading ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#26262c] bg-[#141418] px-3 py-1.5 text-xs text-[#a6a29a]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#e63926]" />
                <span className="hidden sm:inline">Checking token...</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTokenMenuOpen((prev) => !prev)
                  setProfileMenuOpen(false)
                }}
                aria-expanded={tokenMenuOpen}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  isFullyConnected
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15'
                    : accountStatus?.googleConnected
                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/15'
                      : 'border-[#e63926]/40 bg-[#e63926]/10 text-[#ffb4a8] hover:bg-[#e63926]/20'
                }`}
              >
                {isFullyConnected ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <ShieldAlert
                    className={`h-3.5 w-3.5 shrink-0 ${
                      accountStatus?.googleConnected
                        ? 'text-amber-400'
                        : 'text-[#e63926]'
                    }`}
                  />
                )}
                <span className="hidden md:inline">
                  {isFullyConnected
                    ? 'Google token saved in DB'
                    : accountStatus?.googleConnected
                      ? 'YouTube scope missing'
                      : 'Google not connected'}
                </span>
                <span className="md:hidden">
                  {isFullyConnected
                    ? 'Token saved'
                    : accountStatus?.googleConnected
                      ? 'Scope missing'
                      : 'Connect'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>
            )}

            {tokenMenuOpen && !statusLoading ? (
              <div
                role="dialog"
                aria-label="Google access token details"
                className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-[#2f2f37] bg-[#16161b] p-4 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-start gap-2.5">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#a6a29a]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#f7f5f0]">
                      {accountStatus?.googleConnected
                        ? 'Google access token saved in database'
                        : 'No Google token in database'}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#a6a29a]">
                      {isFullyConnected
                        ? 'Your OAuth access token and YouTube read-only permission are stored and ready.'
                        : accountStatus?.googleConnected
                          ? 'A Google token is saved, but it lacks the youtube.readonly scope. Reconnect and check the YouTube permission box.'
                          : 'Connect your Google account so YT Roaster can read your liked videos.'}
                    </p>
                  </div>
                </div>

                {accountStatus?.googleConnected ? (
                  <dl className="mt-3.5 space-y-2 border-t border-[#26262c] pt-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#a6a29a]">YouTube scope</dt>
                      <dd
                        className={`font-medium ${
                          hasYoutubeScope
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {hasYoutubeScope ? 'Granted' : 'Missing'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#a6a29a]">Refresh token</dt>
                      <dd className="font-medium text-[#f7f5f0]">
                        {accountStatus.hasRefreshToken ? 'Stored' : 'Not stored'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#a6a29a]">Expires</dt>
                      <dd className="font-medium tabular-nums text-[#f7f5f0]">
                        {formatExpiry(accountStatus.tokenExpiresAt)}
                      </dd>
                    </div>
                  </dl>
                ) : null}

                {!isFullyConnected ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTokenMenuOpen(false)
                      onConnectGoogle()
                    }}
                    disabled={linkingGoogle}
                    className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#e63926] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#cc2d1b] disabled:opacity-60"
                  >
                    {linkingGoogle ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {accountStatus?.googleConnected
                        ? 'Reconnect Google'
                        : 'Connect Google'}
                    </span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* User Profile & Details */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev)
                setTokenMenuOpen(false)
              }}
              aria-expanded={profileMenuOpen}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#26262c] bg-[#141418] py-1.5 pr-2.5 pl-1.5 text-left transition-colors duration-150 hover:border-[#3a3a44] hover:bg-[#1a1a20]"
            >
              {user.image ? (
                <img
                  src={user.image}
                  alt={user.name}
                  className="h-7 w-7 shrink-0 rounded-md border border-[#2f2f37] object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#e63926] text-xs font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[140px] truncate text-xs font-semibold leading-tight text-[#f7f5f0]">
                  {user.name}
                </p>
                <p className="max-w-[140px] truncate text-[11px] leading-tight text-[#a6a29a]">
                  {user.email}
                </p>
              </div>

              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#a6a29a]" />
            </button>

            {profileMenuOpen ? (
              <div
                role="dialog"
                aria-label="User profile"
                className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-[#2f2f37] bg-[#16161b] p-3 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-center gap-3 border-b border-[#26262c] pb-3">
                  {user.image ? (
                    <img
                      src={user.image}
                      alt={user.name}
                      className="h-10 w-10 shrink-0 rounded-lg border border-[#2f2f37] object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e63926] text-sm font-bold text-white">
                      {user.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#f7f5f0]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[#a6a29a]">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="mt-2 inline-flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#f7f5f0] transition-colors duration-150 hover:bg-[#222229] disabled:opacity-60"
                >
                  {signingOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5 text-[#a6a29a]" />
                  )}
                  <span>Sign out</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}
