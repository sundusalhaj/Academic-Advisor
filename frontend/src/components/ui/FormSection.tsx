import { useId, type ReactNode } from 'react'

interface FormSectionProps {
  title: string
  description?: ReactNode
  children: ReactNode
}

export function FormSection({ title, description, children }: FormSectionProps) {
  const headingId = useId()
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="grid gap-4 border-t border-gray-200 px-5 py-5 first:border-t-0 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6"
    >
      <div>
        <h2 id={headingId} className="text-sm font-semibold text-gray-900">
          {title}
        </h2>
        {description && <p className="mt-1 text-xs leading-relaxed text-gray-500">{description}</p>}
      </div>
      <div>{children}</div>
    </div>
  )
}
