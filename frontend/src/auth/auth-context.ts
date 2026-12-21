import { createContext, useContext } from 'react'
import type { LoginPayload, User } from '../api/types'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  /** Signs in, stores the token and returns the user. Throws on failure. */
  login: (payload: LoginPayload) => Promise<User>
  /** Revokes the token on the server (best effort) and clears the session. */
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export const meQueryKey = ['auth', 'me'] as const
