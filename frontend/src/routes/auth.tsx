import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { AuthPage } from '#/components/AuthPage'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/auth')({
  component: AuthRouteComponent,
})

function AuthRouteComponent() {
  const navigate = useNavigate()
  const { data: session, isPending } = authClient.useSession()

  useEffect(() => {
    if (!isPending && session?.user) {
      void navigate({ to: '/', replace: true })
    }
  }, [isPending, session?.user, navigate])

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0d0f] text-[#f7f5f0]">
        <Loader2 className="h-6 w-6 animate-spin text-[#e63926]" />
      </div>
    )
  }

  if (session?.user) {
    return null
  }

  return (
    <AuthPage
      onAuthenticated={() => {
        void navigate({ to: '/', replace: true })
      }}
    />
  )
}
