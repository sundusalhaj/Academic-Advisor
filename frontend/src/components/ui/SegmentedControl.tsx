import { cn } from '../../lib/cn'

type Tone = 'neutral' | 'success' | 'danger'

const checkedTones: Record<Tone, string> = {
  neutral: 'peer-checked:bg-gray-200 peer-checked:font-semibold peer-checked:text-gray-900',
  success: 'peer-checked:bg-emerald-700 peer-checked:font-semibold peer-checked:text-white',
  danger: 'peer-checked:bg-red-700 peer-checked:font-semibold peer-checked:text-white',
}

export interface SegmentOption<T extends string> {
  value: T
  label: string
  tone?: Tone
  disabled?: boolean
  title?: string
}

interface SegmentedControlProps<T extends string> {
  name: string
  legend: string
  value: T | null
  options: SegmentOption<T>[]
  onChange: (value: T) => void
  id?: string
  invalid?: boolean
  describedBy?: string
  className?: string
}

export function SegmentedControl<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  id,
  invalid = false,
  describedBy,
  className,
}: SegmentedControlProps<T>) {
  return (
    <fieldset
      aria-describedby={describedBy}
      className={cn(
        'inline-flex rounded-md border bg-white p-0.5',
        invalid ? 'border-red-600' : 'border-gray-300',
        className,
      )}
    >
      <legend className="sr-only">{legend}</legend>
      {options.map((option, index) => (
        <label key={option.value} className="relative" title={option.title}>
          <input
            type="radio"
            id={index === 0 ? id : undefined}
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span
            className={cn(
              'block h-7 cursor-pointer rounded px-2.5 text-xs leading-7 whitespace-nowrap text-gray-600 transition-colors',
              'hover:bg-gray-100',
              'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary-600',
              'peer-disabled:cursor-not-allowed peer-disabled:text-gray-300 peer-disabled:hover:bg-transparent',
              checkedTones[option.tone ?? 'neutral'],
            )}
          >
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
