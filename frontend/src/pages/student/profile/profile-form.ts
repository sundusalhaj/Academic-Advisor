import type { UpdateProfilePayload, User } from '../../../api/types'
import { normalizeDigits } from '../../../lib/digits'

export const PROFILE_RULES = {
  fullNameMax: 100,
  academicYears: [1, 2, 3, 4, 5],
  gpaMin: 0,
  gpaMax: 4,
  gpaDecimals: 2,
} as const

export interface ProfileFormValues {
  full_name: string
  academic_year: string
  gpa: string
  specialization_id: string
  career_path_id: string
}

export type ProfileField = keyof ProfileFormValues
export type ProfileErrors = Partial<Record<ProfileField, string>>

export const PROFILE_FIELDS: ProfileField[] = ['full_name', 'academic_year', 'gpa', 'specialization_id', 'career_path_id']

export function profileValuesFrom(user: User): ProfileFormValues {
  const profile = user.profile
  return {
    full_name: profile?.full_name ?? '',
    academic_year: profile ? String(profile.academic_year) : '',
    gpa: profile?.gpa != null ? profile.gpa.toFixed(2) : '',
    specialization_id: profile?.specialization ? String(profile.specialization.id) : '',
    career_path_id: profile?.career_path ? String(profile.career_path.id) : '',
  }
}

export function validateGpa(raw: string): string | undefined {
  const value = normalizeDigits(raw)
  if (!value) return undefined
  if (!/^\d+(\.\d+)?$/.test(value)) return 'أدخل المعدل رقماً، مثل 3.25.'
  const number = Number(value)
  if (number < PROFILE_RULES.gpaMin || number > PROFILE_RULES.gpaMax)
    return 'يجب أن يكون المعدل بين 0.00 و4.00.'
  const decimals = value.split('.')[1]?.length ?? 0
  if (decimals > PROFILE_RULES.gpaDecimals) return 'يُقبل المعدل بمنزلتين عشريتين على الأكثر.'
  return undefined
}

interface ValidationContext {
  gpaRequired: boolean
  specializationRequired: boolean
}

export function validateProfile(values: ProfileFormValues, context: ValidationContext): ProfileErrors {
  const errors: ProfileErrors = {}
  const fullName = values.full_name.trim()
  const year = Number(values.academic_year)

  if (!fullName) errors.full_name = 'أدخل الاسم الكامل.'
  else if (fullName.length > PROFILE_RULES.fullNameMax)
    errors.full_name = `يجب ألا يتجاوز الاسم ${PROFILE_RULES.fullNameMax} حرفاً.`

  if (!values.academic_year) errors.academic_year = 'اختر السنة الدراسية.'
  else if (!(PROFILE_RULES.academicYears as readonly number[]).includes(year))
    errors.academic_year = 'السنة الدراسية يجب أن تكون بين 1 و5.'

  if (!normalizeDigits(values.gpa)) {
    if (context.gpaRequired) errors.gpa = 'أدخل المعدل التراكمي.'
  } else {
    const gpaError = validateGpa(values.gpa)
    if (gpaError) errors.gpa = gpaError
  }

  if (!values.specialization_id && context.specializationRequired)
    errors.specialization_id = 'اختر الاختصاص.'

  return errors
}

export function toProfilePayload(values: ProfileFormValues): UpdateProfilePayload {
  const gpa = normalizeDigits(values.gpa)
  return {
    full_name: values.full_name.trim(),
    academic_year: Number(values.academic_year),
    ...(gpa ? { gpa: Number(gpa) } : {}),
    ...(values.specialization_id ? { specialization_id: Number(values.specialization_id) } : {}),
    career_path_id: values.career_path_id ? Number(values.career_path_id) : null,
  }
}

export function isProfileDirty(values: ProfileFormValues, initial: ProfileFormValues): boolean {
  return JSON.stringify(toProfilePayload(values)) !== JSON.stringify(toProfilePayload(initial))
}
