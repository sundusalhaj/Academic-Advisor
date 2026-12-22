import type { LabelHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
  optional?: boolean
}

export function Label({ required, optional, className, children, ...props }: LabelProps) {
  return (
    <label className={cn('mb-1 block text-[13px] font-medium text-gray-800', className)} {...props}>
      {children}
      {required && (
        <span className="ms-0.5 text-red-700" aria-hidden="true">
          *
        </span>
      )}
      {optional && <span className="ms-1.5 font-normal text-gray-500">(اختياري)</span>}
    </label>
  )
}

export function HelpText({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <p id={id} className={cn('mt-1 text-xs leading-relaxed text-gray-500', className)}>
      {children}
    </p>
  )
}
