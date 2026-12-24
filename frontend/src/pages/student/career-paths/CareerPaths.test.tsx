import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCareerPath, getCareerPaths } from '../../../api/career-paths'
import { getStudentCourses, updateProfile } from '../../../api/student'
import type { CareerPathDetail, User } from '../../../api/types'
import { queryKeys } from '../../../queries/keys'
import { httpError } from '../../../test/axios'
import { makeCourse, makeUser, renderRoutes } from '../../../test/render'
import { CareerPathDetailPage } from './CareerPathDetailPage'
import { CareerPathsPage } from './CareerPathsPage'

vi.mock('../../../api/career-paths')
vi.mock('../../../api/student')

const backend: CareerPathDetail = {
  id: 4,
  name: 'مطوّر تطبيقات خلفية',
  description: 'يبني الخدمات وواجهات البرمجة.',
  skills: [
    {
      id: 20,
      name: 'أساسيات SQL',
      description: 'الاستعلام عن البيانات.',
      step_order: 1,
      resources: [
        { id: 1, title: 'SQL Tutorial', resource_type: 'documentation', url: 'https://example.com/sql', description: null },
      ],
    },
    { id: 11, name: 'تصميم REST', description: '', step_order: 2, resources: [] },
  ],
  courses: [
    { course: makeCourse(8, 7, 3, 'أمن المعلومات'), relevance_level: 1 },
    { course: makeCourse(5, 6, 3, 'قواعد معطيات 1'), relevance_level: 3 },
  ],
}

const renderAt = (path: string, user?: User) =>
  renderRoutes(
    [
      { path: '/career-paths', element: <CareerPathsPage /> },
      { path: '/career-paths/:pathId', element: <CareerPathDetailPage /> },
    ],
    { path, user },
  )

const chosen = makeUser({ career_path: { id: 4, name: backend.name } })

beforeEach(() => {
  vi.mocked(getCareerPaths).mockReset().mockResolvedValue([backend, { id: 5, name: 'محلل بيانات', description: 'وصف' }])
  vi.mocked(getCareerPath).mockReset().mockResolvedValue(backend)
  vi.mocked(getStudentCourses)
    .mockReset()
    .mockResolvedValue([{ course: makeCourse(5, 6, 3), status: 'passed', grade: null, updated_at: '' }])
  vi.mocked(updateProfile).mockReset().mockResolvedValue(chosen)
})

describe('CareerPathsPage', () => {
  it('lists the paths and marks the chosen one', async () => {
    renderAt('/career-paths', chosen)
    const link = await screen.findByRole('link', { name: backend.name })
    expect(link).toHaveAttribute('href', '/career-paths/4')
    expect(link.closest('tr')).toHaveTextContent('مساري الحالي')
    expect(screen.getAllByText('مساري الحالي')).toHaveLength(1)
  })
})

describe('CareerPathDetailPage', () => {
  it('shows the roadmap in order with resources that open in a new tab', async () => {
    renderAt('/career-paths/4')

    const steps = within(await screen.findByRole('list', { name: 'خطوات خارطة التعلّم' })).getAllByRole('heading')
    expect(steps.map((step) => step.textContent)).toEqual(['أساسيات SQL', 'تصميم REST'])
    const link = screen.getByRole('link', { name: /SQL Tutorial/ })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    expect(screen.getByText('توثيق رسمي')).toBeInTheDocument()
  })

  it('groups the courses by relevance with my status', async () => {
    renderAt('/career-paths/4')

    const table = await screen.findByRole('table', { name: 'المقررات المرتبطة بالمسار' })
    await within(table).findByText('ناجح')
    const rows = within(table).getAllByRole('row').slice(1).map((row) => row.textContent)
    expect(rows[0]).toContain('أساسي')
    expect(rows[1]).toMatch(/قواعد معطيات 1.*ناجح/)
    expect(rows[2]).toContain('مفيد')
    expect(rows[3]).toContain('أمن المعلومات')
    expect(screen.getByText('1 من 2')).toBeInTheDocument()
  })

  it('sets the path on the profile and refreshes the recommendations', async () => {
    const { user, client } = renderAt('/career-paths/4')
    client.setQueryData(queryKeys.student.recommendations.term('regular'), { max_credit_hours: 18, courses: [] })

    await user.click(await screen.findByRole('button', { name: 'اختيار هذا المسار' }))

    expect(updateProfile).toHaveBeenCalledExactlyOnceWith({ career_path_id: 4 })
    await waitFor(() =>
      expect(client.getQueryState(queryKeys.student.recommendations.term('regular'))?.isInvalidated).toBe(true),
    )
    expect(client.getQueryData(queryKeys.student.profile())).toEqual(chosen)
  })

  it('clears the path when it is the current one', async () => {
    const { user } = renderAt('/career-paths/4', chosen)
    await user.click(await screen.findByRole('button', { name: 'إلغاء اختيار المسار' }))
    expect(updateProfile).toHaveBeenCalledExactlyOnceWith({ career_path_id: null })
  })

  it('shows the server message when saving fails', async () => {
    vi.mocked(updateProfile).mockRejectedValue(httpError(500, { message: 'تعذّر الحفظ في الخادم.' }))
    const { user } = renderAt('/career-paths/4')
    await user.click(await screen.findByRole('button', { name: 'اختيار هذا المسار' }))
    expect(await screen.findByText('تعذّر الحفظ في الخادم.')).toBeInTheDocument()
  })

  it('reports a path that does not exist', async () => {
    vi.mocked(getCareerPath).mockRejectedValue(httpError(404, {}))
    renderAt('/career-paths/99')
    expect(await screen.findByText('المسار المهني غير موجود')).toBeInTheDocument()
  })
})
