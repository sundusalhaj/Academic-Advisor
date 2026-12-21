import { cn } from '../lib/cn'

interface LogoProps {
  className?: string
  /** Light variant for dark backgrounds. */
  inverted?: boolean
}

export function Logo({ className, inverted = false }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={inverted ? '#fff' : 'var(--color-brand-600)'} />
        <path d="M16 8 4 14l12 6 12-6-12-6Z" fill={inverted ? 'var(--color-brand-600)' : '#fff'} />
        <path
          d="M9 17.5v4.5c0 1.7 3.1 3 7 3s7-1.3 7-3v-4.5l-7 3.5-7-3.5Z"
          fill={inverted ? 'var(--color-brand-300)' : 'var(--color-brand-200)'}
        />
      </svg>
      <span
        className={cn(
          'text-base leading-tight font-bold',
          inverted ? 'text-white' : 'text-slate-900',
        )}
      >
        المرشد الأكاديمي
        <span className={cn('block text-xs font-medium', inverted ? 'text-brand-100' : 'text-brand-600')}>
          التفاعلي
        </span>
      </span>
    </span>
  )
}
