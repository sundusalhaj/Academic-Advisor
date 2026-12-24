import { ExternalLink } from 'lucide-react'
import type { LearningResource } from '../api/types'
import { cn } from '../lib/cn'
import { Badge } from './ui'

const resourceTypeLabels: Record<string, string> = {
  video: 'فيديو',
  course: 'دورة تدريبية',
  article: 'مقال',
  book: 'كتاب',
  documentation: 'توثيق رسمي',
}

interface ResourceListProps {
  resources: LearningResource[]
  itemClassName?: string
  className?: string
}

export function ResourceList({ resources, itemClassName = 'px-5 py-3', className }: ResourceListProps) {
  return (
    <ul className={cn('divide-y divide-gray-100', className)}>
      {resources.map((resource) => (
        <li key={resource.id} className={cn('flex items-start gap-3 text-[13px]', itemClassName)}>
          <Badge className="mt-0.5 shrink-0">{resourceTypeLabels[resource.resource_type] ?? resource.resource_type}</Badge>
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
  )
}
