import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourseGraph, getCourses, getSpecializations } from '../../../api/catalog'
import { getStudentCourses } from '../../../api/student'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { CoursesPage } from './CoursesPage'

vi.mock('../../../api/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/catalog')>()),
  getSpecializations: vi.fn(),
  getCourses: vi.fn(),
  getCourseGraph: vi.fn(),
}))
vi.mock('../../../api/student', () => ({ getStudentCourses: vi.fn() }))

const courses = [
  makeCourse(1, 1, 3, 'رياضيات 1'),
  makeCourse(2, 1, 4, 'مدخل إلى البرمجة'),
  makeCourse(3, 2, 3, 'رياضيات 2'),
]

function renderPage(path = '/courses') {
  return renderRoutes(
    [
      { path: '/courses', element: <CoursesPage /> },
      { path: '/courses/:courseId', element: <p>صفحة المقرر</p> },
    ],
    { path },
  )
}

describe('CoursesPage', () => {
  beforeEach(() => {
    vi.mocked(getSpecializations).mockResolvedValue([
      { id: 1, name: 'هندسة البرمجيات', description: null },
      { id: 2, name: 'الذكاء الصنعي', description: null },
    ])
    vi.mocked(getCourses).mockReset().mockResolvedValue(courses)
    vi.mocked(getCourseGraph).mockResolvedValue({
      nodes: [],
      edges: [
        { source: 1, target: 3 },
        { source: 2, target: 3 },
      ],
    })
    vi.mocked(getStudentCourses).mockResolvedValue([
      { course: courses[0], status: 'passed', grade: 80, updated_at: '' },
      { course: courses[1], status: 'failed', grade: 30, updated_at: '' },
    ])
  })

  it('groups the courses by semester with the student status and prerequisite counts', async () => {
    renderPage()

    const table = await screen.findByRole('table', { name: 'مقررات اختصاص الذكاء الصنعي' })
    expect(getCourses).toHaveBeenCalledWith({ specialization_id: 2, semester: undefined, search: undefined })
    expect(screen.getByLabelText('الاختصاص')).toHaveValue('2')

    const [first, second] = within(table).getAllByRole('columnheader', { name: /الفصل/ })
    expect(first).toHaveTextContent('الفصل الأول')
    expect(first).toHaveTextContent('مقرران · 7 ساعات معتمدة')
    expect(second).toHaveTextContent('الفصل الثاني')

    const row = (name: string) => screen.getByRole('link', { name }).closest('tr')!
    expect(within(row('رياضيات 1')).getByText('ناجح')).toBeInTheDocument()
    expect(within(row('مدخل إلى البرمجة')).getByText('راسب')).toBeInTheDocument()
    await waitFor(() => expect(within(row('رياضيات 2')).getAllByRole('cell')[3]).toHaveTextContent('2'))
    expect(within(row('رياضيات 2')).getByText('لم يُدرس')).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'رياضيات 2' })).toHaveAttribute('href', '/courses/3')
    expect(screen.getByText(/عدد المقررات:/)).toHaveTextContent('عدد المقررات: 3')
  })

  it('applies the semester filter and the debounced search', async () => {
    const { user } = renderPage()
    await screen.findByRole('table')

    await user.selectOptions(screen.getByLabelText('الفصل'), '2')
    await waitFor(() =>
      expect(getCourses).toHaveBeenLastCalledWith({ specialization_id: 2, semester: 2, search: undefined }),
    )

    await user.type(screen.getByRole('searchbox', { name: 'البحث في المقررات' }), 'رياضيات')
    await waitFor(() =>
      expect(getCourses).toHaveBeenLastCalledWith({ specialization_id: 2, semester: 2, search: 'رياضيات' }),
    )
    expect(vi.mocked(getCourses).mock.calls.filter(([filters]) => filters?.search).length).toBe(1)
  })

  it('shows an empty state when nothing matches', async () => {
    vi.mocked(getCourses).mockResolvedValue([])
    renderPage('/courses?q=xyz')

    expect(await screen.findByText('لا توجد مقررات مطابقة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'مسح عوامل التصفية' })).toBeInTheDocument()
  })

  it('offers a retry when the courses fail to load', async () => {
    vi.mocked(getCourses).mockRejectedValueOnce(httpError(500, { message: 'خطأ في الخادم' }))
    const { user } = renderPage()

    expect(await screen.findByText('تعذّر تحميل المقررات')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })
})
