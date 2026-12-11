import { Navigate, Outlet, useLocation } from 'react-router'
import { useSessionStore } from '@/features/auth/sessionStore'
import { Splash } from './Splash'

export function RequireAuth() {
  const ready = useSessionStore((s) => s.ready)
  const signedIn = useSessionStore((s) => !!s.session)
  const location = useLocation()
  if (!ready) return <Splash />
  if (!signedIn) return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}
