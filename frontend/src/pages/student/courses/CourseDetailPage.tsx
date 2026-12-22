import { ArrowRight, ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { Course, CourseDetail, CourseStatus, Difficulty, EvaluationStats, LearningResource } from '../../../api/types'
import { CourseCode, CourseStatusBadge } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import { Badge, buttonClasses, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../../../components/ui'
import { indexByCourse } from '../../../lib/courses'
import { formatCount, formatHourCount, formatPercent, formatSemester } from '../../../lib/format'
import { useCourse } from '../../../queries/catalog'
import { useStudentCourses } from '../../../queries/student'

const resourceTypeLabels: Record<string, string> = {
  video: 'فيديو',
  course: 'دورة تدريبية',
  article: 'مقال',
  book: 'كتاب',
  documentation: 'توثيق رسمي',
}

const difficultyLabels: Record<Difficulty, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' }
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

const evaluationForms = { one: 'تقييم واحد', two: 'تقييمين', few: 'تقييمات', many: 'تقييماً', other: 'تقييم' }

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
          <EvaluationsPanel stats={data.evaluation_stats} />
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
            <CardHeader title="المسارات المهنية المرتبطة" />
            {data.career_paths.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {data.career_paths.map((path) => (
                  <li key={path.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                    <span className="text-gray-800">{path.name}</span>
                    <span className="shrink-0 text-xs text-gray-500">
                      درجة الارتباط <span className="font-semibold text-gray-900 tabular-nums">{path.relevance_level}</span>
                    </span>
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
        <ul className="divide-y divide-gray-100">
          {resources.map((resource) => (
            <li key={resource.id} className="flex items-start gap-3 px-5 py-3 text-[13px]">
              <Badge className="mt-0.5 shrink-0">
                {resourceTypeLabels[resource.resource_type] ?? resource.resource_type}
              </Badge>
              <div className="min-w-0">
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline"
                >
                  <span dir="auto">{resource.title}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">(يفتح في نافذة جديدة)</span>
                </a>
                {resource.description && <p className="mt-0.5 text-gray-600">{resource.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <PanelEmpty>لا توجد مصادر تعلم مرتبطة بهذا المقرر بعد.</PanelEmpty>
      )}
    </Card>
  )
}

function EvaluationsPanel({ stats }: { stats: EvaluationStats }) {
  return (
    <Card>
      <CardHeader
        title="تقييمات الطلاب"
        description={stats.count > 0 ? `بناءً على ${formatCount(stats.count, evaluationForms)}.` : undefined}
      />
      {stats.count === 0 ? (
        <PanelEmpty>لا توجد تقييمات بعد.</PanelEmpty>
      ) : (
        <div className="grid gap-5 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div>
            <p className="mb-2 text-xs font-semibold text-gray-600">مستوى الصعوبة</p>
            <ul className="space-y-2">
              {DIFFICULTIES.map((level) => (
                <li key={level} className="grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-[13px]">
                  <span className="text-gray-700">{difficultyLabels[level]}</span>
                  <span className="relative h-2 overflow-hidden rounded-sm bg-gray-100" aria-hidden="true">
                    <span
                      className="absolute inset-y-0 start-0 bg-primary-600"
                      style={{ width: `${Math.min(100, Math.max(0, stats.difficulty[level]))}%` }}
                    />
                  </span>
                  <span className="text-end text-gray-900 tabular-nums">{formatPercent(stats.difficulty[level])}</span>
                </li>
              ))}
            </ul>
          </div>
          <dl className="space-y-3 border-gray-200 sm:border-s sm:ps-5">
            <div>
              <dt className="text-xs text-gray-500">نسبة من يوصون به</dt>
              <dd className="mt-0.5 text-xl font-semibold text-gray-900 tabular-nums">
                {stats.recommended_percentage !== null ? formatPercent(stats.recommended_percentage) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">عدد التقييمات</dt>
              <dd className="mt-0.5 text-xl font-semibold text-gray-900 tabular-nums">{stats.count}</dd>
            </div>
          </dl>
        </div>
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
