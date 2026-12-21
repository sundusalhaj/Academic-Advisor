import { Link } from 'react-router'
import { Card } from '../../components/ui'

export function LoginPage() {
  return (
    <Card>
      <h1 className="text-2xl font-bold text-slate-900">تسجيل الدخول</h1>
      <p className="mt-2 text-slate-600">نموذج تسجيل الدخول قيد الإنشاء.</p>
      <p className="mt-6 text-sm text-slate-600">
        ليس لديك حساب؟{' '}
        <Link to="/register" className="font-medium text-brand-700 hover:underline">
          أنشئ حساباً جديداً
        </Link>
      </p>
    </Card>
  )
}
