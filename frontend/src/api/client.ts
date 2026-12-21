import axios from 'axios'
import { API_URL } from '../config'
import { tokenStorage } from '../lib/token-storage'

/**
 * Shared axios instance. No default Content-Type: axios sets JSON for plain
 * objects and lets the browser set the multipart boundary for FormData.
 */
export const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
  timeout: 30_000,
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

/** Registers what to do when an authenticated request gets a 401. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const sentToken = Boolean(error.config?.headers?.Authorization)
      if (sentToken) {
        tokenStorage.clear()
        onUnauthorized?.()
      }
    }
    return Promise.reject(error)
  },
)
