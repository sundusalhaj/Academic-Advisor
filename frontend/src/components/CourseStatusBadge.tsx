import type { CourseStatus } from '../api/types'
import { courseStatusLabels } from '../lib/courses'
import { Badge } from './ui'

export function CourseStatusBadge({ status }: { status: CourseStatus | null | undefined }) {
  if (!status) {
    return (
      <span className="text-gray-400">
        <span aria-hidden="true">—</span>
        <span className="sr-only">لم يُدرس</span>
      </span>
    )
  }
  return <Badge variant={status === 'passed' ? 'success' : 'danger'}>{courseStatusLabels[status]}</Badge>
}

export function CourseCode({ code }: { code: string | null }) {
  if (!code) return <span className="text-gray-400">—</span>
  return (
    <span className="font-mono text-xs text-gray-700">
      <bdi dir="ltr">{code}</bdi>
    </span>
  )
}
