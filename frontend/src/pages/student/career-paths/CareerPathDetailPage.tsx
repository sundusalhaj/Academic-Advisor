import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { CareerPathDetail, CareerPathSkill, CourseStatus } from '../../../api/types'
import { useAuth } from '../../../auth/auth-context'
import { CourseCode, CourseStatusBadge } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import { RelevanceBadge } from '../../../components/RelevanceBadge'
import { ResourceList } from '../../../components/ResourceList'
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Skeleton,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { indexByCourse } from '../../../lib/courses'
import { formatCount, formatCourseCount, formatSemester } from '../../../lib/format'
import { groupByRelevance } from '../../../lib/relevance'
import { useCareerPath } from '../../../queries/career-paths'
import { useStudentCourses, useUpdateProfile } from '../../../queries/student'

const formatStepCount = (count: number) =>
  formatCount(count, { one: 'خطوة واحدة', two: 'خطوتان', few: 'خطوات', many: 'خطوة', other: 'خطوة' })

const relevanceNotes: Record<number, string> = {
  3: 'لا غنى عنها للعمل في هذا المجال',
  2: 'تقوّي الجانب العملي في المسار',
  1: 'معارف مساندة',
}

const backLink = (
  <Link to="/career-paths" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
    <ArrowRight className="size-4" aria-hidden="true" />
    العودة إلى المسارات
  </Link>
)

export function CareerPathDetailPage() {
  const id = Number(useParams().pathId)
  const validId = Number.isInteger(id) && id > 0
  const path = useCareerPath(id)

  if (!validId || (path.isError && parseApiError(path.error).status === 404)) {
    return (
      <Card>
        <EmptyState
          title="المسار المهني غير موجود"
          description="ربما حُذف هذا المسار أو أن الرابط غير صحيح."
          action={backLink}
        />
      </Card>
    )
  }

  if (path.isError) {
    return (
      <Card>
        <QueryError
          error={path.error}
          onRetry={() => void path.refetch()}
          retrying={path.isFetching}
          title="تعذّر تحميل المسار المهني"
        />
      </Card>
    )
  }

  if (!path.data) return <DetailSkeleton />
  return <PathDetails path={path.data} />
}

