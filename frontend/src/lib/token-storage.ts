const TOKEN_KEY = 'academic-advisor.token'

export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token)
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
    }
  },
}
