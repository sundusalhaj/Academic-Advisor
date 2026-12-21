import { useMutation } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { register } from '../../api/auth'
import { parseApiError } from '../../api/errors'
import type { RegisterPayload } from '../../api/types'
import { Alert, Button, Card, FieldError, Input, Label, Select } from '../../components/ui'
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

  const baseId = useId()
  const idFor = (field: RegisterField) => `${baseId}-${field}`
  const errorIdFor = (field: RegisterField) => `${baseId}-${field}-error`

  // Release the preview object URL when leaving the page.
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  const mutation = useMutation({
    mutationFn: (payload: RegisterPayload) => register(payload),
    onSuccess: (response) => {
      const state: PendingState = { message: response.message, variant: 'success' }
      navigate('/pending', { replace: true, state })
    },
    onError: (error) => {
      const apiError = parseApiError(error)
      const fieldErrors: RegisterErrors = {}
      const unknownFieldMessages: string[] = []
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        if ((REGISTER_FIELDS as string[]).includes(field)) fieldErrors[field as RegisterField] = message
        else unknownFieldMessages.push(message)
      }
      setErrors(fieldErrors)
      const hasKnownFieldErrors = Object.keys(fieldErrors).length > 0
      setGeneralError(
        unknownFieldMessages.length > 0
          ? unknownFieldMessages.join(' ')
          : hasKnownFieldErrors
            ? null
            : apiError.message,
      )
      focusFirstError(fieldErrors)
    },
  })

  function focusFirstError(fieldErrors: RegisterErrors) {
    const first = REGISTER_FIELDS.find((field) => fieldErrors[field])
    if (first) document.getElementById(idFor(first))?.focus()
  }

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
      focusFirstError(clientErrors)
      return
    }
    mutation.mutate(toRegisterPayload(values))
  }

  const fieldProps = (field: TextField) => ({
    id: idFor(field),
    name: field,
    value: values[field],
    invalid: Boolean(errors[field]),
    'aria-describedby': errorIdFor(field),
  })

  const card = values.student_card_image

  return (
    <Card>
      <h1 className="text-2xl font-bold text-slate-900">إنشاء حساب طالب</h1>
      <p className="mt-2 text-slate-600">
        سيراجع مدير النظام طلبك ويتحقق من بطاقتك الجامعية قبل تفعيل الحساب.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
        {generalError && <Alert variant="error">{generalError}</Alert>}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor={idFor('university_id')} required>
              الرقم الجامعي
            </Label>
            <Input
              {...fieldProps('university_id')}
              dir="ltr"
              className="text-end"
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
        </div>

        <div>
          <Label htmlFor={idFor('full_name')} required>
            الاسم الكامل
          </Label>
          <Input
            {...fieldProps('full_name')}
            autoComplete="name"
            maxLength={REGISTER_RULES.fullNameMax}
            onChange={(e) => updateText('full_name', e.target.value)}
            required
          />
          <FieldError id={errorIdFor('full_name')} message={errors.full_name} />
        </div>

        <div>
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

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor={idFor('password')} required>
              كلمة المرور
            </Label>
            <Input
              {...fieldProps('password')}
              type="password"
              autoComplete="new-password"
              onChange={(e) => updateText('password', e.target.value)}
              aria-describedby={`${baseId}-password-hint ${errorIdFor('password')}`}
              required
            />
            <p id={`${baseId}-password-hint`} className="mt-1.5 text-xs text-slate-500">
              {REGISTER_RULES.passwordMin} أحرف على الأقل.
            </p>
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

        <div>
          <Label htmlFor={idFor('student_card_image')} required>
            صورة البطاقة الجامعية
          </Label>
          <p id={`${baseId}-card-hint`} className="mb-2 text-xs text-slate-500">
            صورة واضحة بصيغة JPG أو PNG، بحجم لا يتجاوز 4 ميغابايت.
          </p>
          <input
            ref={fileInputRef}
            id={idFor('student_card_image')}
            name="student_card_image"
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={handleCardChange}
            aria-invalid={Boolean(errors.student_card_image) || undefined}
            aria-describedby={`${baseId}-card-hint ${errorIdFor('student_card_image')}`}
            required
            className={cn(
              'block w-full cursor-pointer rounded-lg border border-dashed bg-slate-50 p-2 text-sm text-slate-600',
              'file:me-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100',
              'focus:outline-none focus-visible:ring-2',
              errors.student_card_image
                ? 'border-red-400 focus-visible:ring-red-200'
                : 'border-slate-300 focus-visible:ring-brand-200',
            )}
          />
          <FieldError id={errorIdFor('student_card_image')} message={errors.student_card_image} />

          {card && (
            <div className="mt-3 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="معاينة صورة البطاقة الجامعية"
                  className="h-20 w-32 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-32 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">
                  لا توجد معاينة
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800" dir="ltr">
                  {card.name}
                </p>
                <p className="text-xs text-slate-500">{formatFileSize(card.size)}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={removeCard}>
                إزالة
              </Button>
            </div>
          )}
        </div>

        <Button type="submit" size="lg" fullWidth loading={mutation.isPending}>
          {mutation.isPending ? 'جارٍ إرسال الطلب…' : 'إرسال طلب إنشاء الحساب'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        لديك حساب بالفعل؟{' '}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          سجّل الدخول
        </Link>
      </p>
    </Card>
  )
}
