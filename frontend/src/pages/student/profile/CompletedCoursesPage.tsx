import { useEffect, useMemo, useState } from 'react'
import { Link, useBlocker } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { Course, StudentCourse } from '../../../api/types'
import { useAuth } from '../../../auth/auth-context'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { CourseCode } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import {
  Alert,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  Input,
  SegmentedControl,
  Skeleton,
  Table,
  Td,
  Th,
  type SegmentOption,
} from '../../../components/ui'
import { cn } from '../../../lib/cn'
import { groupBySemester, sumCreditHours } from '../../../lib/courses'
import { formatCount, formatCourseCount, formatHourCount, formatSemester } from '../../../lib/format'
import { useCourses } from '../../../queries/catalog'
import { useReplaceStudentCourses, useStudentCourses } from '../../../queries/student'
import {
  allowedStatuses,
  applyGrade,
  applyStatus,
  baselineFrom,
  buildPayload,
  changedIds,
  effectiveRow,
  gradeErrors,
  mapServerErrors,
  EMPTY_ROW,
  summarize,
  type Drafts,
  type RowDraft,
  type RowStatus,
} from './completed-courses'

const COLUMN_COUNT = 5

const statusLabels: Record<RowStatus, string> = { none: 'لم يُدرس', passed: 'ناجح', failed: 'راسب' }
const statusTones = { none: 'neutral', passed: 'success', failed: 'danger' } as const
const STATUSES: RowStatus[] = ['none', 'passed', 'failed']

const formatChangeCount = (count: number) =>
  formatCount(count, {
    one: 'تغيير واحد غير محفوظ',
    two: 'تغييران غير محفوظين',
    few: 'تغييرات غير محفوظة',
    many: 'تغييراً غير محفوظ',
    other: 'تغيير غير محفوظ',
  })

export function CompletedCoursesPage() {
  const { user } = useAuth()
  const specialization = user?.profile?.specialization ?? null
  const courses = useCourses({ specialization_id: specialization?.id }, { enabled: specialization !== null })
  const records = useStudentCourses()

  if (!specialization) {
    return (
      <Card>
        <EmptyState
          title="حدّد اختصاصك أولاً"
          description="تُعرض هنا مقررات الخطة الدراسية لاختصاصك لتسجّل ما أنجزته منها. اختر الاختصاص من البيانات الأساسية ثم عد إلى هذه الصفحة."
          action={
            <Link to="/profile" className={buttonClasses({ size: 'sm' })}>
              الانتقال إلى البيانات الأساسية
            </Link>
          }
        />
      </Card>
    )
  }

  const failed = courses.isError ? courses : records.isError ? records : null
  if (failed) {
    return (
      <Card>
        <QueryError
          error={failed.error}
          onRetry={() => void failed.refetch()}
          retrying={failed.isFetching}
          title="تعذّر تحميل المقررات"
        />
      </Card>
    )
  }

  if (!courses.data || !records.data) return <EditorSkeleton />

  return <Editor courses={courses.data} records={records.data} specializationName={specialization.name} />
}

interface EditorProps {
  courses: Course[]
  records: StudentCourse[]
  specializationName: string
}

