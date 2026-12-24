import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourse } from '../../../api/catalog'
import { deleteEvaluation, getCourseEvaluations, saveEvaluation } from '../../../api/evaluations'
import type { CourseDetail, Evaluation, EvaluationStats } from '../../../api/types'
import { httpError } from '../../../test/axios'
import { makeCourse, renderRoutes } from '../../../test/render'
import { CourseDetailPage } from './CourseDetailPage'

vi.mock('../../../api/catalog', () => ({ getCourse: vi.fn() }))
vi.mock('../../../api/evaluations')
vi.mock('../../../api/student', () => ({ getStudentCourses: vi.fn().mockResolvedValue([]) }))

const noStats: EvaluationStats = {
  count: 0,
  difficulty: { easy: 0, medium: 0, hard: 0 },
  recommended_percentage: null,
}

function evaluation(id: number, overrides: Partial<Evaluation> = {}): Evaluation {
  return {
    id,
    course_id: 3,
    difficulty: 'medium',
    recommended: true,
    experience: `تجربة ${id}`,
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
    is_mine: false,
    ...overrides,
  }
}

function detail(overrides: Partial<CourseDetail> = {}): CourseDetail {
  return {
    ...makeCourse(3, 2, 3, 'رياضيات 2'),
    prerequisites: [],
    dependents: [],
    specializations: [],
    resources: [],
    career_paths: [],
    evaluation_stats: noStats,
    my_status: 'passed',
    my_evaluation: null,
    can_evaluate: true,
    ...overrides,
  }
}

const renderPage = () =>
  renderRoutes([{ path: '/courses/:courseId', element: <CourseDetailPage /> }], { path: '/courses/3' })

beforeEach(() => {
  vi.mocked(getCourse).mockReset().mockResolvedValue(detail())
  vi.mocked(getCourseEvaluations).mockReset().mockResolvedValue({ stats: noStats, items: [] })
  vi.mocked(saveEvaluation).mockReset()
  vi.mocked(deleteEvaluation).mockReset().mockResolvedValue(undefined)
})

describe('written experiences', () => {
  it('lists only evaluations with text, marks mine and hides the rest behind a button', async () => {
    vi.mocked(getCourseEvaluations).mockResolvedValue({
      stats: { count: 8, difficulty: { easy: 0, medium: 100, hard: 0 }, recommended_percentage: 100 },
      items: [
        evaluation(1, { is_mine: true }),
        evaluation(2, { experience: null }),
        ...[3, 4, 5, 6, 7, 8].map((id) => evaluation(id)),
      ],
    })
    const { user } = renderPage()

    const list = await screen.findByRole('list', { name: 'تجارب الطلاب' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(5)
    expect(within(list).getByText('تجربة 1').closest('li')).toHaveTextContent('تقييمي')
    expect(within(list).getAllByText('تقييمي')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'عرض كل التجارب (7)' }))
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
  })
})

describe('my evaluation', () => {
  it('requires both choices before sending', async () => {
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'إرسال التقييم' }))

    const summary = screen.getByRole('alert')
    expect(within(summary).getByText('اختر مستوى صعوبة المقرر.')).toBeInTheDocument()
    expect(within(summary).getByText('حدّد إن كنت توصي بالمقرر.')).toBeInTheDocument()
    expect(saveEvaluation).not.toHaveBeenCalled()

    await user.click(within(summary).getByText('اختر مستوى صعوبة المقرر.'))
    expect(screen.getByRole('radio', { name: 'سهل' })).toHaveFocus()
  })

  it('sends the evaluation and then shows it', async () => {
    const saved = evaluation(9, { difficulty: 'hard', recommended: false, experience: 'واجبات كثيرة', is_mine: true })
    vi.mocked(getCourse).mockResolvedValueOnce(detail()).mockResolvedValue(detail({ my_evaluation: saved }))
    vi.mocked(saveEvaluation).mockResolvedValue(saved)
    const { user } = renderPage()

    await user.click(await screen.findByRole('radio', { name: 'صعب' }))
    await user.click(screen.getByRole('radio', { name: 'لا' }))
    await user.type(screen.getByLabelText(/تجربتك في المقرر/), 'واجبات كثيرة')
    await user.click(screen.getByRole('button', { name: 'إرسال التقييم' }))

    expect(saveEvaluation).toHaveBeenCalledExactlyOnceWith(3, {
      difficulty: 'hard',
      recommended: false,
      experience: 'واجبات كثيرة',
    })
    expect(await screen.findByRole('button', { name: 'تعديل التقييم' })).toBeInTheDocument()
    expect(getCourseEvaluations).toHaveBeenCalledTimes(2)
  })

  it('edits the saved evaluation', async () => {
    const mine = evaluation(9, { is_mine: true })
    vi.mocked(getCourse).mockResolvedValue(detail({ my_evaluation: mine }))
    vi.mocked(saveEvaluation).mockResolvedValue({ ...mine, difficulty: 'easy' })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'تعديل التقييم' }))
    expect(screen.getByRole('radio', { name: 'متوسط' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'سهل' }))
    await user.clear(screen.getByLabelText(/تجربتك في المقرر/))
    await user.click(screen.getByRole('button', { name: 'حفظ التعديل' }))

    expect(saveEvaluation).toHaveBeenCalledWith(3, { difficulty: 'easy', recommended: true, experience: null })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'حفظ التعديل' })).not.toBeInTheDocument())
  })

  it('deletes only after confirmation', async () => {
    vi.mocked(getCourse)
      .mockResolvedValueOnce(detail({ my_evaluation: evaluation(9, { is_mine: true }) }))
      .mockResolvedValue(detail())
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'حذف التقييم' }))
    expect(deleteEvaluation).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'حذف التقييم' }))

    expect(deleteEvaluation).toHaveBeenCalledExactlyOnceWith(3)
    expect(await screen.findByRole('button', { name: 'إرسال التقييم' })).toBeInTheDocument()
  })

  it('shows the reason when the server says the course is not passed', async () => {
    vi.mocked(getCourse)
      .mockResolvedValueOnce(detail())
      .mockResolvedValue(detail({ can_evaluate: false, my_status: 'failed' }))
    vi.mocked(saveEvaluation).mockRejectedValue(httpError(409, { message: 'لم تنجح.', code: 'course_not_passed' }))
    const { user } = renderPage()

    await user.click(await screen.findByRole('radio', { name: 'صعب' }))
    await user.click(screen.getByRole('radio', { name: 'نعم' }))
    await user.click(screen.getByRole('button', { name: 'إرسال التقييم' }))

    expect(await screen.findByText(/نتيجتك المسجلة فيه «راسب»/)).toBeInTheDocument()
  })

  it('says why the form is missing for a course that was not taken', async () => {
    vi.mocked(getCourse).mockResolvedValue(detail({ can_evaluate: false, my_status: null }))
    renderPage()

    expect(await screen.findByText(/غير مسجل ضمن مقرراتك المنجزة/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'تحديث المقررات المنجزة' })).toHaveAttribute('href', '/profile/courses')
    expect(screen.queryByRole('button', { name: 'إرسال التقييم' })).not.toBeInTheDocument()
  })

  it('keeps an old evaluation readable, without edit or delete, once the course is no longer passed', async () => {
    vi.mocked(getCourse).mockResolvedValue(
      detail({ can_evaluate: false, my_status: 'failed', my_evaluation: evaluation(9, { is_mine: true }) }),
    )
    renderPage()

    expect(await screen.findByText('تجربة 9')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تعديل التقييم' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'حذف التقييم' })).not.toBeInTheDocument()
  })
})
