import { api } from './client'
import type {
  ApiResponse,
  LoginPayload,
  LoginResult,
  RegisterPayload,
  RegisterResponse,
  User,
} from './types'

/** `POST /auth/register` (multipart). Returns the pending user; no token. */
export async function register(payload: RegisterPayload): Promise<RegisterResponse> {
  const form = new FormData()
  form.append('university_id', payload.university_id)
  form.append('full_name', payload.full_name)
  form.append('academic_year', String(payload.academic_year))
  form.append('password', payload.password)
  form.append('password_confirmation', payload.password_confirmation)
  if (payload.email) form.append('email', payload.email)
  form.append('student_card_image', payload.student_card_image)

  const { data } = await api.post<RegisterResponse>('/auth/register', form)
  return data
}

/** `POST /auth/login` */
export async function login(payload: LoginPayload): Promise<LoginResult> {
  const { data } = await api.post<ApiResponse<LoginResult>>('/auth/login', payload)
  return data.data
}

/** `POST /auth/logout` (204) */
export async function logout(): Promise<void> {
  await api.post('/auth/logout')
}

/** `GET /auth/me` */
export async function me(): Promise<User> {
  const { data } = await api.get<ApiResponse<User>>('/auth/me')
  return data.data
}
