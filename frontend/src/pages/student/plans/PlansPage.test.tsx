import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deletePlan, getPlan, getPlans } from '../../../api/plans'
import type { StudyPlan } from '../../../api/types'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { PlanDetailPage } from './PlanDetailPage'
import { PlansPage } from './PlansPage'

vi.mock('../../../api/plans')

const newest: StudyPlan = {
  id: 7,
  target_semester: 5,
  term: 'regular',
  total_credit_hours: 7,
  max_credit_hours: 18,
  created_at: '2026-12-20T10:00:00Z',
  courses: [makeCourse(1, 5, 3, 'قواعد البيانات'), makeCourse(2, 5, 4, 'نظم التشغيل')],
}
const oldest: StudyPlan = {
  ...newest,
  id: 3,
  term: 'summer',
  target_semester: 4,
  total_credit_hours: 3,
  max_credit_hours: 9,
  courses: [makeCourse(3, 4, 3)],
}

const renderAt = (path: string) =>
  renderRoutes(
    [
      { path: '/plans', element: <PlansPage /> },
      { path: '/plans/:planId', element: <PlanDetailPage /> },
    ],
    { path },
  )

beforeEach(() => {
  vi.mocked(getPlans).mockReset().mockResolvedValue([newest, oldest])
  vi.mocked(getPlan).mockReset().mockResolvedValue(newest)
  vi.mocked(deletePlan).mockReset().mockResolvedValue(undefined)
})

describe('PlansPage', () => {
  it('lists the saved plans in the server order', async () => {
    renderAt('/plans')

    const table = await screen.findByRole('table', { name: 'الخطط المحفوظة' })
    const [, first, second] = within(table).getAllByRole('row')
    expect(within(first).getByRole('link', { name: 'الفصل الخامس' })).toHaveAttribute('href', '/plans/7')
    expect(first).toHaveTextContent('7 من 18')
    expect(second).toHaveTextContent('فصل صيفي')
    expect(second).toHaveTextContent('3 من 9')
  })

  it('shows an empty state', async () => {
    vi.mocked(getPlans).mockResolvedValue([])
    renderAt('/plans')
    expect(await screen.findByText('لا توجد خطط محفوظة')).toBeInTheDocument()
  })
})

describe('PlanDetailPage', () => {
  it('shows a plan above the current limit as a normal plan', async () => {
    const saved = { ...newest, total_credit_hours: 18, max_credit_hours: 12 }
    vi.mocked(getPlans).mockResolvedValue([saved])
    vi.mocked(getPlan).mockResolvedValue(saved)
    const { user } = renderAt('/plans')

    expect(await screen.findByText('(الحد حالياً 12)')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'الفصل الخامس' }))

    expect(await screen.findByText('الحد الأعلى حالياً')).toBeInTheDocument()
    expect(screen.getByText('12 ساعة')).toBeInTheDocument()
    expect(screen.getByText(/عندما كان الحد أعلى/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('deletes the plan only after confirmation, then returns to the list', async () => {
    const { user, router } = renderAt('/plans/7')

    await user.click(await screen.findByRole('button', { name: 'حذف الخطة' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'إلغاء' }))
    expect(deletePlan).not.toHaveBeenCalled()

    vi.mocked(getPlans).mockResolvedValue([oldest])
    await user.click(screen.getByRole('button', { name: 'حذف الخطة' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'حذف الخطة' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/plans'))
    expect(deletePlan).toHaveBeenCalledExactlyOnceWith(7)
    expect(getPlan).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('link', { name: 'الفصل الرابع' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'الفصل الخامس' })).not.toBeInTheDocument()
  })

  it('stays on the page with the server message when deletion fails', async () => {
    vi.mocked(deletePlan).mockRejectedValue(httpError(500, { message: 'تعذّر تنفيذ الطلب.' }))
    const { user, router } = renderAt('/plans/7')

    await user.click(await screen.findByRole('button', { name: 'حذف الخطة' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'حذف الخطة' }))

    expect(await screen.findByText('تعذّر تنفيذ الطلب.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/plans/7')
  })

  it('reports a plan that does not exist', async () => {
    vi.mocked(getPlan).mockRejectedValue(httpError(404, { message: 'غير موجود' }))
    renderAt('/plans/99')
    expect(await screen.findByText('الخطة غير موجودة')).toBeInTheDocument()
  })
})
