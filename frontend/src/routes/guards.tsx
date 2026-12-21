import { Navigate, Outlet, useLocation } from 'react-router'
import type { Role } from '../api/types'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/home'
import { FullPageSpinner } from '../components/FullPageSpinner'

/** Only signed-in users with the given role may enter; others are redirected. */
export function RequireRole({ role }: { role: Role }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullPageSpinner />

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (user.role !== role) {
    return <Navigate to={homePathFor(user.role)} replace />
  }

  return <Outlet />
}

/** Pages for signed-out visitors only (login, register). */
export function GuestOnly() {
  const { status, user } = useAuth()

  if (status === 'loading') return <FullPageSpinner />
  if (user) return <Navigate to={homePathFor(user.role)} replace />

  return <Outlet />
}
