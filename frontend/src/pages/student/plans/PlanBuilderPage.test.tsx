import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlan, getRecommendations } from '../../../api/plans'
import type { Recommendations, StudyPlan } from '../../../api/types'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { PlanBuilderPage } from './PlanBuilderPage'

vi.mock('../../../api/plans')

const courses: Recommendations['courses'] = [
  makeCourse(5, 3, 4, 'خوارزميات'),
  makeCourse(2, 3, 4, 'شبكات'),
  makeCourse(8, 4, 3, 'إحصاء'),
  makeCourse(1, 4, 2, 'مهارات التواصل'),
].map((course, index) => ({ course, relevance_level: index === 0 ? 2 : null, recommended_percentage: null }))

const renderPage = (path = '/plans/new') =>
  renderRoutes(
    [
      { path: '/plans/new', element: <PlanBuilderPage /> },
      { path: '/plans/:planId', element: <p>تفاصيل الخطة</p> },
    ],
    { path },
  )

const course = (name: string) => screen.getByRole('checkbox', { name })
const saveButton = () => screen.getByRole('button', { name: 'حفظ الخطة' })

describe('PlanBuilderPage', () => {
  beforeEach(() => {
    vi.mocked(getRecommendations)
      .mockReset()
      .mockImplementation(async (term) => ({ max_credit_hours: term === 'summer' ? 9 : 10, courses }))
    vi.mocked(createPlan).mockReset().mockResolvedValue({ id: 12 } as StudyPlan)
  })

  it('preselects courses in order and skips the one that does not fit', async () => {
    renderPage()

    expect(await screen.findByRole('checkbox', { name: 'خوارزميات' })).toBeChecked()
    expect(course('شبكات')).toBeChecked()
    expect(course('إحصاء')).not.toBeChecked()
    expect(course('مهارات التواصل')).toBeChecked()
    expect(screen.getByText('مجموع الساعات: 10 من 10')).toBeInTheDocument()
    expect(course('خوارزميات').closest('tr')).toHaveTextContent('مهم')
  })

  it('does not allow a selection over the limit', async () => {
    const { user } = renderPage()

    expect(await screen.findByRole('checkbox', { name: 'إحصاء' })).toBeDisabled()
    expect(course('إحصاء')).toHaveAccessibleDescription('يتجاوز الحد الأعلى')

    await user.click(course('شبكات'))
    expect(course('إحصاء')).toBeEnabled()
    await user.click(course('إحصاء'))
    expect(screen.getByText('مجموع الساعات: 9 من 10')).toBeInTheDocument()
    expect(course('شبكات')).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'استعادة المقترح' }))
    expect(course('شبكات')).toBeChecked()
    expect(course('إحصاء')).not.toBeChecked()
  })

  it('saves the visible selection without a target semester by default', async () => {
    const { user, router } = renderPage()

    await user.click(await screen.findByRole('checkbox', { name: 'شبكات' }))
    await user.click(saveButton())

    expect(createPlan).toHaveBeenCalledExactlyOnceWith({ course_ids: [5, 1], term: 'regular' })
    await waitFor(() => expect(router.state.location.pathname).toBe('/plans/12'))
  })

  it('saves a summer plan with its own limit and the chosen target semester', async () => {
    const { user } = renderPage()

    await user.click(await screen.findByRole('radio', { name: 'فصل صيفي' }))
    expect(await screen.findByText('مجموع الساعات: 8 من 9')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(/الفصل المستهدف/), '6')
    await user.click(saveButton())

    expect(createPlan).toHaveBeenCalledExactlyOnceWith({ course_ids: [5, 2], term: 'summer', target_semester: 6 })
  })

  it('cannot save an empty plan', async () => {
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'إلغاء تحديد الكل' }))
    expect(saveButton()).toBeDisabled()
  })

  it('shows 422 messages as sent, the target semester one on its field', async () => {
    vi.mocked(createPlan).mockRejectedValue(
      httpError(422, {
        message: 'البيانات غير صالحة',
        errors: {
          course_ids: ['مجموع الساعات يتجاوز الحد الأعلى.'],
          target_semester: ['الفصل المستهدف غير صالح.'],
        },
      }),
    )
    const { user } = renderPage()
    await screen.findByRole('checkbox', { name: 'شبكات' })
    await user.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('مجموع الساعات يتجاوز الحد الأعلى.')
    expect(screen.getByLabelText(/الفصل المستهدف/)).toHaveAccessibleDescription(/الفصل المستهدف غير صالح\./)
    await waitFor(() => expect(getRecommendations).toHaveBeenCalledTimes(2))
  })

  it('shows a 409 message as sent', async () => {
    vi.mocked(createPlan).mockRejectedValue(
      httpError(409, { message: 'لا توجد مقررات متاحة لإنشاء خطة.', code: 'no_eligible_courses' }),
    )
    const { user } = renderPage()
    await screen.findByRole('checkbox', { name: 'شبكات' })
    await user.click(saveButton())
    expect(await screen.findByText('لا توجد مقررات متاحة لإنشاء خطة.')).toBeInTheDocument()
  })

  it('asks for the missing profile data instead of showing the builder', async () => {
    vi.mocked(getRecommendations).mockRejectedValue(
      httpError(409, { message: 'أكمل ملفك.', code: 'profile_incomplete', missing: ['specialization'] }),
    )
    renderPage()
    expect(await screen.findByRole('link', { name: 'تحديد الاختصاص' })).toHaveAttribute('href', '/profile')
    expect(screen.queryByRole('button', { name: 'حفظ الخطة' })).not.toBeInTheDocument()
  })
})
