import { describe, expect, it } from 'vitest'
import type { User } from '../../../api/types'
import { normalizeDigits } from '../../../lib/digits'
import {
  isProfileDirty,
  profileValuesFrom,
  toProfilePayload,
  validateGpa,
  validateProfile,
  type ProfileFormValues,
} from './profile-form'

const valid: ProfileFormValues = {
  full_name: 'سارة أحمد',
  academic_year: '3',
  gpa: '3.25',
  specialization_id: '2',
  career_path_id: '4',
}
const optional = { gpaRequired: false, specializationRequired: false }

describe('validateGpa', () => {
  it.each(['0', '4', '4.00', '3.5', '2.75', '٣٫٢٥'])('accepts %s', (value) => {
    expect(validateGpa(value)).toBeUndefined()
  })

  it('rejects values outside 0–4', () => {
    expect(validateGpa('4.01')).toBe('يجب أن يكون المعدل بين 0.00 و4.00.')
    expect(validateGpa('85')).toBe('يجب أن يكون المعدل بين 0.00 و4.00.')
  })

  it('rejects more than two decimals', () => {
    expect(validateGpa('3.255')).toBe('يُقبل المعدل بمنزلتين عشريتين على الأكثر.')
  })

  it('rejects text that is not a number', () => {
    expect(validateGpa('abc')).toBe('أدخل المعدل رقماً، مثل 3.25.')
    expect(validateGpa('-1')).toBe('أدخل المعدل رقماً، مثل 3.25.')
    expect(validateGpa('3.')).toBe('أدخل المعدل رقماً، مثل 3.25.')
  })
})

describe('validateProfile', () => {
  it('accepts valid values', () => {
    expect(validateProfile(valid, optional)).toEqual({})
  })

  it('requires the name and a year between 1 and 5', () => {
    const errors = validateProfile({ ...valid, full_name: '  ', academic_year: '7' }, optional)
    expect(errors.full_name).toBe('أدخل الاسم الكامل.')
    expect(errors.academic_year).toBe('السنة الدراسية يجب أن تكون بين 1 و5.')
  })

  it('limits the name to 100 characters', () => {
    expect(validateProfile({ ...valid, full_name: 'ا'.repeat(101) }, optional).full_name).toBe(
      'يجب ألا يتجاوز الاسم 100 حرفاً.',
    )
  })

  it('lets the GPA and specialization stay empty until they are first saved', () => {
    const empty = { ...valid, gpa: '', specialization_id: '' }
    expect(validateProfile(empty, optional)).toEqual({})
    expect(validateProfile(empty, { gpaRequired: true, specializationRequired: true })).toEqual({
      gpa: 'أدخل المعدل التراكمي.',
      specialization_id: 'اختر الاختصاص.',
    })
  })
})

describe('profile payload', () => {
  it('converts values and leaves out empty optional fields', () => {
    expect(toProfilePayload({ ...valid, full_name: ' سارة ', gpa: '٣٫٥' })).toEqual({
      full_name: 'سارة',
      academic_year: 3,
      gpa: 3.5,
      specialization_id: 2,
      career_path_id: 4,
    })
    expect(toProfilePayload({ ...valid, gpa: '', specialization_id: '' })).toEqual({
      full_name: 'سارة أحمد',
      academic_year: 3,
      career_path_id: 4,
    })
  })

  it('sends null to clear the career path, which counts as a change', () => {
    const cleared = { ...valid, career_path_id: '' }
    expect(validateProfile(cleared, { gpaRequired: true, specializationRequired: true })).toEqual({})
    expect(toProfilePayload(cleared).career_path_id).toBeNull()
    expect(isProfileDirty(cleared, valid)).toBe(true)
  })

  it('reads the form values from the user', () => {
    const user = {
      profile: {
        full_name: 'سارة',
        academic_year: 2,
        gpa: 3.5,
        specialization: { id: 1, name: 'هندسة البرمجيات', description: null },
      },
    } as User
    expect(profileValuesFrom(user)).toEqual({
      full_name: 'سارة',
      academic_year: '2',
      gpa: '3.50',
      specialization_id: '1',
      career_path_id: '',
    })
  })

  it('treats equal numbers as unchanged', () => {
    expect(isProfileDirty({ ...valid, gpa: '3.250' }, valid)).toBe(false)
    expect(isProfileDirty({ ...valid, gpa: '3.3' }, valid)).toBe(true)
  })

  it('normalises Arabic digits', () => {
    expect(normalizeDigits(' ٢٫٧٥ ')).toBe('2.75')
  })
})
