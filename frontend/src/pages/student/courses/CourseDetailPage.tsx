import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { Course, CourseDetail, CourseStatus, LearningResource } from '../../../api/types'
import { CourseCode, CourseStatusBadge } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import { RelevanceBadge } from '../../../components/RelevanceBadge'
import { ResourceList } from '../../../components/ResourceList'
import { Badge, buttonClasses, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../../../components/ui'
import { indexByCourse } from '../../../lib/courses'
import { formatHourCount, formatSemester } from '../../../lib/format'
import { useCourse } from '../../../queries/catalog'
import { useStudentCourses } from '../../../queries/student'
import { EvaluationsPanel } from './EvaluationsPanel'
import { MyEvaluationPanel } from './MyEvaluationPanel'

const backLink = (
  <Link to="/courses" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
    <ArrowRight className="size-4" aria-hidden="true" />
    العودة إلى المقررات
  </Link>
)

export function CourseDetailPage() {
  const { courseId } = useParams()
  const id = Number(courseId)
  const validId = Number.isInteger(id) && id > 0
  const course = useCourse(id)
  const studentCourses = useStudentCourses()

  if (!validId || (course.isError && parseApiError(course.error).status === 404)) {
    return (
      <Card>
        <EmptyState
          title="المقرر غير موجود"
          description="ربما حُذف هذا المقرر أو أن الرابط غير صحيح."
          action={backLink}
        />
      </Card>
    )
  }

  if (course.isError) {
    return (
      <Card>
        <QueryError
          error={course.error}
          onRetry={() => void course.refetch()}
          retrying={course.isFetching}
          title="تعذّر تحميل بيانات المقرر"
        />
      </Card>
    )
  }

  if (!course.data) return <DetailSkeleton />

  const data = course.data
  const statuses = new Map(
    [...indexByCourse(studentCourses.data ?? []).entries()].map(([key, record]) => [key, record.status]),
  )

  return (
    <>
      <PageHeader
        title={data.name}
        description={<HeaderMeta course={data} />}
        actions={backLink}
      />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {data.description && (
            <Card>
              <CardHeader title="وصف المقرر" />
              <p className="px-5 py-4 text-[13px] leading-relaxed text-gray-700">{data.description}</p>
            </Card>
          )}

          <PrerequisitesPanel prerequisites={data.prerequisites} statuses={statuses} />

          <Card>
            <CardHeader
              title="المقررات التي تعتمد عليه"
              description="مقررات يُشترط النجاح في هذا المقرر قبل التسجيل فيها."
            />
            <CourseList
              courses={data.dependents}
              statuses={statuses}
              empty="لا توجد مقررات تعتمد على هذا المقرر."
            />
          </Card>

          <ResourcesPanel resources={data.resources} />
          <EvaluationsPanel course={data} />
          <MyEvaluationPanel key={data.id} course={data} />
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="بيانات المقرر" />
            <dl className="divide-y divide-gray-100 text-[13px]">
              <InfoRow label="رمز المقرر">
                <CourseCode code={data.code} />
              </InfoRow>
              <InfoRow label="الساعات المعتمدة">
                <span className="tabular-nums">{data.credit_hours}</span>
              </InfoRow>
              <InfoRow label="الفصل في الخطة">{formatSemester(data.semester_number)}</InfoRow>
              <InfoRow label="حالتي">
                <MyStatus status={data.my_status} />
              </InfoRow>
            </dl>
          </Card>

          <Card>
            <CardHeader title="الاختصاصات" description="الاختصاصات التي يدخل المقرر في خطتها الدراسية." />
            {data.specializations.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {data.specializations.map((item) => (
                  <li key={item.id} className="px-5 py-2.5 text-[13px] text-gray-800">
                    {item.name}
                  </li>
                ))}
              </ul>
            ) : (
              <PanelEmpty>لم يُربط المقرر بأي اختصاص بعد.</PanelEmpty>
            )}
          </Card>

          <Card>
            <CardHeader title="المسارات المهنية المرتبطة" description="مدى أهمية المقرر لكل مسار." />
            {data.career_paths.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {data.career_paths.map((path) => (
                  <li key={path.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                    <Link
                      to={`/career-paths/${path.id}`}
                      className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
                    >
                      {path.name}
                    </Link>
                    <RelevanceBadge level={path.relevance_level} />
                  </li>
                ))}
              </ul>
            ) : (
              <PanelEmpty>لا توجد مسارات مهنية مرتبطة بهذا المقرر بعد.</PanelEmpty>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}

function HeaderMeta({ course }: { course: CourseDetail }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
      <CourseCode code={course.code} />
      <span className="text-gray-300" aria-hidden="true">|</span>
      <span className="tabular-nums">{formatHourCount(course.credit_hours)} معتمدة</span>
      <span className="text-gray-300" aria-hidden="true">|</span>
      <span>{formatSemester(course.semester_number)}</span>
      <span className="text-gray-300" aria-hidden="true">|</span>
      <MyStatus status={course.my_status} />
    </span>
  )
}

function MyStatus({ status }: { status: CourseStatus | null }) {
  return status ? <CourseStatusBadge status={status} /> : <Badge>لم يُدرس</Badge>
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900">{children}</dd>
    </div>
  )
}

function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-6 text-center text-[13px] text-gray-500">{children}</p>
}

function PrerequisitesPanel({
  prerequisites,
  statuses,
}: {
  prerequisites: Course[]
  statuses: Map<number, CourseStatus>
}) {
  const passed = prerequisites.filter((item) => statuses.get(item.id) === 'passed').length
  const complete = passed === prerequisites.length

  return (
    <Card>
      <CardHeader
        title="المتطلبات السابقة"
        description="يجب النجاح في هذه المقررات قبل التسجيل في المقرر."
        actions={
          prerequisites.length > 0 && (
            <Badge variant={complete ? 'success' : 'warning'}>
              {complete ? 'المتطلبات مستوفاة' : `مستوفى ${passed} من ${prerequisites.length}`}
            </Badge>
          )
        }
      />
      <CourseList courses={prerequisites} statuses={statuses} empty="لا توجد متطلبات سابقة لهذا المقرر." />
    </Card>
  )
}

function CourseList({
  courses,
  statuses,
  empty,
}: {
  courses: Course[]
  statuses: Map<number, CourseStatus>
  empty: string
}) {
  if (courses.length === 0) return <PanelEmpty>{empty}</PanelEmpty>

  return (
    <ul className="divide-y divide-gray-100">
      {courses.map((item) => (
        <li key={item.id}>
          <Link
            to={`/courses/${item.id}`}
            className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto_4rem] items-center gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-gray-50"
          >
            <CourseCode code={item.code} />
            <span className="truncate font-medium text-gray-900">{item.name}</span>
            <span className="text-xs text-gray-500 tabular-nums">{formatHourCount(item.credit_hours)}</span>
            <span className="text-center">
              <CourseStatusBadge status={statuses.get(item.id)} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ResourcesPanel({ resources }: { resources: LearningResource[] }) {
  return (
    <Card>
      <CardHeader title="مصادر التعلم" />
      {resources.length > 0 ? (
        <ResourceList resources={resources} />
      ) : (
        <PanelEmpty>لا توجد مصادر تعلم مرتبطة بهذا المقرر بعد.</PanelEmpty>
      )}
    </Card>
  )
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ تحميل بيانات المقرر">
      <div className="mb-5 border-b border-gray-200 pb-4">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="mt-3 h-3 w-80" />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {[0, 1].map((key) => (
            <Card key={key} className="space-y-3 p-5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </Card>
          ))}
        </div>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
        </Card>
      </div>
    </div>
  )
}
