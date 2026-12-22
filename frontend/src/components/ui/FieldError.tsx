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
      className={cn('text-sm text-red-600', message ? 'mt-1.5' : 'mt-0', className)}
    >
      {message}
    </p>
  )
}
