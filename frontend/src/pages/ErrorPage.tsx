import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button } from '../components/ui'
import { NotFoundPage } from './NotFoundPage'

export function ErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  return (
    <main className="min-h-dvh border-t-4 border-primary-700 px-6 py-16 sm:px-16">
      <div className="max-w-lg">
        <h1 className="text-xl font-semibold text-gray-900">حدث خطأ غير متوقع</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
          تعذّر عرض هذه الصفحة. أعد تحميل الصفحة، وإذا تكررت المشكلة فراجع مسؤول النظام.
        </p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          إعادة تحميل الصفحة
        </Button>
      </div>
    </main>
  )
}
