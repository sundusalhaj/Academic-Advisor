import { QueryClient } from '@tanstack/react-query'
import { parseApiError } from '../api/errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Retry network/server failures once; 4xx answers will not change on retry.
      retry: (failureCount, error) => {
        const { status } = parseApiError(error)
        if (status !== null && status < 500) return false
        return failureCount < 1
      },
    },
  },
})
