import axios from 'axios'
import type { ApiErrorBody } from './types'

export interface ApiError {
  /** HTTP status, or `null` when the server could not be reached. */
  status: number | null
  /** Message to show the user (from the server when it sent one). */
  message: string
  /** Machine-readable code on 403/409, e.g. `account_pending`. */
  code: string | null
  /** First validation message per field (422). */
  fieldErrors: Record<string, string>
  /** The raw response body, for extra keys such as `missing`. */
  body: ApiErrorBody | null
}

export const NETWORK_ERROR_MESSAGE = 'تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت وحاول مجدداً.'
export const UNKNOWN_ERROR_MESSAGE = 'حدث خطأ غير متوقع. حاول مجدداً.'

const fallbackByStatus: Record<number, string> = {
  401: 'انتهت الجلسة. سجّل الدخول من جديد.',
  403: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
  404: 'العنصر المطلوب غير موجود.',
  413: 'حجم الملف المرفوع كبير جداً.',
  422: 'البيانات المدخلة غير صالحة.',
  429: 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function firstMessages(errors: unknown): Record<string, string> {
  if (!isRecord(errors)) return {}
  const result: Record<string, string> = {}
  for (const [field, messages] of Object.entries(errors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') {
      result[field] = messages[0]
    } else if (typeof messages === 'string') {
      result[field] = messages
    }
  }
  return result
}

/** Normalises any thrown value (usually an AxiosError) into an `ApiError`. */
export function parseApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return { status: null, message: UNKNOWN_ERROR_MESSAGE, code: null, fieldErrors: {}, body: null }
  }

  if (!error.response) {
    return { status: null, message: NETWORK_ERROR_MESSAGE, code: null, fieldErrors: {}, body: null }
  }

  const { status, data } = error.response
  const body = isRecord(data) ? (data as ApiErrorBody) : null
  const serverMessage = typeof body?.message === 'string' && body.message.trim() ? body.message : null

  return {
    status,
    message:
      serverMessage ??
      fallbackByStatus[status] ??
      (status >= 500 ? 'حدث خطأ في الخادم. حاول لاحقاً.' : UNKNOWN_ERROR_MESSAGE),
    code: typeof body?.code === 'string' ? body.code : null,
    fieldErrors: firstMessages(body?.errors),
    body,
  }
}
