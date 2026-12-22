import { CircleAlert, RotateCw } from 'lucide-react'
import { parseApiError } from '../api/errors'
import { cn } from '../lib/cn'
import { Button } from './ui'

interface QueryErrorProps {
  error: unknown
  onRetry: () => void
  title?: string
  retrying?: boolean
  className?: string
}

export function QueryError({
  error,
  onRetry,
  title = 'تعذّر تحميل البيانات',
  retrying = false,
  className,
}: QueryErrorProps) {
  return (
    <div role="alert" className={cn('px-6 py-10 text-center', className)}>
      <CircleAlert className="mx-auto size-5 text-red-700" aria-hidden="true" />
      <p className="mt-2 text-sm font-semibold text-gray-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[13px] text-gray-600">{parseApiError(error).message}</p>
      <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry} loading={retrying}>
        {!retrying && <RotateCw className="size-4" aria-hidden="true" />}
        إعادة المحاولة
      </Button>
    </div>
  )
}
