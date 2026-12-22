import { useMutation } from '@tanstack/react-query'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { parseApiError, type ApiError } from '../../api/errors'
import type { LoginPayload } from '../../api/types'
import { useAuth } from '../../auth/auth-context'
import { homePathFor, isPathAllowedFor } from '../../auth/home'
import {
  Alert,
  Button,
  Card,
  CardBody,
  ErrorSummary,
  FieldError,
  HelpText,
  Input,
  Label,
  type ErrorSummaryItem,
} from '../../components/ui'
import type { PendingState } from './PendingPage'

type Field = keyof LoginPayload
type FieldErrors = Partial<Record<Field, string>>

const FIELDS: Field[] = ['login', 'password']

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
  const summaryRef = useRef<HTMLDivElement>(null)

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
        return
      }
      if (Object.keys(apiError.fieldErrors).length > 0) {
        requestAnimationFrame(() => summaryRef.current?.focus())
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

  const baseId = useId()
  const idFor = (field: Field) => `${baseId}-${field}`
  const errorIdFor = (field: Field) => `${baseId}-${field}-error`

  const summaryItems: ErrorSummaryItem[] = FIELDS.flatMap((field) =>
    fieldErrors[field] ? [{ fieldId: idFor(field), message: fieldErrors[field] }] : [],
  )

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }))
    setClientErrors((e) => ({ ...e, [field]: undefined }))
    if (mutation.isError) mutation.reset()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validate(values)
    setClientErrors(errors)
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    mutation.mutate({ login: values.login.trim(), password: values.password })
  }

  return (
    <div className="max-w-md">
      <h1 className="text-xl font-semibold text-gray-900">تسجيل الدخول</h1>
      <p className="mt-1 text-[13px] text-gray-600">
        يدخل الطالب برقمه الجامعي، ويدخل مدير النظام ببريده الإلكتروني.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <ErrorSummary ref={summaryRef} items={summaryItems} />
        {isRejected && (
          <Alert variant="error" title="تم رفض طلب إنشاء الحساب">
            {serverError.message}
          </Alert>
        )}
        {showGeneralError && <Alert variant="error">{serverError.message}</Alert>}

        <Card>
          <CardBody className="space-y-4 py-5">
            <div>
              <Label htmlFor={idFor('login')}>الرقم الجامعي أو البريد الإلكتروني</Label>
              <Input
                id={idFor('login')}
                name="login"
                autoComplete="username"
                dir="auto"
                value={values.login}
                onChange={(e) => update('login', e.target.value)}
                invalid={Boolean(fieldErrors.login)}
                aria-describedby={errorIdFor('login')}
                required
              />
              <FieldError id={errorIdFor('login')} message={fieldErrors.login} />
            </div>

            <div>
              <Label htmlFor={idFor('password')}>كلمة المرور</Label>
              <Input
                id={idFor('password')}
                name="password"
                type="password"
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => update('password', e.target.value)}
                invalid={Boolean(fieldErrors.password)}
                aria-describedby={errorIdFor('password')}
                required
              />
              <FieldError id={errorIdFor('password')} message={fieldErrors.password} />
            </div>

            <Button type="submit" fullWidth loading={mutation.isPending}>
              {mutation.isPending ? 'جارٍ التحقق…' : 'تسجيل الدخول'}
            </Button>
          </CardBody>
        </Card>
      </form>

      <HelpText className="mt-4 text-[13px] text-gray-600">
        ليس لديك حساب؟{' '}
        <Link to="/register" className="font-medium text-primary-700 underline-offset-2 hover:underline">
          إنشاء حساب طالب
        </Link>
      </HelpText>
    </div>
  )
}
