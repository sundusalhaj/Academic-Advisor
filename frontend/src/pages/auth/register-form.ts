import type { RegisterPayload } from '../../api/types'

/** Mirrors the backend rules of `POST /auth/register`. */
export const REGISTER_RULES = {
  universityIdMax: 20,
  fullNameMax: 100,
  passwordMin: 8,
  academicYears: [1, 2, 3, 4, 5],
  cardMaxBytes: 4 * 1024 * 1024,
  cardMimeTypes: ['image/jpeg', 'image/png'],
  cardExtensions: /\.(jpe?g|png)$/i,
} as const

export interface RegisterFormValues {
  university_id: string
  full_name: string
  /** Select value: '' until chosen. */
  academic_year: string
  password: string
  password_confirmation: string
  email: string
  student_card_image: File | null
}

export type RegisterField = keyof RegisterFormValues
export type RegisterErrors = Partial<Record<RegisterField, string>>

/** Display order, used to focus the first invalid field. */
export const REGISTER_FIELDS: RegisterField[] = [
  'university_id',
  'full_name',
  'academic_year',
  'email',
  'password',
  'password_confirmation',
  'student_card_image',
]

export const emptyRegisterValues: RegisterFormValues = {
  university_id: '',
  full_name: '',
  academic_year: '',
  password: '',
  password_confirmation: '',
  email: '',
  student_card_image: null,
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isAcceptedCardType(file: File): boolean {
  if (file.type) return (REGISTER_RULES.cardMimeTypes as readonly string[]).includes(file.type)
  return REGISTER_RULES.cardExtensions.test(file.name)
}

/** Returns an error for the card image, or `undefined` when it is valid. */
export function validateCardImage(file: File | null): string | undefined {
  if (!file) return 'أرفق صورة البطاقة الجامعية.'
  if (!isAcceptedCardType(file)) return 'يجب أن تكون الصورة بصيغة JPG أو PNG.'
  if (file.size > REGISTER_RULES.cardMaxBytes) return 'يجب ألا يتجاوز حجم الصورة 4 ميغابايت.'
  return undefined
}

export function validateRegister(values: RegisterFormValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const universityId = values.university_id.trim()
  const fullName = values.full_name.trim()
  const email = values.email.trim()
  const year = Number(values.academic_year)

  if (!universityId) errors.university_id = 'أدخل الرقم الجامعي.'
  else if (universityId.length > REGISTER_RULES.universityIdMax)
    errors.university_id = `يجب ألا يتجاوز الرقم الجامعي ${REGISTER_RULES.universityIdMax} حرفاً.`

  if (!fullName) errors.full_name = 'أدخل الاسم الكامل.'
  else if (fullName.length > REGISTER_RULES.fullNameMax)
    errors.full_name = `يجب ألا يتجاوز الاسم ${REGISTER_RULES.fullNameMax} حرفاً.`

  if (!values.academic_year) errors.academic_year = 'اختر السنة الدراسية.'
  else if (!(REGISTER_RULES.academicYears as readonly number[]).includes(year))
    errors.academic_year = 'السنة الدراسية يجب أن تكون بين 1 و5.'

  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'أدخل بريداً إلكترونياً صحيحاً.'

  if (!values.password) errors.password = 'أدخل كلمة المرور.'
  else if (values.password.length < REGISTER_RULES.passwordMin)
    errors.password = `يجب أن تتكون كلمة المرور من ${REGISTER_RULES.passwordMin} أحرف على الأقل.`

  if (!values.password_confirmation) errors.password_confirmation = 'أعد إدخال كلمة المرور.'
  else if (values.password_confirmation !== values.password)
    errors.password_confirmation = 'كلمتا المرور غير متطابقتين.'

  const cardError = validateCardImage(values.student_card_image)
  if (cardError) errors.student_card_image = cardError

  return errors
}

/** Converts valid form values into the API payload. */
export function toRegisterPayload(values: RegisterFormValues): RegisterPayload {
  if (!values.student_card_image) throw new Error('student_card_image is required')
  const email = values.email.trim()
  return {
    university_id: values.university_id.trim(),
    full_name: values.full_name.trim(),
    academic_year: Number(values.academic_year),
    password: values.password,
    password_confirmation: values.password_confirmation,
    ...(email ? { email } : {}),
    student_card_image: values.student_card_image,
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`
}
