import { CircleAlert } from 'lucide-react'
import { cn } from '../../lib/cn'

interface FieldErrorProps {
  id: string
  message?: string | null
  className?: string
}

export function FieldError({ id, message, className }: FieldErrorProps) {
  return (
    <p
      id={id}
      aria-live="polite"
      className={cn('flex items-start gap-1 text-[13px] text-red-700', message && 'mt-1', className)}
    >
      {message && <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />}
      {message}
    </p>
  )
}
