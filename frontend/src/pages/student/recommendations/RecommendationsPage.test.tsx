import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getRecommendations } from '../../../api/plans'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { RecommendationsPage } from './RecommendationsPage'

vi.mock('../../../api/plans')

const renderPage = (path = '/recommendations') =>
  renderRoutes([{ path: '/recommendations', element: <RecommendationsPage /> }], { path })

describe('RecommendationsPage', () => {
  beforeEach(() => {
    vi.mocked(getRecommendations).mockReset()
  })

  it('keeps the server order and shows a dash for missing values', async () => {
    vi.mocked(getRecommendations).mockResolvedValue({
      max_credit_hours: 18,
      courses: [
        { course: makeCourse(9, 3, 3, 'خوارزميات'), relevance_level: 3, recommended_percentage: 85.71 },
        { course: makeCourse(4, 3, 3, 'شبكات'), relevance_level: null, recommended_percentage: null },
      ],
    })
    renderPage()

    const table = await screen.findByRole('table', { name: 'المقررات التالية' })
    const [, first, second] = within(table).getAllByRole('row')
    const cells = (row: HTMLElement) => within(row).getAllByRole('cell').map((cell) => cell.textContent)
    expect(cells(first)).toEqual(['1', 'RQ39', 'خوارزميات', 'الفصل الثالث', '3', 'أساسي', '85.7%'])
    expect(cells(second).slice(5)).toEqual(['—غير مرتبط', '—'])
    expect(screen.getByText('18 ساعة')).toBeInTheDocument()
    expect(screen.queryByText(/لا يؤثر هذا المعيار/)).not.toBeInTheDocument()
    expect(getRecommendations).toHaveBeenCalledWith('regular')
  })

  it('switches to the summer term and its limit', async () => {
    vi.mocked(getRecommendations).mockImplementation(async (term) => ({
      max_credit_hours: term === 'summer' ? 9 : 18,
      courses: [{ course: makeCourse(1, 1, 3), relevance_level: null, recommended_percentage: null }],
    }))
    const { user, router } = renderPage()

    await screen.findByText('18 ساعة')
    await user.click(screen.getByRole('radio', { name: 'فصل صيفي' }))

    expect(await screen.findByText('9 ساعات')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?term=summer')
  })

  it('lists only what the profile is missing, each with the page that fixes it', async () => {
    vi.mocked(getRecommendations).mockRejectedValue(
      httpError(409, {
        message: 'أكمل ملفك الأكاديمي أولاً.',
        code: 'profile_incomplete',
        missing: ['gpa', 'completed_courses'],
      }),
    )
    renderPage()

    const list = await screen.findByRole('list', { name: 'البيانات الناقصة' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list).getByRole('link', { name: 'إدخال المعدل' })).toHaveAttribute('href', '/profile')
    expect(within(list).getByRole('link', { name: 'إدخال المقررات' })).toHaveAttribute('href', '/profile/courses')
    expect(screen.getByText('أكمل ملفك الأكاديمي أولاً.')).toBeInTheDocument()
  })

  it('explains an empty list', async () => {
    vi.mocked(getRecommendations).mockResolvedValue({ max_credit_hours: 18, courses: [] })
    renderPage()
    expect(await screen.findByText('لا توجد مقررات متاحة لك حالياً')).toBeInTheDocument()
  })

  it('shows any other error with a retry', async () => {
    vi.mocked(getRecommendations).mockRejectedValue(httpError(500, {}))
    renderPage()
    expect(await screen.findByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument()
  })
})
