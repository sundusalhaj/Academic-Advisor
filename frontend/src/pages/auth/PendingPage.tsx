import { Check, Clock } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Alert, Badge, buttonClasses, Card, CardBody, CardFooter, CardHeader } from '../../components/ui'
import { cn } from '../../lib/cn'

export interface PendingState {
  message?: string
  variant?: 'success' | 'info'
}

const steps = [
  { label: 'استلام طلب إنشاء الحساب', done: true },
  { label: 'مراجعة البيانات وصورة البطاقة الجامعية من قبل الإدارة', done: false },
  { label: 'تفعيل الحساب وإتاحة تسجيل الدخول', done: false },
]

export function PendingPage() {
  const location = useLocation()
  const state = (location.state ?? {}) as PendingState

  return (
    <div className="max-w-xl">
      <h1 className="text-xl font-semibold text-gray-900">بانتظار موافقة الإدارة</h1>
      <p className="mt-1 text-[13px] text-gray-600">
        لا يمكن تسجيل الدخول قبل موافقة الإدارة على طلب إنشاء الحساب.
      </p>

      {state.message && (
        <Alert variant={state.variant ?? 'info'} className="mt-6">
          {state.message}
        </Alert>
      )}

      <Card className="mt-6">
        <CardHeader
          title="حالة الطلب"
          actions={<Badge variant="warning">قيد المراجعة</Badge>}
        />
        <CardBody>
          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step.label} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-px flex size-5 shrink-0 items-center justify-center rounded border',
                    step.done
                      ? 'border-primary-700 bg-primary-700 text-white'
                      : 'border-gray-300 bg-white text-gray-500',
                  )}
                  aria-hidden="true"
                >
                  {step.done ? <Check className="size-3.5" /> : index === 1 ? <Clock className="size-3" /> : null}
                </span>
                <span className={cn('text-[13px]', step.done ? 'text-gray-900' : 'text-gray-600')}>
                  {step.label}
                  <span className="sr-only">{step.done ? ' (مكتمل)' : ' (لم يكتمل بعد)'}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-gray-200 pt-3 text-[13px] leading-relaxed text-gray-600">
            بعد الموافقة سجّل الدخول برقمك الجامعي وكلمة المرور التي اخترتها عند التسجيل.
          </p>
        </CardBody>
        <CardFooter>
          <Link to="/login" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            العودة إلى تسجيل الدخول
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