function Editor({ courses, records, specializationName }: EditorProps) {
  const mutation = useReplaceStudentCourses()
  const [edits, setEdits] = useState<Drafts>({})
  const [serverRowErrors, setServerRowErrors] = useState<Record<number, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const baseline = useMemo(() => baselineFrom(records), [records])
  const groups = useMemo(() => groupBySemester(courses), [courses])
  const planIds = useMemo(() => new Set(courses.map((course) => course.id)), [courses])
  const outsidePlan = records.filter((record) => !planIds.has(record.course.id))

  const changed = changedIds(baseline, edits)
  const dirty = changed.length > 0
  const clientErrors = gradeErrors(edits)
  const invalidCount = Object.keys(clientErrors).length

  const summary = summarize([
    ...courses.map((course) => ({
      credit_hours: course.credit_hours,
      status: effectiveRow(course.id, baseline, edits).status,
    })),
    ...outsidePlan.map((record) => ({ credit_hours: record.course.credit_hours, status: record.status })),
  ])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  function setRow(id: number, next: RowDraft) {
    setEdits((previous) => {
      const copy = { ...previous }
      const savedRow = baseline[id] ?? EMPTY_ROW
      if (next.status === savedRow.status && next.grade === savedRow.grade) {
        delete copy[id]
      } else {
        copy[id] = next
      }
      return copy
    })
    setServerRowErrors((previous) => {
      if (!(id in previous)) return previous
      const copy = { ...previous }
      delete copy[id]
      return copy
    })
    setSaved(false)
  }

  function markSemesterPassed(semesterCourses: Course[]) {
    for (const course of semesterCourses) {
      const row = effectiveRow(course.id, baseline, edits)
      if (row.status !== 'none') continue
      setRow(course.id, applyStatus(row, 'passed'))
    }
  }

  function discard() {
    setEdits({})
    setServerRowErrors({})
    setGeneralError(null)
  }

  function save() {
    if (!dirty || invalidCount > 0) return
    const payload = buildPayload(baseline, edits)
    setGeneralError(null)
    setSaved(false)
    mutation.mutate(payload, {
      onSuccess: () => {
        setEdits({})
        setServerRowErrors({})
        setSaved(true)
      },
      onError: (error) => {
        const apiError = parseApiError(error)
        const mapped = mapServerErrors(apiError.fieldErrors, payload)
        setServerRowErrors(mapped.rows)
        const hasRowErrors = Object.keys(mapped.rows).length > 0
        setGeneralError(
          mapped.general.length > 0
            ? mapped.general.join(' ')
            : hasRowErrors
              ? 'تعذّر حفظ بعض المقررات. راجع الملاحظات الظاهرة بجانبها.'
              : apiError.message,
        )
      },
    })
  }

  const planHours = sumCreditHours(courses)

  return (
    <>
      <div className="space-y-4">
        {generalError && <Alert variant="error">{generalError}</Alert>}
        {saved && !dirty && (
          <Alert variant="success" title="تم حفظ المقررات المنجزة">
            ستُبنى التوصيات والخطط الدراسية على هذه البيانات.
          </Alert>
        )}

        <dl className="grid divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Stat label="المقررات الناجحة" value={summary.passedCount} note={`من أصل ${formatCourseCount(courses.length)} في الخطة`} />
          <Stat label="الساعات المنجزة" value={summary.passedHours} note={`من أصل ${formatHourCount(planHours)} معتمدة`} />
          <Stat label="المقررات الراسبة" value={summary.failedCount} note="تُحتسب ضمن السجل ولا تستوفي المتطلبات" />
        </dl>

        {outsidePlan.length > 0 && (
          <Alert variant="info">
            لديك {formatCourseCount(outsidePlan.length)} مسجّلة من خارج خطة اختصاص «{specializationName}». تبقى
            محفوظة كما هي ولا تظهر في هذا الجدول.
          </Alert>
        )}

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">مقررات الخطة الدراسية</h2>
              <p className="mt-0.5 text-[13px] text-gray-500">
                اختر حالة كل مقرر درسته، أو أدخل علامته فتُحدَّد الحالة تلقائياً (النجاح من 50).
              </p>
            </div>
          </div>
          <Table className="min-w-[760px]" aria-label="المقررات المنجزة">
            <thead>
              <tr>
                <Th className="w-28">الرمز</Th>
                <Th>اسم المقرر</Th>
                <Th numeric className="w-20">
                  الساعات
                </Th>
                <Th className="w-56">الحالة</Th>
                <Th className="w-36">العلامة (اختياري)</Th>
              </tr>
            </thead>
            {groups.map((group) => {
              const passedInGroup = group.courses.filter(
                (course) => effectiveRow(course.id, baseline, edits).status === 'passed',
              ).length
              const canMarkAll = group.courses.some(
                (course) => effectiveRow(course.id, baseline, edits).status === 'none',
              )
              return (
                <tbody key={group.semester}>
                  <tr className="bg-primary-50/70">
                    <th
                      scope="colgroup"
                      colSpan={COLUMN_COUNT}
                      className="border-b border-gray-200 px-4 py-1.5 text-start font-normal"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-baseline gap-3">
                          <span className="text-[13px] font-semibold text-primary-800">
                            {formatSemester(group.semester)}
                          </span>
                          <span className="text-xs text-gray-600 tabular-nums">
                            {formatHourCount(group.totalHours)} · ناجح {passedInGroup} من {group.courses.length}
                          </span>
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={!canMarkAll}
                          onClick={() => markSemesterPassed(group.courses)}
                        >
                          تحديد غير المدروس كناجح
                          <span className="sr-only"> في {formatSemester(group.semester)}</span>
                        </Button>
                      </div>
                    </th>
                  </tr>
                  {group.courses.map((course) => (
                    <CourseRow
                      key={course.id}
                      course={course}
                      row={effectiveRow(course.id, baseline, edits)}
                      changed={changed.includes(course.id)}
                      error={clientErrors[course.id] ?? serverRowErrors[course.id]}
                      disabled={mutation.isPending}
                      onChange={(next) => setRow(course.id, next)}
                    />
                  ))}
                </tbody>
              )
            })}
          </Table>
          {courses.length === 0 && (
            <EmptyState
              title="لا توجد مقررات في خطة اختصاصك"
              description="لم تُضف مقررات إلى الخطة الدراسية لهذا الاختصاص بعد."
            />
          )}
        </Card>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-gray-200 bg-white px-4 py-3 sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px]" aria-live="polite">
            {invalidCount > 0 ? (
              <span className="font-medium text-red-700">صحّح العلامات غير الصالحة قبل الحفظ.</span>
            ) : dirty ? (
              <span className="font-medium text-accent-800">لديك {formatChangeCount(changed.length)}.</span>
            ) : (
              <span className="text-gray-500">لا توجد تغييرات غير محفوظة.</span>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={discard} disabled={!dirty || mutation.isPending}>
              تراجع
            </Button>
            <Button onClick={save} loading={mutation.isPending} disabled={!dirty || invalidCount > 0}>
              {mutation.isPending ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
            </Button>
          </div>
        </div>
      </div>

      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="مغادرة الصفحة دون حفظ؟"
          confirmLabel="المغادرة دون حفظ"
          cancelLabel="البقاء في الصفحة"
          destructive
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        >
          لديك {formatChangeCount(changed.length)} في المقررات المنجزة. ستُفقد هذه التغييرات إذا غادرت الصفحة.
        </ConfirmDialog>
      )}
    </>
  )
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="px-5 py-3">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-xl font-semibold text-gray-900 tabular-nums">{value}</dd>
      <dd className="text-xs text-gray-500">{note}</dd>
    </div>
  )
}

