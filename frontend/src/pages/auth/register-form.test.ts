import { describe, expect, it } from 'vitest'
import {
  emptyRegisterValues,
  toRegisterPayload,
  validateCardImage,
  validateRegister,
  type RegisterFormValues,
} from './register-form'

function imageFile(name = 'card.png', type = 'image/png', size = 1024): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const valid: RegisterFormValues = {
  university_id: '202312345',
  full_name: 'سارة أحمد',
  academic_year: '3',
  password: 'secret123',
  password_confirmation: 'secret123',
  email: '',
  student_card_image: imageFile(),
}

describe('validateRegister', () => {
  it('accepts valid values', () => {
    expect(validateRegister(valid)).toEqual({})
  })

  it('requires every mandatory field', () => {
    const errors = validateRegister(emptyRegisterValues)
    expect(Object.keys(errors).sort()).toEqual(
      [
        'academic_year',
        'full_name',
        'password',
        'password_confirmation',
        'student_card_image',
        'university_id',
      ].sort(),
    )
    expect(errors.email).toBeUndefined()
  })

  it('applies the length limits', () => {
    const errors = validateRegister({
      ...valid,
      university_id: '1'.repeat(21),
      full_name: 'ا'.repeat(101),
      password: 'short',
      password_confirmation: 'short',
    })
    expect(errors.university_id).toBeDefined()
    expect(errors.full_name).toBeDefined()
    expect(errors.password).toBeDefined()
  })

  it('limits the academic year to 1–5', () => {
    expect(validateRegister({ ...valid, academic_year: '6' }).academic_year).toBeDefined()
    expect(validateRegister({ ...valid, academic_year: '5' }).academic_year).toBeUndefined()
  })

  it('requires matching passwords', () => {
    expect(
      validateRegister({ ...valid, password_confirmation: 'different1' }).password_confirmation,
    ).toBe('كلمتا المرور غير متطابقتين.')
  })

  it('validates the email only when given', () => {
    expect(validateRegister({ ...valid, email: 'not-an-email' }).email).toBeDefined()
    expect(validateRegister({ ...valid, email: 'sara@example.com' }).email).toBeUndefined()
  })
})

describe('validateCardImage', () => {
  it('accepts jpg and png up to 4 MB', () => {
    expect(validateCardImage(imageFile('card.jpg', 'image/jpeg', 4 * 1024 * 1024))).toBeUndefined()
    expect(validateCardImage(imageFile('card.png', 'image/png'))).toBeUndefined()
  })

  it('rejects other types and larger files', () => {
    expect(validateCardImage(imageFile('card.pdf', 'application/pdf'))).toBe(
      'يجب أن تكون الصورة بصيغة JPG أو PNG.',
    )
    expect(validateCardImage(imageFile('card.webp', 'image/webp'))).toBeDefined()
    expect(validateCardImage(imageFile('card.png', 'image/png', 4 * 1024 * 1024 + 1))).toBe(
      'يجب ألا يتجاوز حجم الصورة 4 ميغابايت.',
    )
  })

  it('falls back to the extension when the browser gives no type', () => {
    expect(validateCardImage(imageFile('card.JPEG', ''))).toBeUndefined()
    expect(validateCardImage(imageFile('card.gif', ''))).toBeDefined()
  })
})

describe('toRegisterPayload', () => {
  it('trims text, converts the year and omits an empty email', () => {
    const payload = toRegisterPayload({ ...valid, university_id: ' 2023 ', full_name: ' سارة ' })
    expect(payload).toMatchObject({ university_id: '2023', full_name: 'سارة', academic_year: 3 })
    expect('email' in payload).toBe(false)
  })
})
