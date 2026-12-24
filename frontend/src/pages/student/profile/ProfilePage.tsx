import { useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { User } from '../../../api/types'
import { QueryError } from '../../../components/QueryError'
import {
  Alert,
  Button,
  Card,
  CardFooter,
  ErrorSummary,
  FieldError,
  FormSection,
  HelpText,
  Input,
  Label,
  Select,
  Skeleton,
  type ErrorSummaryItem,
} from '../../../components/ui'
import { formatAcademicYear } from '../../../lib/format'
import { useCareerPaths } from '../../../queries/career-paths'
import { useSpecializations } from '../../../queries/catalog'
import { useProfile, useUpdateProfile } from '../../../queries/student'
import {
  isProfileDirty,
  PROFILE_FIELDS,
  PROFILE_RULES,
  profileValuesFrom,
  toProfilePayload,
  validateProfile,
  type ProfileErrors,
  type ProfileField,
} from './profile-form'

export function ProfilePage() {
  const profile = useProfile()

  if (profile.isError) {
    return (
      <Card>
        <QueryError
          error={profile.error}
          onRetry={() => void profile.refetch()}
          retrying={profile.isFetching}
          title="تعذّر تحميل الملف الأكاديمي"
        />
      </Card>
    )
  }

  if (!profile.data) return <FormSkeleton />
  return <ProfileForm user={profile.data} />
}

function ProfileForm({ user }: { user: User }) {
  const [initial, setInitial] = useState(() => profileValuesFrom(user))
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const summaryRef = useRef<HTMLDivElement>(null)
  const specializations = useSpecializations()
  const careerPaths = useCareerPaths()
  const mutation = useUpdateProfile()

  const baseId = useId()
  const idFor = (field: ProfileField | 'university_id') => `${baseId}-${field}`
  const errorIdFor = (field: ProfileField) => `${baseId}-${field}-error`
  const hintIdFor = (field: ProfileField | 'university_id') => `${baseId}-${field}-hint`

  const context = {
    gpaRequired: user.profile?.gpa != null,
    specializationRequired: user.profile?.specialization != null,
  }
  const dirty = isProfileDirty(values, initial)
  const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus())

  function update(field: ProfileField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setSaved(false)
  }

  function reset() {
    setValues(initial)
    setErrors({})
    setGeneralError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError(null)
    setSaved(false)
    const clientErrors = validateProfile(values, context)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) {
      focusSummary()
      return
    }

    mutation.mutate(toProfilePayload(values), {
      onSuccess: (updated) => {
        const next = profileValuesFrom(updated)
        setInitial(next)
        setValues(next)
        setSaved(true)
      },
      onError: (error) => {
        const apiError = parseApiError(error)
        const fieldErrors: ProfileErrors = {}
        const otherMessages: string[] = []
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          if ((PROFILE_FIELDS as string[]).includes(field)) fieldErrors[field as ProfileField] = message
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
  }

  const summaryItems: ErrorSummaryItem[] = PROFILE_FIELDS.flatMap((field) => {
    const message = errors[field]
    return message ? [{ fieldId: idFor(field), message }] : []
  })

  const fieldProps = (field: ProfileField, withHint = false) => ({
    id: idFor(field),
    name: field,
    value: values[field],
    invalid: Boolean(errors[field]),
    'aria-describedby': withHint ? `${hintIdFor(field)} ${errorIdFor(field)}` : errorIdFor(field),
  })

  const specializationChanged =
    context.specializationRequired && values.specialization_id !== initial.specialization_id

  return (
    <form className="max-w-3xl space-y-4" onSubmit={handleSubmit} noValidate>
      <ErrorSummary ref={summaryRef} items={summaryItems} />
      {generalError && <Alert variant="error">{generalError}</Alert>}
      {saved && !dirty && (
        <Alert variant="success" title="تم حفظ التغييرات">
          حُدّثت بيانات ملفك الأكاديمي.
        </Alert>
      )}

      <Card>
        <FormSection title="البيانات الشخصية" description="كما تظهر في سجلات الجامعة.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor={idFor('full_name')} required>
                الاسم الكامل
              </Label>
              <Input
                {...fieldProps('full_name')}
                autoComplete="name"
                maxLength={PROFILE_RULES.fullNameMax}
                onChange={(event) => update('full_name', event.target.value)}
                required
              />
              <FieldError id={errorIdFor('full_name')} message={errors.full_name} />
            </div>

            <div>
              <Label htmlFor={idFor('university_id')}>الرقم الجامعي</Label>
              <Input
                id={idFor('university_id')}
                value={user.profile?.university_id ?? ''}
                readOnly
                dir="ltr"
                className="bg-gray-50 text-end text-gray-700 tabular-nums"
                aria-describedby={hintIdFor('university_id')}
              />
              <HelpText id={hintIdFor('university_id')}>لا يمكن تعديله. راجع شؤون الطلاب لتصحيحه.</HelpText>
            </div>

            <div>
              <Label htmlFor={idFor('academic_year')} required>
                السنة الدراسية
              </Label>
              <Select
                {...fieldProps('academic_year')}
                onChange={(event) => update('academic_year', event.target.value)}
                required
              >
                {PROFILE_RULES.academicYears.map((year) => (
                  <option key={year} value={year}>
                    {formatAcademicYear(year)}
                  </option>
                ))}
              </Select>
              <FieldError id={errorIdFor('academic_year')} message={errors.academic_year} />
            </div>
          </div>
        </FormSection>

        <FormSection
          title="البيانات الأكاديمية"
          description="يُستخدم المعدل لتحديد الحد الأعلى للساعات، والاختصاص لتحديد المقررات المقترحة."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor={idFor('gpa')} required={context.gpaRequired}>
                المعدل التراكمي
              </Label>
              <Input
                {...fieldProps('gpa', true)}
                inputMode="decimal"
                dir="ltr"
                placeholder="0.00"
                className="text-end tabular-nums"
                onChange={(event) => update('gpa', event.target.value)}
              />
              <HelpText id={hintIdFor('gpa')}>المعدل التراكمي من 4.00، بمنزلتين عشريتين.</HelpText>
              <FieldError id={errorIdFor('gpa')} message={errors.gpa} />
            </div>

            <div>
              <Label htmlFor={idFor('specialization_id')} required={context.specializationRequired}>
                الاختصاص
              </Label>
              <Select
                {...fieldProps('specialization_id', true)}
                disabled={!specializations.data}
                onChange={(event) => update('specialization_id', event.target.value)}
              >
                {!specializations.data ? (
                  <option value={values.specialization_id}>
                    {specializations.isError ? 'تعذّر تحميل الاختصاصات' : 'جارٍ التحميل…'}
                  </option>
                ) : (
                  <>
                    {!context.specializationRequired && <option value="">اختر الاختصاص</option>}
                    {specializations.data.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </>
                )}
              </Select>
              <HelpText id={hintIdFor('specialization_id')}>
                {specializations.isError ? (
                  <button
                    type="button"
                    className="font-medium text-primary-700 underline underline-offset-2"
                    onClick={() => void specializations.refetch()}
                  >
                    إعادة تحميل قائمة الاختصاصات
                  </button>
                ) : specializationChanged ? (
                  'سيتغير بذلك جدول المقررات في «المقررات المنجزة» والمقررات المقترحة لك.'
                ) : (
                  'يحدد مقررات الفصلين التاسع والعاشر في خطتك.'
                )}
              </HelpText>
              <FieldError id={errorIdFor('specialization_id')} message={errors.specialization_id} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor={idFor('career_path_id')} optional>
                المسار المهني
              </Label>
              <Select
                {...fieldProps('career_path_id', true)}
                disabled={!careerPaths.data}
                onChange={(event) => update('career_path_id', event.target.value)}
              >
                {!careerPaths.data ? (
                  <option value={values.career_path_id}>
                    {careerPaths.isError ? 'تعذّر تحميل المسارات المهنية' : 'جارٍ التحميل…'}
                  </option>
                ) : (
                  <>
                    <option value="">بلا مسار مهني</option>
                    {careerPaths.data.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </>
                )}
              </Select>
              <HelpText id={hintIdFor('career_path_id')}>
                {careerPaths.isError ? (
                  <button
                    type="button"
                    className="font-medium text-primary-700 underline underline-offset-2"
                    onClick={() => void careerPaths.refetch()}
                  >
                    إعادة تحميل قائمة المسارات المهنية
                  </button>
                ) : (
                  <>
                    يقدّم المقررات الأكثر ارتباطاً به ضمن الفصل نفسه في المقررات التالية.{' '}
                    <Link to="/career-paths" className="font-medium text-primary-700 hover:underline">
                      تصفّح المسارات المهنية
                    </Link>
                  </>
                )}
              </HelpText>
              <FieldError id={errorIdFor('career_path_id')} message={errors.career_path_id} />
            </div>
          </div>
        </FormSection>

        <CardFooter className="justify-end">
          <Button variant="ghost" onClick={reset} disabled={!dirty || mutation.isPending}>
            تراجع
          </Button>
          <Button type="submit" loading={mutation.isPending} disabled={!dirty}>
            {mutation.isPending ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}

function FormSkeleton() {
  return (
    <Card className="max-w-3xl" aria-busy="true" aria-label="جارٍ تحميل الملف الأكاديمي">
      {[0, 1].map((key) => (
        <div key={key} className="grid gap-6 border-t border-gray-200 px-5 py-5 first:border-t-0 md:grid-cols-[180px_minmax(0,1fr)]">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-9 sm:col-span-2" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        </div>
      ))}
    </Card>
  )
}
