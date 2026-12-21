import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { User } from '../api/types'
import { AuthContext, type AuthContextValue } from './auth-context'

/**
 * Holds the signed-in user. The session is not persisted yet:
 * the API client and token handling are wired in separately.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  const logout = useCallback(async () => {
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status: user ? 'authenticated' : 'unauthenticated', user, logout }),
    [user, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
