import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse text-[13px]', className)} {...props} />
    </div>
  )
}

interface CellProps {
  numeric?: boolean
}

export function Th({ numeric, className, ...props }: ThHTMLAttributes<HTMLTableCellElement> & CellProps) {
  return (
    <th
      scope="col"
      className={cn(
        'h-9 border-b border-gray-200 bg-gray-50 px-4 text-xs font-semibold whitespace-nowrap text-gray-600',
        numeric ? 'text-center' : 'text-start',
        className,
      )}
      {...props}
    />
  )
}

interface TdProps extends TdHTMLAttributes<HTMLTableCellElement>, CellProps {
  compact?: boolean
}

export function Td({ numeric, compact, className, ...props }: TdProps) {
  return (
    <td
      className={cn(
        'border-b border-gray-100 px-4 align-middle text-gray-800',
        compact ? 'py-1.5' : 'py-2.5',
        numeric && 'text-center tabular-nums',
        className,
      )}
      {...props}
    />
  )
}
