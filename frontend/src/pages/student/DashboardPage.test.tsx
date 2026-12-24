import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlans } from '../../api/plans'
import { getStudentCourses } from '../../api/student'
import { renderRoutes } from '../../test/render'
import { DashboardPage } from './DashboardPage'

vi.mock('../../api/plans')
vi.mock('../../api/student')

const renderPage = () => renderRoutes([{ path: '/', element: <DashboardPage /> }], { path: '/' })

describe('DashboardPage planning links', () => {
  beforeEach(() => {
    vi.mocked(getStudentCourses).mockResolvedValue([])
    vi.mocked(getPlans).mockResolvedValue([])
  })

  it('links to the next courses and to a new plan', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: 'عرض المقررات' })).toHaveAttribute('href', '/recommendations')
    expect(screen.getByRole('link', { name: 'إنشاء خطة' })).toHaveAttribute('href', '/plans/new')
  })

  it('mentions the latest saved plan', async () => {
    vi.mocked(getPlans).mockResolvedValue([
      {
        id: 7,
        target_semester: 5,
        term: 'regular',
        total_credit_hours: 15,
        max_credit_hours: 18,
        created_at: '2026-12-20T10:00:00Z',
        courses: [],
      },
    ])
    renderPage()
    expect(await screen.findByText(/آخر خطة محفوظة: الفصل الخامس، 15 ساعة/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'عرض الخطط' })).toHaveAttribute('href', '/plans')
  })
})
