import { cn } from '../../lib/cn'

interface FieldErrorProps {
  /** Referenced by the control's `aria-describedby`. */
  id: string
  message?: string | null
  className?: string
}

/**
 * Always rendered so the live region exists before an error appears,
 * which lets screen readers announce the message when it changes.
 */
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
