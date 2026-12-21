import { Outlet } from 'react-router'
import { Logo } from '../components/Logo'

const highlights = [
  'اعرف المقررات المتاحة لك حسب المتطلبات السابقة',
  'احصل على توصيات وخطة دراسية ضمن ساعاتك المسموحة',
  'تابع مسارك المهني بخارطة مهارات ومصادر تعلّم',
]

/** Split layout for sign-in, registration and status pages. */
export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo inverted />
        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-3xl leading-snug font-bold">خطّط مسيرتك الجامعية بثقة</h2>
          <ul className="space-y-4">
            {highlights.map((text) => (
              <li key={text} className="flex gap-3 text-brand-50">
                <svg
                  viewBox="0 0 24 24"
                  className="mt-0.5 size-5 shrink-0 text-brand-200"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 12 5 5L20 7" />
                </svg>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-brand-200">مشروع جامعي: المرشد الأكاديمي التفاعلي</p>
        <div
          className="pointer-events-none absolute -bottom-32 -start-32 size-96 rounded-full bg-white/5"
          aria-hidden="true"
        />
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-lg">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
