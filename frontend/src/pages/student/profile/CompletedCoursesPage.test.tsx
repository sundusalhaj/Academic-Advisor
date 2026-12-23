import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCourses } from '../../../api/catalog'
import { getStudentCourses, replaceStudentCourses } from '../../../api/student'
import { httpError } from '../../../test/axios'
import { makeCourse, makeUser, renderRoutes } from '../../../test/render'
import { CompletedCoursesPage } from './CompletedCoursesPage'

vi.mock('../../../api/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/catalog')>()),
  getCourses: vi.fn(),
}))
vi.mock('../../../api/student', () => ({ getStudentCourses: vi.fn(), replaceStudentCourses: vi.fn() }))

const math1 = makeCourse(1, 1, 3, 'رياضيات 1')
const physics = makeCourse(2, 1, 3, 'فيزياء')
const math2 = makeCourse(3, 2, 4, 'رياضيات 2')

function renderPage(user = makeUser()) {
  return renderRoutes(
    [
      { path: '/profile/courses', element: <CompletedCoursesPage /> },
      { path: '/', element: <p>الصفحة الرئيسية</p> },
    ],
    { path: '/profile/courses', user },
  )
}

const statusGroup = (name: string) => screen.getByRole('group', { name: `حالة مقرر ${name}` })

describe('CompletedCoursesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCourses).mockResolvedValue([math1, physics, math2])
    vi.mocked(getStudentCourses).mockResolvedValue([{ course: math1, status: 'passed', grade: 70, updated_at: '' }])
    vi.mocked(replaceStudentCourses).mockReset()
  })

  it('derives the status from the grade and blocks a contradicting status', async () => {
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('علامة مقرر فيزياء'), '45')

    const physicsStatus = statusGroup('فيزياء')
    expect(within(physicsStatus).getByRole('radio', { name: 'راسب' })).toBeChecked()
    expect(within(physicsStatus).getByRole('radio', { name: 'ناجح' })).toBeDisabled()
    expect(screen.getByText('لديك تغيير واحد غير محفوظ.')).toBeInTheDocument()
    expect(screen.getByText('المقررات الراسبة').nextElementSibling).toHaveTextContent('1')
  })

  it('saves only the studied courses in one request', async () => {
    vi.mocked(replaceStudentCourses).mockResolvedValue([
      { course: math1, status: 'passed', grade: 70, updated_at: '' },
      { course: math2, status: 'passed', grade: null, updated_at: '' },
    ])
    const { user } = renderPage()

    await user.click(within(await screen.findByRole('group', { name: 'حالة مقرر رياضيات 2' })).getByRole('radio', { name: 'ناجح' }))
    await user.click(screen.getByRole('button', { name: 'حفظ التغييرات' }))

    expect(replaceStudentCourses).toHaveBeenCalledWith({
      courses: [
        { course_id: 1, status: 'passed', grade: 70 },
        { course_id: 3, status: 'passed' },
      ],
    })
    expect(await screen.findByText('تم حفظ المقررات المنجزة')).toBeInTheDocument()
    expect(screen.getByText('لا توجد تغييرات غير محفوظة.')).toBeInTheDocument()
  })

  it('shows server errors on the row they belong to', async () => {
    vi.mocked(replaceStudentCourses).mockRejectedValue(
      httpError(422, { message: 'البيانات غير صالحة', errors: { 'courses.1.grade': ['العلامة غير مقبولة.'] } }),
    )
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('علامة مقرر فيزياء'), '60')
    await user.click(screen.getByRole('button', { name: 'حفظ التغييرات' }))

    const grade = screen.getByLabelText('علامة مقرر فيزياء')
    expect(await screen.findByText('العلامة غير مقبولة.')).toBeInTheDocument()
    expect(grade).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('تعذّر حفظ بعض المقررات. راجع الملاحظات الظاهرة بجانبها.')).toBeInTheDocument()
  })

  it('asks before leaving with unsaved changes and can undo them', async () => {
    const { user, router } = renderPage()

    await user.click(within(await screen.findByRole('group', { name: 'حالة مقرر فيزياء' })).getByRole('radio', { name: 'ناجح' }))
    await router.navigate('/')

    const dialog = await screen.findByRole('alertdialog', { name: 'مغادرة الصفحة دون حفظ؟' })
    await user.click(within(dialog).getByRole('button', { name: 'البقاء في الصفحة' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'تراجع' }))
    expect(within(statusGroup('فيزياء')).getByRole('radio', { name: 'لم يُدرس' })).toBeChecked()
    await router.navigate('/')
    expect(await screen.findByText('الصفحة الرئيسية')).toBeInTheDocument()
  })

  it('asks for the specialization first', () => {
    renderPage(makeUser({ specialization: null }))
    expect(screen.getByText('حدّد اختصاصك أولاً')).toBeInTheDocument()
    expect(getCourses).not.toHaveBeenCalled()
  })
})
