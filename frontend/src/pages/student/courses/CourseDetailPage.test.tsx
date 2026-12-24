import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourse } from '../../../api/catalog'
import { getCourseEvaluations } from '../../../api/evaluations'
import { getStudentCourses } from '../../../api/student'
import type { CourseDetail } from '../../../api/types'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { CourseDetailPage } from './CourseDetailPage'

vi.mock('../../../api/catalog', () => ({ getCourse: vi.fn() }))
vi.mock('../../../api/evaluations')
vi.mock('../../../api/student', () => ({ getStudentCourses: vi.fn() }))

const math1 = makeCourse(1, 1, 3, 'رياضيات 1')
const programming = makeCourse(2, 1, 4, 'مدخل إلى البرمجة')

function detail(overrides: Partial<CourseDetail> = {}): CourseDetail {
  return {
    ...makeCourse(3, 2, 3, 'رياضيات 2'),
    prerequisites: [math1, programming],
    dependents: [],
    specializations: [{ id: 2, name: 'الذكاء الصنعي', description: null }],
    resources: [],
    career_paths: [],
    evaluation_stats: { count: 0, difficulty: { easy: 0, medium: 0, hard: 0 }, recommended_percentage: null },
    my_status: null,
    my_evaluation: null,
    can_evaluate: false,
    ...overrides,
  }
}

function renderPage(path = '/courses/3') {
  return renderRoutes([{ path: '/courses/:courseId', element: <CourseDetailPage /> }], { path })
}

describe('CourseDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCourseEvaluations).mockResolvedValue({
      stats: { count: 0, difficulty: { easy: 0, medium: 0, hard: 0 }, recommended_percentage: null },
      items: [],
    })
    vi.mocked(getStudentCourses).mockResolvedValue([
      { course: math1, status: 'passed', grade: 75, updated_at: '' },
    ])
  })

  it('shows the course, its prerequisites with my status and precise empty states', async () => {
    vi.mocked(getCourse).mockResolvedValue(detail())
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'رياضيات 2' })).toBeInTheDocument()
    expect(getCourse).toHaveBeenCalledWith(3)

    const prerequisites = screen.getByRole('heading', { name: 'المتطلبات السابقة' }).closest('.rounded-lg')!
    expect(await within(prerequisites as HTMLElement).findByText('مستوفى 1 من 2')).toBeInTheDocument()
    const math = within(prerequisites as HTMLElement).getByRole('link', { name: /رياضيات 1/ })
    expect(math).toHaveAttribute('href', '/courses/1')
    expect(within(math).getByText('ناجح')).toBeInTheDocument()

    expect(screen.getByText('لا توجد مقررات تعتمد على هذا المقرر.')).toBeInTheDocument()
    expect(screen.getByText('لا توجد مصادر تعلم مرتبطة بهذا المقرر بعد.')).toBeInTheDocument()
    expect(screen.getByText('لا توجد مسارات مهنية مرتبطة بهذا المقرر بعد.')).toBeInTheDocument()
    expect(screen.getByText('لا توجد تقييمات بعد.')).toBeInTheDocument()
    expect(screen.getByText('الذكاء الصنعي')).toBeInTheDocument()
  })

  it('renders resources, career paths and evaluation stats when present', async () => {
    vi.mocked(getCourseEvaluations).mockResolvedValue({
      stats: { count: 14, difficulty: { easy: 21.4, medium: 57.1, hard: 21.5 }, recommended_percentage: 85.7 },
      items: [],
    })
    vi.mocked(getCourse).mockResolvedValue(
      detail({
        my_status: 'passed',
        resources: [
          { id: 1, title: 'Head First Java', resource_type: 'book', url: 'https://example.com/java', description: null },
        ],
        career_paths: [{ id: 4, name: 'مطوّر تطبيقات خلفية', relevance_level: 3 }],
        evaluation_stats: { count: 14, difficulty: { easy: 21.4, medium: 57.1, hard: 21.5 }, recommended_percentage: 85.7 },
      }),
    )
    renderPage()

    const link = await screen.findByRole('link', { name: /Head First Java/ })
    expect(link).toHaveAttribute('href', 'https://example.com/java')
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.getByText('كتاب')).toBeInTheDocument()
    expect(screen.getByText('مطوّر تطبيقات خلفية').closest('li')).toHaveTextContent('أساسي')
    expect(screen.getByText('بناءً على 14 تقييماً.')).toBeInTheDocument()
    expect(screen.getByText('57.1%')).toBeInTheDocument()
    expect(screen.getByText('85.7%')).toBeInTheDocument()
    expect(screen.getAllByText('ناجح').length).toBeGreaterThan(0)
  })

  it('says when the course does not exist', async () => {
    vi.mocked(getCourse).mockRejectedValue(httpError(404, { message: 'غير موجود' }))
    renderPage('/courses/999')

    expect(await screen.findByText('المقرر غير موجود')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'العودة إلى المقررات' })).toHaveAttribute('href', '/courses')
  })

  it('rejects an id that is not a number without calling the API', () => {
    renderPage('/courses/abc')
    expect(screen.getByText('المقرر غير موجود')).toBeInTheDocument()
    expect(getCourse).not.toHaveBeenCalledWith(Number.NaN)
  })
})
