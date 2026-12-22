import { NETWORK_ERROR_MESSAGE } from '../api/errors'
import { Alert, Button } from './ui'

interface FullPageErrorProps {
  message?: string
  onRetry: () => void
  onSignOut?: () => void
}

export function FullPageError({ message = NETWORK_ERROR_MESSAGE, onRetry, onSignOut }: FullPageErrorProps) {
  return (
    <main className="min-h-dvh border-t-4 border-primary-700 px-6 py-16 sm:px-16">
      <div className="max-w-lg space-y-4">
        <h1 className="text-xl font-semibold text-gray-900">تعذّر تحميل بيانات الجلسة</h1>
        <Alert variant="error">{message}</Alert>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onRetry}>إعادة المحاولة</Button>
          {onSignOut && (
            <Button variant="secondary" onClick={onSignOut}>
              تسجيل الخروج
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}
