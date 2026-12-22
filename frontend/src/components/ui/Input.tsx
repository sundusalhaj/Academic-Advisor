import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

const fieldBase =
  'block w-full rounded-md border bg-white px-3 text-sm text-gray-900 transition-colors ' +
  'placeholder:text-gray-400 focus:outline-none focus-visible:outline-none focus:ring-1 ' +
  'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500'

function stateClasses(invalid: boolean) {
  return invalid
    ? 'border-red-600 focus:border-red-700 focus:ring-red-700'
    : 'border-gray-300 hover:border-gray-400 focus:border-primary-600 focus:ring-primary-600'
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, 'h-9', stateClasses(invalid), className)}
      {...props}
    />
  )
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export function Select({ invalid = false, className, children, ...props }: SelectProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, 'h-9 pe-8', stateClasses(invalid), className)}
      {...props}
    >
      {children}
    </select>
  )
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export function Textarea({ invalid = false, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, 'min-h-24 py-2 leading-relaxed', stateClasses(invalid), className)}
      {...props}
    />
  )
}