function PathDetails({ path }: { path: CareerPathDetail }) {
  const { user } = useAuth()
  const studentCourses = useStudentCourses()
  const update = useUpdateProfile()
  const current = user?.profile?.career_path ?? null
  const isCurrent = current?.id === path.id

  const records = indexByCourse(studentCourses.data ?? [])
  const statusOf = (courseId: number) => records.get(courseId)?.status
  const passed = path.courses.filter(({ course }) => statusOf(course.id) === 'passed').length

  return (
    <>
      <PageHeader
        title={path.name}
        description={path.description}
        actions={
          <>
            {backLink}
            {isCurrent ? (
              <Button
                variant="secondary"
                size="sm"
                loading={update.isPending}
                onClick={() => update.mutate({ career_path_id: null })}
              >
                إلغاء اختيار المسار
              </Button>
            ) : (
              <Button size="sm" loading={update.isPending} onClick={() => update.mutate({ career_path_id: path.id })}>
                اختيار هذا المسار
              </Button>
            )}
          </>
        }
      />

      {update.isError && (
        <Alert variant="error" title="تعذّر حفظ اختيارك" className="mb-4">
          {parseApiError(update.error).message}
        </Alert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Roadmap skills={path.skills} />
          <RelatedCourses courses={path.courses} statusOf={statusOf} />
        </div>

        <Card>
          <CardHeader title="بيانات المسار" />
          <dl className="divide-y divide-gray-100 text-[13px]" aria-live="polite">
            <InfoRow label="اختياري">
              {isCurrent ? <Badge variant="accent">مساري الحالي</Badge> : <Badge>غير مختار</Badge>}
            </InfoRow>
            <InfoRow label="خارطة التعلّم">{formatStepCount(path.skills.length)}</InfoRow>
            <InfoRow label="المقررات المرتبطة">{formatCourseCount(path.courses.length)}</InfoRow>
            {path.courses.length > 0 && studentCourses.data && (
              <InfoRow label="نجحت فيها">
                {passed} من {path.courses.length}
              </InfoRow>
            )}
          </dl>
          <p className="border-t border-gray-100 px-5 py-2.5 text-xs leading-relaxed text-gray-500">
            {isCurrent ? (
              <>
                تتقدم المقررات الأكثر ارتباطاً بهذا المسار ضمن فصلها في{' '}
                <Link to="/recommendations" className="font-medium text-primary-700 hover:underline">
                  المقررات التالية
                </Link>
                .
              </>
            ) : current ? (
              `مسارك الحالي «${current.name}»، وسيحل هذا المسار محله إن اخترته.`
            ) : (
              'لم تختر مساراً مهنياً بعد. يمكنك تغيير اختيارك أو إلغاؤه في أي وقت.'
            )}
          </p>
        </Card>
      </div>
    </>
  )
}

function Roadmap({ skills }: { skills: CareerPathSkill[] }) {
  return (
    <Card>
      <CardHeader title="خارطة التعلّم" description="المهارات بالترتيب المقترح لتعلّمها، مع مصادر كل مهارة." />
      {skills.length === 0 ? (
        <PanelEmpty>لم تُضف خطوات إلى خارطة هذا المسار بعد.</PanelEmpty>
      ) : (
        <ol className="divide-y divide-gray-200" aria-label="خطوات خارطة التعلّم">
          {skills.map((skill, index) => (
            <li key={skill.id} className="flex gap-3.5 px-5 py-4">
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded border border-primary-200 bg-primary-50 text-xs font-semibold text-primary-800 tabular-nums"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm leading-6 font-semibold text-gray-900">{skill.name}</h3>
                {skill.description && (
                  <p className="mt-0.5 text-[13px] leading-relaxed text-gray-600">{skill.description}</p>
                )}
                {skill.resources.length > 0 ? (
                  <ResourceList
                    resources={skill.resources}
                    itemClassName="py-2 last:pb-0"
                    className="mt-2 border-t border-gray-100"
                  />
                ) : (
                  <p className="mt-2 text-xs text-gray-500">لا توجد مصادر لهذه المهارة بعد.</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function RelatedCourses({
  courses,
  statusOf,
}: {
  courses: CareerPathDetail['courses']
  statusOf: (courseId: number) => CourseStatus | undefined
}) {
  return (
    <Card>
      <CardHeader title="المقررات المرتبطة بالمسار" description="مرتبة بحسب أهميتها للمسار، مع حالتك في كل مقرر." />
      {courses.length === 0 ? (
        <PanelEmpty>لم تُربط مقررات بهذا المسار بعد.</PanelEmpty>
      ) : (
        <Table className="min-w-[560px]" aria-label="المقررات المرتبطة بالمسار">
          <thead>
            <tr>
              <Th className="w-28">الرمز</Th>
              <Th>اسم المقرر</Th>
              <Th className="w-32">الفصل في الخطة</Th>
              <Th numeric className="w-20">
                الساعات
              </Th>
              <Th numeric className="w-24">
                حالتي
              </Th>
            </tr>
          </thead>
          {groupByRelevance(courses).map(({ level, items }) => (
            <tbody key={level}>
              <tr className="bg-gray-50/70">
                <th
                  scope="colgroup"
                  colSpan={5}
                  className="border-b border-gray-200 px-4 py-2 text-start text-xs font-normal text-gray-600"
                >
                  <RelevanceBadge level={level} />
                  {relevanceNotes[level] && <span className="ms-2">{relevanceNotes[level]}</span>}
                </th>
              </tr>
              {items.map(({ course }) => (
                <tr key={course.id} className="transition-colors hover:bg-gray-50">
                  <Td>
                    <CourseCode code={course.code} />
                  </Td>
                  <Td>
                    <Link
                      to={`/courses/${course.id}`}
                      className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
                    >
                      {course.name}
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap">{formatSemester(course.semester_number)}</Td>
                  <Td numeric>{course.credit_hours}</Td>
                  <Td numeric>
                    <CourseStatusBadge status={statusOf(course.id)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          ))}
        </Table>
      )}
    </Card>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900 tabular-nums">{children}</dd>
    </div>
  )
}

function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-6 text-center text-[13px] text-gray-500">{children}</p>
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ تحميل المسار المهني">
      <div className="mb-5 border-b border-gray-200 pb-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="mt-3 h-3 w-96 max-w-full" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="space-y-3 p-5 lg:col-span-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
        </Card>
      </div>
    </div>
  )
}
