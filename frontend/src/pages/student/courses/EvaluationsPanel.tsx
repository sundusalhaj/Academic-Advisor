import { useState } from 'react'
import type { CourseDetail, Evaluation, EvaluationStats } from '../../../api/types'
import { QueryError } from '../../../components/QueryError'
import { Badge, Button, Card, CardHeader, Skeleton } from '../../../components/ui'
import { DIFFICULTIES, difficultyLabels } from '../../../lib/evaluations'
import { formatCount, formatDate, formatPercent } from '../../../lib/format'
import { useCourseEvaluations } from '../../../queries/evaluations'

const evaluationForms = { one: 'تقييم واحد', two: 'تقييمين', few: 'تقييمات', many: 'تقييماً', other: 'تقييم' }

const PREVIEW_COUNT = 5

export function EvaluationsPanel({ course }: { course: CourseDetail }) {
  const evaluations = useCourseEvaluations(course.id)
  const stats = evaluations.data?.stats ?? course.evaluation_stats

  function renderExperiences() {
    if (evaluations.isError) {
      return (
        <QueryError
          error={evaluations.error}
          onRetry={() => void evaluations.refetch()}
          retrying={evaluations.isFetching}
          title="تعذّر تحميل تجارب الطلاب"
          className="py-6"
        />
      )
    }
    if (!evaluations.data) {
      return (
        <div className="space-y-2 px-5 py-4" aria-busy="true" aria-label="جارٍ تحميل تجارب الطلاب">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-full" />
        </div>
      )
    }
    return <Experiences items={evaluations.data.items} />
  }

  return (
    <Card>
      <CardHeader
        title="تقييمات الطلاب"
        description={stats.count > 0 ? `بناءً على ${formatCount(stats.count, evaluationForms)}.` : undefined}
      />
      {stats.count === 0 ? (
        <p className="px-5 py-6 text-center text-[13px] text-gray-500">لا توجد تقييمات بعد.</p>
      ) : (
        <>
          <Stats stats={stats} />
          <div className="border-t border-gray-200">
            <div className="border-b border-gray-100 bg-gray-50 px-5 py-2">
              <h3 className="text-xs font-semibold text-gray-600">تجارب الطلاب</h3>
              <p className="text-xs text-gray-500">تُعرض دون أسماء أصحابها.</p>
            </div>
            {renderExperiences()}
          </div>
        </>
      )}
    </Card>
  )
}

function Stats({ stats }: { stats: EvaluationStats }) {
  return (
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
  )
}

function Experiences({ items }: { items: Evaluation[] }) {
  const [showAll, setShowAll] = useState(false)
  const written = items.filter((item) => item.experience?.trim())

  if (written.length === 0) {
    return <p className="px-5 py-5 text-center text-[13px] text-gray-500">لم يكتب أحد عن تجربته في هذا المقرر بعد.</p>
  }

  const visible = showAll ? written : written.slice(0, PREVIEW_COUNT)
  return (
    <>
      <ul className="divide-y divide-gray-100" aria-label="تجارب الطلاب">
        {visible.map((item) => (
          <li key={item.id} className="px-5 py-3 text-[13px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
              <span>
                الصعوبة: <span className="font-medium text-gray-900">{difficultyLabels[item.difficulty]}</span>
              </span>
              <span className="text-gray-300" aria-hidden="true">
                |
              </span>
              <span>{item.recommended ? 'يوصي به' : 'لا يوصي به'}</span>
              <span className="text-gray-300" aria-hidden="true">
                |
              </span>
              <span className="text-gray-500 tabular-nums">{formatDate(item.created_at)}</span>
              {item.is_mine && <Badge variant="primary">تقييمي</Badge>}
            </div>
            <p dir="auto" className="mt-1.5 leading-relaxed break-words whitespace-pre-line text-gray-800">
              {item.experience}
            </p>
          </li>
        ))}
      </ul>
      {written.length > PREVIEW_COUNT && (
        <div className="border-t border-gray-100 px-5 py-2">
          <Button variant="ghost" size="sm" onClick={() => setShowAll((previous) => !previous)} aria-expanded={showAll}>
            {showAll ? 'عرض أحدث التجارب فقط' : `عرض كل التجارب (${written.length})`}
          </Button>
        </div>
      )}
    </>
  )
}
