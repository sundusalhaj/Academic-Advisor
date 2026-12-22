import type { Ref } from 'react'

export interface ErrorSummaryItem {
  fieldId: string
  message: string
}

interface ErrorSummaryProps {
  items: ErrorSummaryItem[]
  title?: string
  ref?: Ref<HTMLDivElement>
}

export function ErrorSummary({ items, title = 'تعذّر إرسال النموذج. يرجى تصحيح ما يلي:', ref }: ErrorSummaryProps) {
  if (items.length === 0) return null

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="error-summary-title"
      className="rounded-md border border-s-4 border-red-700 bg-red-50 px-4 py-3 text-[13px] text-red-950 focus:outline-2 focus:outline-offset-2 focus:outline-red-700"
    >
      <p id="error-summary-title" className="font-semibold">
        {title}
      </p>
      <ul className="mt-1.5 list-disc space-y-0.5 ps-5">
        {items.map((item) => (
          <li key={item.fieldId}>
            <a
              href={`#${item.fieldId}`}
              className="text-red-800 underline underline-offset-2 hover:text-red-950"
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(item.fieldId)?.focus()
              }}
            >
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
