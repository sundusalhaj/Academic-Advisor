import { Link } from 'react-router'
import { Card } from '../../components/ui'

export function RegisterPage() {
  return (
    <Card>
      <h1 className="text-2xl font-bold text-slate-900">إنشاء حساب طالب</h1>
      <p className="mt-2 text-slate-600">نموذج التسجيل قيد الإنشاء.</p>
      <p className="mt-6 text-sm text-slate-600">
        لديك حساب بالفعل؟{' '}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          سجّل الدخول
        </Link>
      </p>
    </Card>
  )
}
