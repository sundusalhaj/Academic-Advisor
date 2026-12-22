import { describe, expect, it } from 'vitest'
import { httpError, networkError } from '../test/axios'
import { NETWORK_ERROR_MESSAGE, parseApiError, UNKNOWN_ERROR_MESSAGE } from './errors'

describe('parseApiError', () => {
  it('extracts the message and the first error of each field from a 422', () => {
    const error = httpError(422, {
      message: 'البيانات غير صالحة',
      errors: {
        university_id: ['الرقم الجامعي مسجل مسبقاً', 'رسالة ثانية'],
        password: ['كلمة المرور قصيرة'],
      },
    })

    expect(parseApiError(error)).toMatchObject({
      status: 422,
      message: 'البيانات غير صالحة',
      code: null,
      fieldErrors: {
        university_id: 'الرقم الجامعي مسجل مسبقاً',
        password: 'كلمة المرور قصيرة',
      },
    })
  })

  it('extracts the code of a 403', () => {
    const error = httpError(403, { message: 'حسابك بانتظار الموافقة', code: 'account_pending' })
    const parsed = parseApiError(error)

    expect(parsed.status).toBe(403)
    expect(parsed.code).toBe('account_pending')
    expect(parsed.message).toBe('حسابك بانتظار الموافقة')
    expect(parsed.fieldErrors).toEqual({})
  })

  it('keeps extra keys of a 409 in the body', () => {
    const error = httpError(409, {
      message: 'أكمل ملفك',
      code: 'profile_incomplete',
      missing: ['gpa', 'specialization'],
    })

    expect(parseApiError(error).body?.missing).toEqual(['gpa', 'specialization'])
  })

  it('falls back to an Arabic message when the server sends none', () => {
    expect(parseApiError(httpError(404, {})).message).toBe('العنصر المطلوب غير موجود.')
    expect(parseApiError(httpError(500, '<html>')).message).toBe('حدث خطأ في الخادم. حاول لاحقاً.')
  })

  it('reports a network error when there is no response', () => {
    expect(parseApiError(networkError())).toMatchObject({
      status: null,
      message: NETWORK_ERROR_MESSAGE,
    })
  })

  it('handles values that are not axios errors', () => {
    expect(parseApiError(new Error('boom'))).toMatchObject({
      status: null,
      message: UNKNOWN_ERROR_MESSAGE,
    })
  })
})
