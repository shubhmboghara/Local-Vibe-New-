import { Navigate, Outlet, useLocation } from "react-router-dom"
import { RefreshCw, ShieldAlert } from "lucide-react"
import { useAuth } from "@/app/providers/AuthProvider"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { Button } from "@/components/ui/Button"

function FullPageLoader() {
  return (
    <div className="min-h-dvh bg-ivory flex flex-col items-center justify-center gap-4 px-6">
      <BrandLogo />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-surface-muted">
        <div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] rounded-full bg-forest" />
      </div>
      <p className="text-xs text-ink-subtle">Restoring your neighborhood session…</p>
    </div>
  )
}

export function ProtectedRoute() {
  const { isAuthenticated, isLoading, sessionError, refreshUser } = useAuth()
  const location = useLocation()

  if (isLoading) return <FullPageLoader />

  if (!isAuthenticated) {
    if (sessionError) {
      return (
        <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-7 text-center shadow-[var(--shadow-card)] space-y-4">
            <BrandLogo className="justify-center" />
            <h1 className="text-lg font-bold text-ink">Unable to verify your session</h1>
            <p className="text-sm text-ink-muted leading-relaxed">{sessionError}</p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
              <Button onClick={() => refreshUser()}>
                <RefreshCw className="h-4 w-4" />
                Retry connection
              </Button>
              <Button
                variant="outline"
                onClick={() => window.location.assign("/login")}
              >
                Go to sign in
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export function AdminRoute() {
  const { isAuthenticated, isAdmin, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <FullPageLoader />
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!isAdmin) {
    return (
      <div className="min-h-dvh bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-7 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-ink">Admin access required</h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            This console is restricted to authorized community administrators. The server enforces authorization on every moderation action.
          </p>
          <Button
            variant="primary"
            onClick={() => window.location.assign("/app/feed")}
          >
            Return to neighborhood feed
          </Button>
        </div>
      </div>
    )
  }

  return <Outlet />
}

export function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <FullPageLoader />
  if (isAuthenticated) {
    return <Navigate to="/app/feed" replace />
  }
  return <Outlet />
}
