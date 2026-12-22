import { Spinner } from './ui'

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center gap-2 text-[13px] text-gray-600">
      <Spinner className="text-primary-700" label="" />
      جارٍ التحميل…
    </div>
  )
}
