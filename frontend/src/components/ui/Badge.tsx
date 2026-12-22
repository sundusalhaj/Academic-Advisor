import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

const styles: Record<Variant, string> = {
  neutral: 'border-gray-300 bg-gray-50 text-gray-700',
  primary: 'border-primary-200 bg-primary-50 text-primary-800',
  accent: 'border-accent-300 bg-accent-50 text-accent-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-red-200 bg-red-50 text-red-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
}

interface BadgeProps {
  variant?: Variant
  children: ReactNode
  className?: string
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded border px-1.5 text-xs font-medium whitespace-nowrap',
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
