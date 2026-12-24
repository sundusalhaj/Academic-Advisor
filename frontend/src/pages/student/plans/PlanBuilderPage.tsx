import { ArrowRight } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { Course, CreatePlanPayload, RecommendedCourse, Term } from '../../../api/types'
import { CourseCode } from '../../../components/CourseStatusBadge'
import { RelevanceBadge } from '../../../components/RelevanceBadge'
import {
  Alert,
  Button,
  buttonClasses,
  Card,
  FieldError,
  HelpText,
  Label,
  PageHeader,
  SegmentedControl,
  Select,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { cn } from '../../../lib/cn'
import { sumCreditHours } from '../../../lib/courses'
import { formatCourseCount, formatHourCount, formatSemester, SEMESTERS } from '../../../lib/format'
import { termOptions } from '../../../lib/terms'
import { useTermParam } from '../../../lib/use-term-param'
import { useCreatePlan, useRecommendations } from '../../../queries/plans'
import {
  NoEligibleCourses,
  RecommendationsError,
  RecommendationsSkeleton,
  RecommendedPercentage,
} from '../recommendations/RecommendationsState'
import { canAdd, resolveSelection, toggleCourse } from './plan-selection'

export function PlanBuilderPage() {
  const navigate = useNavigate()
  const [term, setTerm] = useTermParam()
  const recommendations = useRecommendations(term)
  const creation = useCreatePlan()
  const [chosen, setChosen] = useState<Record<Term, number[] | null>>({ regular: null, summer: null })
  const [targetSemester, setTargetSemester] = useState('')
  const semesterId = useId()

  const data = recommendations.isError ? undefined : recommendations.data
  const limit = data?.max_credit_hours ?? 0
  const selected = resolveSelection(data?.courses.map((item) => item.course) ?? [], limit, chosen[term])
  const hours = sumCreditHours(selected)

  const saveError = creation.isError ? parseApiError(creation.error) : null
  const { target_semester: semesterError, ...otherErrors } = saveError?.fieldErrors ?? {}
  const otherMessages = [...new Set(Object.values(otherErrors))]
  const generalError =
    otherMessages.length > 0 ? otherMessages.join(' ') : semesterError ? null : (saveError?.message ?? null)

  function choose(ids: number[] | null) {
    setChosen((previous) => ({ ...previous, [term]: ids }))
    creation.reset()
  }

  function changeTerm(next: Term) {
    setTerm(next)
    creation.reset()
  }

  function save() {
    const payload: CreatePlanPayload = { course_ids: selected.map((course) => course.id), term }
    if (targetSemester) payload.target_semester = Number(targetSemester)
    creation.mutate(payload, { onSuccess: (plan) => void navigate(`/plans/${plan.id}`) })
  }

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
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-2.5">
          <p className="text-[13px] text-gray-600">
            {chosen[term] === null
              ? 'حُدِّدت المقررات تلقائياً بحسب ترتيبها ضمن الحد الأعلى، ويمكنك تعديل التحديد.'
              : 'عدّلت التحديد المقترح.'}
          </p>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={chosen[term] === null || creation.isPending}
              onClick={() => choose(null)}
            >
              استعادة المقترح
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={selected.length === 0 || creation.isPending}
              onClick={() => choose([])}
            >
              إلغاء تحديد الكل
            </Button>
          </div>
        </div>
        <SelectionTable
          items={data.courses}
          selected={selected}
          limit={limit}
          disabled={creation.isPending}
          onToggle={(course) => choose(toggleCourse(course, selected, limit))}
        />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="خطة جديدة"
        description="اختر مقررات الفصل القادم من المقررات المتاحة لك ضمن الحد الأعلى للساعات."
        actions={
          <Link to="/plans" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            <ArrowRight className="size-4" aria-hidden="true" />
            العودة إلى الخطط
          </Link>
        }
      />

      {generalError && (
        <Alert variant="error" title="تعذّر حفظ الخطة" className="mb-4">
          {generalError}
        </Alert>
      )}

      <Card>
        <div className="flex flex-wrap items-start gap-x-8 gap-y-3 border-b border-gray-200 px-4 py-3">
          <div>
            <p className="mb-1 text-[13px] font-medium text-gray-800" aria-hidden="true">
              نوع الفصل
            </p>
            <SegmentedControl
              name="term"
              legend="نوع الفصل"
              value={term}
              options={termOptions.map((option) => ({ ...option, disabled: creation.isPending }))}
              onChange={changeTerm}
            />
          </div>
          <div className="w-full sm:w-80">
            <Label htmlFor={semesterId} optional>
              الفصل المستهدف
            </Label>
            <Select
              id={semesterId}
              value={targetSemester}
              invalid={Boolean(semesterError)}
              disabled={creation.isPending}
              aria-describedby={`${semesterId}-hint ${semesterId}-error`}
              onChange={(event) => {
                setTargetSemester(event.target.value)
                creation.reset()
              }}
            >
              <option value="">تحديد تلقائي</option>
              {SEMESTERS.map((semester) => (
                <option key={semester} value={semester}>
                  {formatSemester(semester)}
                </option>
              ))}
            </Select>
            <HelpText id={`${semesterId}-hint`}>التحديد التلقائي هو الفصل التالي لأعلى فصل نجحت في أحد مقرراته.</HelpText>
            <FieldError id={`${semesterId}-error`} message={semesterError} />
          </div>
        </div>
        {renderBody()}
      </Card>

      {data && data.courses.length > 0 && (
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-gray-200 bg-white px-4 py-3 sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-gray-600 tabular-nums" aria-live="polite">
              {selected.length === 0 ? (
                'اختر مقرراً واحداً على الأقل لحفظ الخطة.'
              ) : (
                <>
                  <span className="font-semibold text-gray-900">
                    مجموع الساعات: {hours} من {limit}
                  </span>
                  <span className="mx-2 text-gray-300" aria-hidden="true">
                    |
                  </span>
                  {formatCourseCount(selected.length)}
                  <span className="mx-2 text-gray-300" aria-hidden="true">
                    |
                  </span>
                  {hours === limit ? 'اكتمل الحد الأعلى' : `المتبقي: ${formatHourCount(limit - hours)}`}
                </>
              )}
            </p>
            <Button onClick={save} loading={creation.isPending} disabled={selected.length === 0}>
              {creation.isPending ? 'جارٍ الحفظ…' : 'حفظ الخطة'}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}

interface SelectionTableProps {
  items: RecommendedCourse[]
  selected: Course[]
  limit: number
  disabled: boolean
  onToggle: (course: Course) => void
}

function SelectionTable({ items, selected, limit, disabled, onToggle }: SelectionTableProps) {
  const baseId = useId()
  const selectedIds = new Set(selected.map((course) => course.id))

  return (
    <Table className="min-w-[940px]" aria-label="المقررات المتاحة للخطة">
      <thead>
        <tr>
          <Th className="w-10 pe-0">
            <span className="sr-only">تحديد</span>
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
          <Th className="w-36">ملاحظة</Th>
        </tr>
      </thead>
      <tbody>
        {items.map(({ course, relevance_level, recommended_percentage }) => {
          const checked = selectedIds.has(course.id)
          const blocked = !checked && !canAdd(course, selected, limit)
          const inputId = `${baseId}-${course.id}`
          return (
            <tr
              key={course.id}
              className={cn('transition-colors', checked ? 'bg-primary-50/60' : !blocked && 'hover:bg-gray-50')}
            >
              <Td className="pe-0">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  disabled={disabled || blocked}
                  aria-describedby={`${inputId}-note`}
                  onChange={() => onToggle(course)}
                  className="block size-4 cursor-pointer accent-primary-700 disabled:cursor-not-allowed"
                />
              </Td>
              <Td>
                <CourseCode code={course.code} />
              </Td>
              <Td>
                <label
                  htmlFor={inputId}
                  className={cn(
                    'font-medium',
                    blocked ? 'cursor-not-allowed text-gray-500' : 'cursor-pointer text-gray-900',
                  )}
                >
                  {course.name}
                </label>
              </Td>
              <Td className="whitespace-nowrap">{formatSemester(course.semester_number)}</Td>
              <Td numeric>{course.credit_hours}</Td>
              <Td numeric>
                <RelevanceBadge level={relevance_level} />
              </Td>
              <Td numeric>
                <RecommendedPercentage value={recommended_percentage} />
              </Td>
              <Td id={`${inputId}-note`} className="text-xs whitespace-nowrap text-gray-500">
                {blocked && 'يتجاوز الحد الأعلى'}
              </Td>
            </tr>
          )
        })}
      </tbody>
    </Table>
  )
}
