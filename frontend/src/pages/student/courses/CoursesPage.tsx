import { Search, X } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../../auth/auth-context'
import { CourseCode, CourseStatusBadge } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Spinner,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { countPrerequisites, groupBySemester, indexByCourse, sumCreditHours } from '../../../lib/courses'
import { formatCourseCount, formatHourCount, formatSemester, SEMESTERS } from '../../../lib/format'
import { useDebouncedCallback } from '../../../lib/use-debounced-callback'
import { useCourseGraph, useCourses, useSpecializations } from '../../../queries/catalog'
import { useStudentCourses } from '../../../queries/student'

const COLUMN_COUNT = 5

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) return undefined
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : undefined
}

export function CoursesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const ids = { search: useId(), semester: useId(), specialization: useId() }

  const specializations = useSpecializations()
  const studentCourses = useStudentCourses()

  const semester = parsePositiveInt(params.get('semester'))
  const search = params.get('q') ?? ''
  const specializationId =
    parsePositiveInt(params.get('specialization')) ??
    user?.profile?.specialization?.id ??
    specializations.data?.[0]?.id

  const [searchInput, setSearchInput] = useState(search)

  function setParam(key: string, value: string | undefined) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  const commitSearch = useDebouncedCallback((value: string) => setParam('q', value.trim() || undefined), 300)

  function handleSearchChange(value: string) {
    setSearchInput(value)
    commitSearch(value)
  }

  const hasSpecialization = specializationId !== undefined
  const courses = useCourses(
    { specialization_id: specializationId, semester, search: search || undefined },
    { enabled: hasSpecialization },
  )
  const graph = useCourseGraph(specializationId, { enabled: hasSpecialization })

  const groups = useMemo(() => groupBySemester(courses.data ?? []), [courses.data])
  const prerequisiteCounts = useMemo(() => countPrerequisites(graph.data?.edges ?? []), [graph.data])
  const records = useMemo(() => indexByCourse(studentCourses.data ?? []), [studentCourses.data])

  const filtered = Boolean(search || semester)
  const clearFilters = () => {
    commitSearch.cancel()
    setSearchInput('')
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('q')
        next.delete('semester')
        return next
      },
      { replace: true },
    )
  }

  const total = courses.data ?? []
  const specializationName = specializations.data?.find((item) => item.id === specializationId)?.name

  function renderBody() {
    if (specializations.isError && !hasSpecialization) {
      return <QueryError error={specializations.error} onRetry={() => void specializations.refetch()} />
    }
    if (courses.isError) {
      return (
        <QueryError
          error={courses.error}
          onRetry={() => void courses.refetch()}
          retrying={courses.isFetching}
          title="تعذّر تحميل المقررات"
        />
      )
    }
    if (!courses.data) return <TableSkeleton />
    if (total.length === 0) {
      return filtered ? (
        <EmptyState
          title="لا توجد مقررات مطابقة"
          description="لم يُعثر على مقررات تطابق معايير البحث والتصفية الحالية."
          action={
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              مسح عوامل التصفية
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="لا توجد مقررات في هذا الاختصاص"
          description="لم تُضف مقررات إلى الخطة الدراسية لهذا الاختصاص بعد."
        />
      )
    }

    return (
      <Table
        className="min-w-[640px]"
        aria-label={specializationName ? `مقررات اختصاص ${specializationName}` : 'المقررات الدراسية'}
      >
        <thead>
          <tr>
            <Th className="w-32">الرمز</Th>
            <Th>اسم المقرر</Th>
            <Th numeric className="w-28">
              الساعات المعتمدة
            </Th>
            <Th numeric className="w-32">
              المتطلبات السابقة
            </Th>
            <Th numeric className="w-24">
              حالتي
            </Th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.semester}>
            <tr className="bg-primary-50/70">
              <th
                scope="colgroup"
                colSpan={COLUMN_COUNT}
                className="border-b border-gray-200 px-4 py-2 text-start font-normal"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] font-semibold text-primary-800">{formatSemester(group.semester)}</span>
                  <span className="text-xs text-gray-600 tabular-nums">
                    {formatCourseCount(group.courses.length)} · {formatHourCount(group.totalHours)} معتمدة
                  </span>
                </div>
              </th>
            </tr>
            {group.courses.map((course) => {
              const prerequisites = prerequisiteCounts.get(course.id) ?? 0
              return (
                <tr
                  key={course.id}
                  onClick={() => navigate(`/courses/${course.id}`)}
                  className="cursor-pointer transition-colors hover:bg-gray-50"
                >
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
                  <Td numeric>{course.credit_hours}</Td>
                  <Td numeric>
                    {graph.isPending ? (
                      <Skeleton className="mx-auto h-3 w-5" />
                    ) : graph.isError ? (
                      <span className="text-gray-400" title="تعذّر تحميل المتطلبات">
                        —
                      </span>
                    ) : prerequisites > 0 ? (
                      prerequisites
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </Td>
                  <Td numeric>
                    <CourseStatusBadge status={records.get(course.id)?.status} />
                  </Td>
                </tr>
              )
            })}
          </tbody>
        ))}
        <tfoot>
          <tr className="bg-gray-50 text-xs text-gray-600">
            <td colSpan={COLUMN_COUNT} className="px-4 py-2.5 tabular-nums">
              عدد المقررات: <span className="font-semibold text-gray-900">{total.length}</span>
              <span className="mx-2 text-gray-300">|</span>
              مجموع الساعات المعتمدة: <span className="font-semibold text-gray-900">{sumCreditHours(total)}</span>
            </td>
          </tr>
        </tfoot>
      </Table>
    )
  }

  return (
    <>
      <PageHeader
        title="المقررات الدراسية"
        description="الخطة الدراسية للاختصاص موزعةً على الفصول، مع حالتك في كل مقرر."
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 border-b border-gray-200 px-4 py-3">
          <div className="min-w-56 flex-1">
            <label htmlFor={ids.search} className="sr-only">
              البحث في المقررات
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <Input
                id={ids.search}
                type="search"
                value={searchInput}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="ابحث باسم المقرر أو رمزه"
                className="ps-8"
              />
            </div>
          </div>

          <div className="w-full sm:w-40">
            <label htmlFor={ids.semester} className="mb-1 block text-xs font-medium text-gray-600">
              الفصل
            </label>
            <Select
              id={ids.semester}
              value={semester ?? ''}
              onChange={(event) => setParam('semester', event.target.value || undefined)}
            >
              <option value="">جميع الفصول</option>
              {SEMESTERS.map((item) => (
                <option key={item} value={item}>
                  {formatSemester(item)}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-full sm:w-80">
            <label htmlFor={ids.specialization} className="mb-1 block text-xs font-medium text-gray-600">
              الاختصاص
            </label>
            <Select
              id={ids.specialization}
              value={specializationId ?? ''}
              disabled={!specializations.data}
              onChange={(event) => setParam('specialization', event.target.value || undefined)}
            >
              {!specializations.data && <option value="">جارٍ التحميل…</option>}
              {specializations.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.id === user?.profile?.specialization?.id ? ' (اختصاصي)' : ''}
                </option>
              ))}
            </Select>
          </div>

          {(filtered || (courses.isFetching && courses.data)) && (
            <div className="flex h-9 items-center gap-2">
              {filtered && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="size-4" aria-hidden="true" />
                  مسح
                </Button>
              )}
              {courses.isFetching && courses.data && <Spinner label="جارٍ تحديث النتائج" />}
            </div>
          )}
        </div>

        {renderBody()}
      </Card>
    </>
  )
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-gray-100" aria-busy="true" aria-label="جارٍ تحميل المقررات">
      <div className="h-9 bg-gray-50" />
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  )
}
