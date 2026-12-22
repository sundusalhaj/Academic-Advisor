import { Upload, X } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
import { cn } from '../../lib/cn'
import { formatFileSize } from '../../lib/format'
import { buttonClasses } from './button-styles'

interface FilePickerProps {
  id: string
  name: string
  accept?: string
  file: File | null
  onChange: (file: File | null) => void
  invalid?: boolean
  required?: boolean
  describedBy?: string
}

export function FilePicker({
  id,
  name,
  accept,
  file,
  onChange,
  invalid = false,
  required,
  describedBy,
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const statusId = `${id}-status`

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.target.files?.[0] ?? null)
  }

  function clear() {
    onChange(null)
    if (inputRef.current) {
      inputRef.current.value = ''
      inputRef.current.focus()
    }
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-white p-1.5 transition-colors',
        'focus-within:ring-1',
        invalid
          ? 'border-red-600 focus-within:ring-red-700'
          : 'border-gray-300 focus-within:border-primary-600 focus-within:ring-primary-600',
      )}
    >
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept={accept}
        required={required}
        onChange={handleChange}
        aria-invalid={invalid || undefined}
        aria-describedby={cn(statusId, describedBy)}
        className="sr-only"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => inputRef.current?.click()}
        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
      >
        <Upload className="size-4" />
        اختيار ملف
      </button>

      <p id={statusId} className="flex min-w-0 flex-1 items-baseline gap-2 text-[13px]">
        {file ? (
          <>
            <span className="truncate font-medium text-gray-900" dir="ltr">
              {file.name}
            </span>
            <span className="shrink-0 text-xs text-gray-500 tabular-nums">
              {formatFileSize(file.size)}
            </span>
          </>
        ) : (
          <span className="text-gray-500">لم يتم اختيار ملف</span>
        )}
      </p>

      {file && (
        <button
          type="button"
          onClick={clear}
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
        >
          <X className="size-4" aria-hidden="true" />
          إزالة
          <span className="sr-only"> الملف {file.name}</span>
        </button>
      )}
    </div>
  )
}
