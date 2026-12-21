import type { Role } from '../api/types'

/** Landing route for each role after sign-in. */
export function homePathFor(role: Role): string {
  return role === 'admin' ? '/admin' : '/'
}

/** Whether `pathname` belongs to the area that `role` may visit. */
export function isPathAllowedFor(role: Role, pathname: string): boolean {
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/admin/')
  return role === 'admin' ? isAdminArea : !isAdminArea
}
