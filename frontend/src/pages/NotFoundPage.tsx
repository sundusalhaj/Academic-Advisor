import { Link } from 'react-router'
import { buttonClasses } from '../components/ui'

export function NotFoundPage() {
  return (
    <main className="min-h-dvh border-t-4 border-primary-700 px-6 py-16 sm:px-16">
      <div className="max-w-lg">
        <p className="text-[13px] font-medium text-gray-500 tabular-nums">خطأ 404</p>
        <h1 className="mt-1 text-xl font-semibold text-gray-900">الصفحة غير موجودة</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
          تحقق من صحة الرابط، أو عد إلى الصفحة الرئيسية.
        </p>
        <Link to="/" className={buttonClasses({ className: 'mt-6' })}>
          الصفحة الرئيسية
        </Link>
      </div>
    </main>
  )
}
