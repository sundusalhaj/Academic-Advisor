import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface EmptyStateProps {
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('px-6 py-10 text-center', className)}>
      <p className="text-sm font-semibold text-gray-900">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-[13px] text-gray-500">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
