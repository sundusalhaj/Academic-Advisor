import { formatRelevance } from '../lib/relevance'
import { Badge } from './ui'

export function RelevanceBadge({ level }: { level: number | null }) {
  if (level === null) {
    return (
      <span className="text-gray-400">
        <span aria-hidden="true">—</span>
        <span className="sr-only">غير مرتبط</span>
      </span>
    )
  }
  return <Badge variant={level >= 3 ? 'primary' : level === 2 ? 'accent' : 'neutral'}>{formatRelevance(level)}</Badge>
}
