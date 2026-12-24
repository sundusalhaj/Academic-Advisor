import { Link, useNavigate } from 'react-router'
import type { Recommendations } from '../../../api/types'
import { useAuth } from '../../../auth/auth-context'
import { CourseCode } from '../../../components/CourseStatusBadge'
import { RelevanceBadge } from '../../../components/RelevanceBadge'
import { buttonClasses, Card, CardHeader, PageHeader, SegmentedControl, Table, Td, Th } from '../../../components/ui'
import { sumCreditHours } from '../../../lib/courses'
import { formatHourCount, formatSemester } from '../../../lib/format'
import { termOptions } from '../../../lib/terms'
import { useTermParam } from '../../../lib/use-term-param'
import { useRecommendations } from '../../../queries/plans'
import {
  NoEligibleCourses,
  RecommendationsError,
  RecommendationsSkeleton,
  RecommendedPercentage,
} from './RecommendationsState'

export function RecommendationsPage() {
  const [term, setTerm] = useTermParam()
  const recommendations = useRecommendations(term)
  const { data } = recommendations
  const hasCourses = !recommendations.isError && data !== undefined && data.courses.length > 0

  function renderBody() {
    if (recommendations.isError) {
      return (
        <RecommendationsError
          error={recommendations.error}
          onRetry={() => void recommendations.refetch()}
          retrying={recommendations.isFetching}
        />
      )
    }
    if (!data) return <RecommendationsSkeleton />
    if (data.courses.length === 0) return <NoEligibleCourses />
    return <RecommendationsTable courses={data.courses} />
  }

  return (
    <>
      <PageHeader
        title="المقررات التالية"
        description="المقررات التي استوفيت متطلباتها السابقة ولم تنجح فيها بعد، من خطة اختصاصك."
        actions={
          hasCourses && (
            <Link
              to={term === 'summer' ? '/plans/new?term=summer' : '/plans/new'}
              className={buttonClasses({ size: 'sm' })}
            >
              إنشاء خطة من هذه المقررات
            </Link>
          )
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <SegmentedControl name="term" legend="نوع الفصل" value={term} options={termOptions} onChange={setTerm} />
          {data && !recommendations.isError && (
            <p className="text-[13px] text-gray-600">
              الحد الأعلى للتسجيل:{' '}
              <span className="font-semibold text-gray-900 tabular-nums">{formatHourCount(data.max_credit_hours)}</span>
            </p>
          )}
        </div>
        {renderBody()}
      </Card>

      {hasCourses && <OrderExplanation />}
    </>
  )
}

function RecommendationsTable({ courses }: { courses: Recommendations['courses'] }) {
  const navigate = useNavigate()
  return (
    <Table className="min-w-[860px]" aria-label="المقررات التالية">
      <thead>
        <tr>
          <Th numeric className="w-16">
            الترتيب
          </Th>
          <Th className="w-28">الرمز</Th>
          <Th>اسم المقرر</Th>
          <Th className="w-32">الفصل في الخطة</Th>
          <Th numeric className="w-20">
            الساعات
          </Th>
          <Th numeric className="w-36">
            الارتباط بالمسار
          </Th>
          <Th numeric className="w-32">
            يوصي به الطلاب
          </Th>
        </tr>
      </thead>
      <tbody>
        {courses.map(({ course, relevance_level, recommended_percentage }, index) => (
          <tr
            key={course.id}
            onClick={() => navigate(`/courses/${course.id}`)}
            className="cursor-pointer transition-colors hover:bg-gray-50"
          >
            <Td numeric className="text-gray-500">
              {index + 1}
            </Td>
            <Td>
              <CourseCode code={course.code} />
            </Td>
            <Td>
              <Link
                to={`/courses/${course.id}`}
                onClick={(event) => event.stopPropagation()}
                className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
              >
                {course.name}
              </Link>
            </Td>
            <Td className="whitespace-nowrap">{formatSemester(course.semester_number)}</Td>
            <Td numeric>{course.credit_hours}</Td>
            <Td numeric>
              <RelevanceBadge level={relevance_level} />
            </Td>
            <Td numeric>
              <RecommendedPercentage value={recommended_percentage} />
            </Td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-gray-50 text-xs text-gray-600">
          <td colSpan={7} className="px-4 py-2.5 tabular-nums">
            عدد المقررات: <span className="font-semibold text-gray-900">{courses.length}</span>
            <span className="mx-2 text-gray-300">|</span>
            مجموع الساعات المعتمدة:{' '}
            <span className="font-semibold text-gray-900">{sumCreditHours(courses.map((item) => item.course))}</span>
          </td>
        </tr>
      </tfoot>
    </Table>
  )
}

function OrderExplanation() {
  const { user } = useAuth()
  const careerPath = user?.profile?.career_path

  return (
    <Card className="mt-5">
      <CardHeader title="كيف يُحدَّد الترتيب؟" />
      <ol className="list-decimal space-y-1 py-4 ps-10 pe-5 text-[13px] leading-relaxed text-gray-700">
        <li>مقررات الفصول الأدنى في الخطة الدراسية أولاً.</li>
        <li>
          عند التساوي، الأكثر ارتباطاً بمسارك المهني{careerPath ? ` «${careerPath.name}»` : ''}: الأساسي، ثم المهم، ثم
          المفيد.
        </li>
        <li>ثم الأعلى في نسبة الطلاب الذين يوصون به ممن قيّموه، ثم حسب رمز المقرر.</li>
      </ol>
      <p className="border-t border-gray-100 px-5 py-2.5 text-xs text-gray-500">
        تعني العلامة «—» أن المقرر غير مرتبط بمسارك المهني أو أنه لم يُقيَّم بعد.
        {!careerPath && (
          <>
            {' '}
            لم تختر مساراً مهنياً بعد:{' '}
            <Link to="/career-paths" className="font-medium text-primary-700 hover:underline">
              تصفّح المسارات المهنية
            </Link>
            .
          </>
        )}
      </p>
    </Card>
  )
}
