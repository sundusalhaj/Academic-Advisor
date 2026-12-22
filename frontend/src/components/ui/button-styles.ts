import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary: 'border border-primary-700 bg-primary-700 text-white hover:bg-primary-800 active:bg-primary-900',
  secondary:
    'border border-primary-700 bg-white text-primary-700 hover:bg-primary-50 active:bg-primary-100',
  accent: 'border border-accent-600 bg-accent-500 text-gray-900 hover:bg-accent-400 active:bg-accent-600',
  ghost: 'border border-transparent text-gray-700 hover:bg-gray-100 hover:text-gray-900',
  danger: 'border border-red-700 bg-red-700 text-white hover:bg-red-800 active:bg-red-900',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-[13px]',
  md: 'h-9 gap-2 px-4 text-sm',
  lg: 'h-10 gap-2 px-5 text-sm',
}

interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  className?: string
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600',
    'disabled:cursor-not-allowed disabled:opacity-55',
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    className,
  )
}
