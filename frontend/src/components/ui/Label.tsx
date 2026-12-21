import type { LabelHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
  optional?: boolean
}

export function Label({ required, optional, className, children, ...props }: LabelProps) {
  return (
    <label className={cn('mb-1.5 block text-sm font-medium text-slate-700', className)} {...props}>
      {children}
      {required && (
        <span className="ms-1 text-red-600" aria-hidden="true">
          *
        </span>
      )}
      {optional && <span className="ms-1.5 text-xs font-normal text-slate-500">(اختياري)</span>}
    </label>
  )
}
