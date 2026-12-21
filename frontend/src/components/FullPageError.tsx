import { NETWORK_ERROR_MESSAGE } from '../api/errors'
import { Alert, Button, Card } from './ui'

interface FullPageErrorProps {
  message?: string
  onRetry: () => void
  onSignOut?: () => void
}

export function FullPageError({ message = NETWORK_ERROR_MESSAGE, onRetry, onSignOut }: FullPageErrorProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md space-y-5">
        <Alert variant="error" title="تعذّر تحميل بياناتك">
          {message}
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onRetry}>إعادة المحاولة</Button>
          {onSignOut && (
            <Button variant="secondary" onClick={onSignOut}>
              تسجيل الخروج
            </Button>
          )}
        </div>
      </Card>
    </main>
  )
}
