import { ChevronLeft, Circle } from 'lucide-react'
import { Link } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { ProfileMissingItem } from '../../../api/types'
import { QueryError } from '../../../components/QueryError'
import { CardHeader, EmptyState, Skeleton } from '../../../components/ui'
import { formatPercent } from '../../../lib/format'

const missingItems: Record<ProfileMissingItem, { label: string; reason: string; to: string; action: string }> = {
  gpa: {
    label: 'المعدل التراكمي',
    reason: 'يحدد الحد الأعلى للساعات في الفصل.',
    to: '/profile',
    action: 'إدخال المعدل',
  },
  specialization: {
    label: 'الاختصاص',
    reason: 'يحدد مقررات خطتك الدراسية.',
    to: '/profile',
    action: 'تحديد الاختصاص',
  },
  completed_courses: {
    label: 'المقررات المنجزة',
    reason: 'يُعرف منها ما استوفيته من المتطلبات السابقة.',
    to: '/profile/courses',
    action: 'إدخال المقررات',
  },
}

function missingFrom(error: unknown): ProfileMissingItem[] {
  const { code, body } = parseApiError(error)
  if (code !== 'profile_incomplete' || !Array.isArray(body?.missing)) return []
  const missing: unknown[] = body.missing
  return (Object.keys(missingItems) as ProfileMissingItem[]).filter((item) => missing.includes(item))
}

interface RecommendationsErrorProps {
  error: unknown
  onRetry: () => void
  retrying: boolean
}

export function RecommendationsError({ error, onRetry, retrying }: RecommendationsErrorProps) {
  const missing = missingFrom(error)
  if (missing.length === 0) {
    return <QueryError error={error} onRetry={onRetry} retrying={retrying} title="تعذّر تحميل المقررات التالية" />
  }

  return (
    <div role="status">
      <CardHeader title="بيانات ملفك الأكاديمي غير مكتملة" description={parseApiError(error).message} />
      <ul className="divide-y divide-gray-100" aria-label="البيانات الناقصة">
        {missing.map((key) => {
          const item = missingItems[key]
          return (
            <li key={key} className="flex items-center gap-3 px-5 py-3">
              <Circle className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-500">{item.reason}</p>
              </div>
              <Link
                to={item.to}
                className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary-700 hover:underline"
              >
                {item.action}
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function NoEligibleCourses() {
  return (
    <EmptyState
      title="لا توجد مقررات متاحة لك حالياً"
      description="لا يوجد في خطة اختصاصك مقرر غير منجز استوفيت جميع متطلباته السابقة. تأكد من أن مقرراتك المنجزة مسجلة كاملةً."
      action={
        <Link to="/profile/courses" className="text-[13px] font-medium text-primary-700 hover:underline">
          مراجعة المقررات المنجزة
        </Link>
      }
    />
  )
}

export function RecommendationsSkeleton() {
  return (
    <div className="divide-y divide-gray-100" aria-busy="true" aria-label="جارٍ تحميل المقررات التالية">
      <div className="h-9 bg-gray-50" />
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-3">
          <Skeleton className="h-3 w-5" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-12" />
        </div>
      ))}
    </div>
  )
}

export function OptionalValue({ value, percent }: { value: number | null; percent?: boolean }) {
  if (value === null) return <span className="text-gray-400">—</span>
  return percent ? formatPercent(value) : value
}
