import { Link, useLocation } from 'react-router'
import { Alert, buttonClasses, Card } from '../../components/ui'

/** Optional router state: the server message that led here. */
export interface PendingState {
  message?: string
  /** `success` after registering, `info` when a pending account tried to sign in. */
  variant?: 'success' | 'info'
}

export function PendingPage() {
  const location = useLocation()
  const state = (location.state ?? {}) as PendingState

  return (
    <Card className="text-center">
      <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <svg
          viewBox="0 0 24 24"
          className="size-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      </div>

      <h1 className="text-2xl font-bold text-slate-900">حسابك بانتظار الموافقة</h1>

      {state.message && (
        <Alert variant={state.variant ?? 'info'} className="mt-5 text-start">
          {state.message}
        </Alert>
      )}

      <div className="mt-5 space-y-3 leading-relaxed text-slate-600">
        <p>
          يراجع مدير النظام طلبات إنشاء الحسابات ويتحقق من صورة البطاقة الجامعية قبل تفعيل
          الحساب.
        </p>
        <p>
          بعد الموافقة على طلبك يمكنك تسجيل الدخول باستخدام رقمك الجامعي وكلمة المرور التي
          اخترتها.
        </p>
      </div>

      <Link
        to="/login"
        className={buttonClasses({ className: 'mt-8' })}
      >
        العودة إلى تسجيل الدخول
      </Link>
    </Card>
  )
}
