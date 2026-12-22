import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { setUnauthorizedHandler } from '../api/client'
import { parseApiError } from '../api/errors'
import type { LoginPayload, User } from '../api/types'
import { FullPageError } from '../components/FullPageError'
import { tokenStorage } from '../lib/token-storage'
import { AuthContext, meQueryKey, type AuthContextValue } from './auth-context'

function canUseApp(user: User): boolean {
  return user.role === 'admin' || user.account_status === 'approved'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => tokenStorage.get())

  const dropToken = useCallback(() => {
    tokenStorage.clear()
    setToken(null)
  }, [])

  const clearSession = useCallback(() => {
    dropToken()
    queryClient.clear()
  }, [dropToken, queryClient])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  const meQuery = useQuery({
    queryKey: meQueryKey,
    enabled: token !== null,
    staleTime: Infinity,
    queryFn: async (): Promise<User | null> => {
      try {
        const user = await authApi.me()
        if (!canUseApp(user)) {
          dropToken()
          return null
        }
        return user
      } catch (error) {
        const { status } = parseApiError(error)
        if (status !== null && status < 500) {
          dropToken()
          return null
        }
        throw error
      }
    },
  })

  const user = token !== null ? (meQuery.data ?? null) : null

  const login = useCallback(
    async (payload: LoginPayload) => {
      const result = await authApi.login(payload)
      tokenStorage.set(result.token)
      queryClient.setQueryData(meQueryKey, result.user)
      setToken(result.token)
      return result.user
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
    } finally {
      clearSession()
    }
  }, [clearSession])

  let status: AuthContextValue['status'] = 'loading'
  if (token === null) status = 'unauthenticated'
  else if (user) status = 'authenticated'

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  )

  if (token !== null && !user && meQuery.isError) {
    return (
      <FullPageError
        message={parseApiError(meQuery.error).message}
        onRetry={() => void meQuery.refetch()}
        onSignOut={clearSession}
      />
    )
  }

  return <AuthContext value={value}>{children}</AuthContext>
}
