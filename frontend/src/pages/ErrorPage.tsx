import { isRouteErrorResponse, useRouteError } from 'react-router'
import { buttonClasses } from '../components/ui'
import { NotFoundPage } from './NotFoundPage'

/** Fallback for unexpected errors thrown while rendering a route. */
export function ErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold text-slate-900">حدث خطأ غير متوقع</h1>
      <p className="text-slate-600">نعتذر عن ذلك. حاول تحديث الصفحة.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={buttonClasses({ className: 'mt-2' })}
      >
        تحديث الصفحة
      </button>
    </main>
  )
}
