import { useMutation } from '@tanstack/react-query'
import { FileImage, Trash2 } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, useNavigate } from 'react-router'
import { register } from '../../api/auth'
import { parseApiError } from '../../api/errors'
import type { RegisterPayload } from '../../api/types'
import {
  Alert,
  Button,
  Card,
  CardFooter,
  ErrorSummary,
  FieldError,
  HelpText,
  Input,
  Label,
  Select,
  type ErrorSummaryItem,
} from '../../components/ui'
import { cn } from '../../lib/cn'
import type { PendingState } from './PendingPage'
import {
  emptyRegisterValues,
  formatFileSize,
  isAcceptedCardType,
  REGISTER_FIELDS,
  REGISTER_RULES,
  toRegisterPayload,
  validateCardImage,
  validateRegister,
  type RegisterErrors,
  type RegisterField,
  type RegisterFormValues,
} from './register-form'

const yearLabels = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة']

type TextField = Exclude<RegisterField, 'student_card_image'>

export function RegisterPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<RegisterFormValues>(emptyRegisterValues)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewRef = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)

  const baseId = useId()
  const idFor = (field: RegisterField) => `${baseId}-${field}`
  const errorIdFor = (field: RegisterField) => `${baseId}-${field}-error`
  const hintIdFor = (field: RegisterField) => `${baseId}-${field}-hint`

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus())

  const mutation = useMutation({
    mutationFn: (payload: RegisterPayload) => register(payload),
    onSuccess: (response) => {
      const state: PendingState = { message: response.message, variant: 'success' }
      navigate('/pending', { replace: true, state })
    },
    onError: (error) => {
      const apiError = parseApiError(error)
      const fieldErrors: RegisterErrors = {}
      const otherMessages: string[] = []
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        if ((REGISTER_FIELDS as string[]).includes(field)) fieldErrors[field as RegisterField] = message
        else otherMessages.push(message)
      }
      setErrors(fieldErrors)
      const hasFieldErrors = Object.keys(fieldErrors).length > 0
      setGeneralError(
        otherMessages.length > 0 ? otherMessages.join(' ') : hasFieldErrors ? null : apiError.message,
      )
      if (hasFieldErrors) focusSummary()
    },
  })

  const summaryItems: ErrorSummaryItem[] = REGISTER_FIELDS.flatMap((field) => {
    const message = errors[field]
    return message ? [{ fieldId: idFor(field), message }] : []
  })

  function setFieldError(field: RegisterField, message: string | undefined) {
    setErrors((prev) => ({ ...prev, [field]: message }))
  }

  function updateText(field: TextField, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }))
    setFieldError(field, undefined)
  }

  function setCard(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    const url = file && isAcceptedCardType(file) ? URL.createObjectURL(file) : null
    previewRef.current = url
    setPreviewUrl(url)
    setValues((prev) => ({ ...prev, student_card_image: file }))
  }

  function handleCardChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    setCard(file)
    setFieldError('student_card_image', file ? validateCardImage(file) : undefined)
  }

  function removeCard() {
    setCard(null)
    setFieldError('student_card_image', undefined)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.focus()
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError(null)
    const clientErrors = validateRegister(values)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) {
      focusSummary()
      return
    }
    mutation.mutate(toRegisterPayload(values))
  }

  const describedBy = (field: RegisterField, withHint = false) =>
    withHint ? `${hintIdFor(field)} ${errorIdFor(field)}` : errorIdFor(field)

  const fieldProps = (field: TextField, withHint = false) => ({
    id: idFor(field),
    name: field,
    value: values[field],
    invalid: Boolean(errors[field]),
    'aria-describedby': describedBy(field, withHint),
  })

  const card = values.student_card_image

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold text-gray-900">إنشاء حساب طالب</h1>
      <p className="mt-1 text-[13px] text-gray-600">
        تُراجع الإدارة الطلب وتتحقق من البطاقة الجامعية قبل تفعيل الحساب. الحقول المعلّمة بـ
        <span className="text-red-700"> * </span>
        إلزامية.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <ErrorSummary ref={summaryRef} items={summaryItems} />
        {generalError && <Alert variant="error">{generalError}</Alert>}

        <Card>
          <Section
            title="البيانات الأكاديمية"
            description="كما تظهر في سجلات الجامعة وعلى البطاقة الجامعية."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor={idFor('university_id')} required>
                  الرقم الجامعي
                </Label>
                <Input
                  {...fieldProps('university_id')}
                  dir="ltr"
                  className="text-end tabular-nums"
                  autoComplete="username"
                  maxLength={REGISTER_RULES.universityIdMax}
                  onChange={(e) => updateText('university_id', e.target.value)}
                  required
                />
                <FieldError id={errorIdFor('university_id')} message={errors.university_id} />
              </div>

              <div>
                <Label htmlFor={idFor('academic_year')} required>
                  السنة الدراسية
                </Label>
                <Select
                  {...fieldProps('academic_year')}
                  onChange={(e) => updateText('academic_year', e.target.value)}
                  required
                >
                  <option value="">اختر السنة</option>
                  {REGISTER_RULES.academicYears.map((year, index) => (
                    <option key={year} value={year}>
                      السنة {yearLabels[index]}
                    </option>
                  ))}
                </Select>
                <FieldError id={errorIdFor('academic_year')} message={errors.academic_year} />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor={idFor('full_name')} required>
                  الاسم الكامل
                </Label>
                <Input
                  {...fieldProps('full_name', true)}
                  autoComplete="name"
                  maxLength={REGISTER_RULES.fullNameMax}
                  onChange={(e) => updateText('full_name', e.target.value)}
                  required
                />
                <HelpText id={hintIdFor('full_name')}>الاسم الرباعي باللغة العربية.</HelpText>
                <FieldError id={errorIdFor('full_name')} message={errors.full_name} />
              </div>
            </div>
          </Section>

          <Section title="بيانات الدخول" description="تُستخدم لتسجيل الدخول إلى النظام بعد تفعيل الحساب.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor={idFor('email')} optional>
                  البريد الإلكتروني
                </Label>
                <Input
                  {...fieldProps('email')}
                  type="email"
                  dir="ltr"
                  className="text-end"
                  autoComplete="email"
                  onChange={(e) => updateText('email', e.target.value)}
                />
                <FieldError id={errorIdFor('email')} message={errors.email} />
              </div>

              <div>
                <Label htmlFor={idFor('password')} required>
                  كلمة المرور
                </Label>
                <Input
                  {...fieldProps('password', true)}
                  type="password"
                  autoComplete="new-password"
                  onChange={(e) => updateText('password', e.target.value)}
                  required
                />
                <HelpText id={hintIdFor('password')}>
                  {REGISTER_RULES.passwordMin} أحرف على الأقل.
                </HelpText>
                <FieldError id={errorIdFor('password')} message={errors.password} />
              </div>

              <div>
                <Label htmlFor={idFor('password_confirmation')} required>
                  تأكيد كلمة المرور
                </Label>
                <Input
                  {...fieldProps('password_confirmation')}
                  type="password"
                  autoComplete="new-password"
                  onChange={(e) => updateText('password_confirmation', e.target.value)}
                  required
                />
                <FieldError
                  id={errorIdFor('password_confirmation')}
                  message={errors.password_confirmation}
                />
              </div>
            </div>
          </Section>

          <Section
            title="التحقق من الهوية"
            description="تُستخدم صورة البطاقة للتحقق من أنك طالب في الجامعة، ولا تظهر لبقية المستخدمين."
          >
            <Label htmlFor={idFor('student_card_image')} required>
              صورة البطاقة الجامعية
            </Label>
            <input
              ref={fileInputRef}
              id={idFor('student_card_image')}
              name="student_card_image"
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              onChange={handleCardChange}
              aria-invalid={Boolean(errors.student_card_image) || undefined}
              aria-describedby={describedBy('student_card_image', true)}
              required
              className={cn(
                'block w-full cursor-pointer rounded-md border bg-white text-[13px] text-gray-600',
                'file:me-3 file:h-9 file:cursor-pointer file:border-0 file:border-e file:border-gray-300 file:bg-gray-50 file:px-3 file:text-[13px] file:font-medium file:text-gray-800 hover:file:bg-gray-100',
                'focus:outline-none focus-visible:ring-1',
                errors.student_card_image
                  ? 'border-red-600 focus-visible:ring-red-700'
                  : 'border-gray-300 focus-visible:border-primary-600 focus-visible:ring-primary-600',
              )}
            />
            <HelpText id={hintIdFor('student_card_image')}>
              صيغة JPG أو PNG، بحجم لا يتجاوز 4 ميغابايت، وتكون البيانات مقروءة.
            </HelpText>
            <FieldError id={errorIdFor('student_card_image')} message={errors.student_card_image} />

            {card && (
              <div className="mt-3 flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-2.5">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="معاينة صورة البطاقة الجامعية"
                    className="h-16 w-24 shrink-0 rounded border border-gray-200 bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded border border-gray-200 bg-white text-gray-400">
                    <FileImage className="size-5" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-gray-900" dir="ltr">
                    {card.name}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums">{formatFileSize(card.size)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={removeCard}>
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  إزالة
                </Button>
              </div>
            )}
          </Section>

          <CardFooter className="justify-between">
            <p className="text-[13px] text-gray-600">
              لديك حساب؟{' '}
              <Link to="/login" className="font-medium text-primary-700 underline-offset-2 hover:underline">
                تسجيل الدخول
              </Link>
            </p>
            <Button type="submit" loading={mutation.isPending}>
              {mutation.isPending ? 'جارٍ إرسال الطلب…' : 'إرسال طلب إنشاء الحساب'}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="grid gap-4 border-t border-gray-200 px-5 py-5 first:border-t-0 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6"
    >
      <div>
        <h2 id={headingId} className="text-sm font-semibold text-gray-900">
          {title}
        </h2>
        {description && <p className="mt-1 text-xs leading-relaxed text-gray-500">{description}</p>}
      </div>
      <div>{children}</div>
    </div>
  )
}
