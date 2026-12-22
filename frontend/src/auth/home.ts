import type { Role } from '../api/types'

export function homePathFor(role: Role): string {
  return role === 'admin' ? '/admin' : '/'
}

export function isPathAllowedFor(role: Role, pathname: string): boolean {
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/admin/')
  return role === 'admin' ? isAdminArea : !isAdminArea
}
