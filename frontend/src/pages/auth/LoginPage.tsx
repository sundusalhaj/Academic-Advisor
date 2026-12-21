import { useMutation } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { parseApiError, type ApiError } from '../../api/errors'
import type { LoginPayload } from '../../api/types'
import { useAuth } from '../../auth/auth-context'
import { homePathFor, isPathAllowedFor } from '../../auth/home'
import { Alert, Button, Card, FieldError, Input, Label } from '../../components/ui'
import type { PendingState } from './PendingPage'

type Field = keyof LoginPayload
type FieldErrors = Partial<Record<Field, string>>

function validate(values: LoginPayload): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.login.trim()) errors.login = 'أدخل الرقم الجامعي أو البريد الإلكتروني.'
  if (!values.password) errors.password = 'أدخل كلمة المرور.'
  return errors
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [values, setValues] = useState<LoginPayload>({ login: '', password: '' })
  const [clientErrors, setClientErrors] = useState<FieldErrors>({})

  const mutation = useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: (user) => {
      const target = from && isPathAllowedFor(user.role, from) ? from : homePathFor(user.role)
      navigate(target, { replace: true })
    },
    onError: (error) => {
      const apiError = parseApiError(error)
      if (apiError.status === 403 && apiError.code === 'account_pending') {
        const state: PendingState = { message: apiError.message, variant: 'info' }
        navigate('/pending', { state })
      }
    },
  })

  const serverError: ApiError | null = mutation.isError ? parseApiError(mutation.error) : null
  const isRejected = serverError?.code === 'account_rejected'
  const fieldErrors: FieldErrors = {
    login: clientErrors.login ?? serverError?.fieldErrors.login,
    password: clientErrors.password ?? serverError?.fieldErrors.password,
  }
  const hasFieldErrors = Boolean(fieldErrors.login || fieldErrors.password)
  const showGeneralError =
    serverError !== null && !isRejected && serverError.code !== 'account_pending' && !hasFieldErrors

  const ids = {
    login: useId(),
    loginError: useId(),
    password: useId(),
    passwordError: useId(),
  }

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }))
    setClientErrors((e) => ({ ...e, [field]: undefined }))
    if (mutation.isError) mutation.reset()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validate(values)
    setClientErrors(errors)
    if (Object.keys(errors).length > 0) return
    mutation.mutate({ login: values.login.trim(), password: values.password })
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold text-slate-900">تسجيل الدخول</h1>
      <p className="mt-2 text-slate-600">أهلاً بعودتك! سجّل الدخول لمتابعة خطتك الدراسية.</p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
        {isRejected && (
          <Alert variant="error" title="تم رفض طلب إنشاء الحساب">
            {serverError.message}
          </Alert>
        )}
        {showGeneralError && <Alert variant="error">{serverError.message}</Alert>}

        <div>
          <Label htmlFor={ids.login}>الرقم الجامعي أو البريد الإلكتروني</Label>
          <Input
            id={ids.login}
            name="login"
            autoComplete="username"
            dir="auto"
            autoFocus
            value={values.login}
            onChange={(e) => update('login', e.target.value)}
            invalid={Boolean(fieldErrors.login)}
            aria-describedby={ids.loginError}
            required
          />
          <FieldError id={ids.loginError} message={fieldErrors.login} />
        </div>

        <div>
          <Label htmlFor={ids.password}>كلمة المرور</Label>
          <Input
            id={ids.password}
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={(e) => update('password', e.target.value)}
            invalid={Boolean(fieldErrors.password)}
            aria-describedby={ids.passwordError}
            required
          />
          <FieldError id={ids.passwordError} message={fieldErrors.password} />
        </div>

        <Button type="submit" size="lg" fullWidth loading={mutation.isPending}>
          {mutation.isPending ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        طالب جديد؟{' '}
        <Link to="/register" className="font-medium text-brand-700 hover:underline">
          أنشئ حساباً
        </Link>
      </p>
    </Card>
  )
}
