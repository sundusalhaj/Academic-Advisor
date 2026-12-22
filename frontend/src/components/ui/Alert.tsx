import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'info' | 'success' | 'warning' | 'error'

const styles: Record<Variant, string> = {
  info: 'border-sky-700 bg-sky-50 text-sky-950',
  success: 'border-emerald-700 bg-emerald-50 text-emerald-950',
  warning: 'border-amber-600 bg-amber-50 text-amber-950',
  error: 'border-red-700 bg-red-50 text-red-950',
}

const iconColors: Record<Variant, string> = {
  info: 'text-sky-700',
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  error: 'text-red-700',
}

const icons: Record<Variant, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
}

interface AlertProps {
  variant?: Variant
  title?: string
  children?: ReactNode
  className?: string
}

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const Icon = icons[variant]
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-2.5 rounded-md border border-s-4 px-3.5 py-3 text-[13px]', styles[variant], className)}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', iconColors[variant])} aria-hidden="true" />
      <div className="min-w-0 space-y-0.5 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}
