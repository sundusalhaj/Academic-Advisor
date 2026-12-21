import { Link } from 'react-router'
import { buttonClasses } from '../components/ui'

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-bold text-brand-600">404</p>
      <h1 className="text-2xl font-bold text-slate-900">الصفحة غير موجودة</h1>
      <p className="text-slate-600">ربما تم نقل الصفحة أو أن الرابط غير صحيح.</p>
      <Link
        to="/"
        className={buttonClasses({ className: 'mt-2' })}
      >
        العودة إلى الرئيسية
      </Link>
    </main>
  )
}
