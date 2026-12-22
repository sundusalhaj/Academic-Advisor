import { Outlet } from 'react-router'

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="bg-primary-700 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[360px] lg:shrink-0 lg:flex-col lg:justify-between">
        <div className="px-5 py-4 lg:px-10 lg:pt-14">
          <p className="text-base font-semibold lg:text-xl">المرشد الأكاديمي التفاعلي</p>
          <p className="mt-0.5 text-[13px] text-primary-100 lg:mt-1 lg:text-sm">جامعة الشام الخاصة</p>
          <div className="mt-6 hidden h-px w-16 bg-accent-500 lg:block" aria-hidden="true" />
          <p className="mt-6 hidden max-w-xs text-[13px] leading-relaxed text-primary-100 lg:block">
            نظام لتخطيط المسار الدراسي وفق المتطلبات السابقة، مع توصيات بالمقررات وخطط فصلية
            ومسارات مهنية.
          </p>
        </div>
        <div className="h-0.5 bg-accent-500 lg:hidden" aria-hidden="true" />
        <p className="hidden px-10 pb-8 text-xs text-primary-200 lg:block">
          للاستفسار حول الحسابات يرجى مراجعة شؤون الطلاب.
        </p>
      </aside>

      <main className="flex-1 px-4 py-8 sm:px-8 lg:px-16 lg:py-14">
        <Outlet />
      </main>
    </div>
  )
}
