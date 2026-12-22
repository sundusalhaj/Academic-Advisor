import { Navigate, Outlet, useLocation } from 'react-router'
import type { Role } from '../api/types'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/home'
import { FullPageSpinner } from '../components/FullPageSpinner'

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

export function GuestOnly() {
  const { status, user } = useAuth()

  if (status === 'loading') return <FullPageSpinner />
  if (user) return <Navigate to={homePathFor(user.role)} replace />

  return <Outlet />
}