interface CourseRowProps {
  course: Course
  row: RowDraft
  changed: boolean
  error: string | undefined
  disabled: boolean
  onChange: (next: RowDraft) => void
}

function CourseRow({ course, row, changed, error, disabled, onChange }: CourseRowProps) {
  const gradeId = `grade-${course.id}`
  const errorId = `grade-${course.id}-error`
  const allowed = allowedStatuses(row)
  const options: SegmentOption<RowStatus>[] = STATUSES.map((status) => ({
    value: status,
    label: statusLabels[status],
    tone: statusTones[status],
    disabled: disabled || !allowed.includes(status),
    title: allowed.includes(status) ? undefined : 'الحالة محددة بحسب العلامة المدخلة',
  }))

  return (
    <tr className={cn('transition-colors', changed ? 'bg-accent-50' : 'hover:bg-gray-50')}>
      <Td compact className={cn(changed && 'shadow-[inset_-3px_0_0_var(--color-accent-500)]')}>
        <CourseCode code={course.code} />
      </Td>
      <Td compact>
        <span className="font-medium text-gray-900">{course.name}</span>
        {changed && <span className="sr-only"> (تغيير غير محفوظ)</span>}
      </Td>
      <Td numeric compact>
        {course.credit_hours}
      </Td>
      <Td compact>
        <SegmentedControl
          name={`status-${course.id}`}
          legend={`حالة مقرر ${course.name}`}
          value={row.status}
          options={options}
          onChange={(status) => onChange(applyStatus(row, status))}
        />
      </Td>
      <Td compact>
        <label htmlFor={gradeId} className="sr-only">
          علامة مقرر {course.name}
        </label>
        <Input
          id={gradeId}
          value={row.grade}
          inputMode="decimal"
          dir="ltr"
          placeholder="—"
          disabled={disabled}
          invalid={Boolean(error)}
          aria-describedby={errorId}
          className="h-8! w-20! text-center tabular-nums"
          onChange={(event) => onChange(applyGrade(row, event.target.value))}
        />
        <p id={errorId} aria-live="polite" className={cn('text-xs text-red-700', error && 'mt-1')}>
          {error}
        </p>
      </Td>
    </tr>
  )
}

function EditorSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جارٍ تحميل المقررات">
      <div className="grid gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 sm:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="space-y-2 bg-white px-5 py-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-10" />
          </div>
        ))}
      </div>
      <Card>
        <div className="h-9 border-b border-gray-200 bg-gray-50" />
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="flex items-center gap-6 border-b border-gray-100 px-4 py-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-6 w-20" />
          </div>
        ))}
      </Card>
    </div>
  )
}
