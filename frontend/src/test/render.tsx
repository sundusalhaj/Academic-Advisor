import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { vi } from 'vitest'
import type { Course, User } from '../api/types'
import { AuthContext, type AuthContextValue } from '../auth/auth-context'

export function makeUser(profile: Partial<NonNullable<User['profile']>> = {}): User {
  return {
    id: 1,
    role: 'student',
    account_status: 'approved',
    email: null,
    created_at: '2026-12-01T00:00:00Z',
    profile: {
      university_id: '202312345',
      full_name: 'سارة أحمد',
      academic_year: 3,
      gpa: 3.1,
      specialization: { id: 2, name: 'الذكاء الصنعي', description: null },
      career_path: null,
      student_card_image_url: '',
      ...profile,
    },
  }
}

export function makeCourse(id: number, semester: number, hours: number, name = `مقرر ${id}`): Course {
  return { id, code: `RQ${semester}${id}`, name, credit_hours: hours, semester_number: semester, description: null }
}

export function renderRoutes(routes: RouteObject[], { path, user = makeUser() }: { path: string; user?: User }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const auth: AuthContextValue = { status: 'authenticated', user, login: vi.fn(), logout: vi.fn() }
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={client}>
      <AuthContext value={auth}>
        <RouterProvider router={router} />
      </AuthContext>
    </QueryClientProvider>,
  )
  return { router, client, user: userEvent.setup() }
}
