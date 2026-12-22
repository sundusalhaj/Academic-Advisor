import { api } from './client'
import type {
  ApiResponse,
  BulkStudentCoursesPayload,
  StudentCourse,
  StudentCourseInput,
  UpdateProfilePayload,
  User,
} from './types'

export async function getProfile(): Promise<User> {
  const { data } = await api.get<ApiResponse<User>>('/student/profile')
  return data.data
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<User> {
  const { data } = await api.put<ApiResponse<User>>('/student/profile', payload)
  return data.data
}

export async function getStudentCourses(): Promise<StudentCourse[]> {
  const { data } = await api.get<ApiResponse<StudentCourse[]>>('/student/courses')
  return data.data
}

export async function replaceStudentCourses(payload: BulkStudentCoursesPayload): Promise<StudentCourse[]> {
  const { data } = await api.put<ApiResponse<StudentCourse[]>>('/student/courses', payload)
  return data.data
}

export async function upsertStudentCourse(courseId: number, input: StudentCourseInput): Promise<StudentCourse> {
  const { data } = await api.put<ApiResponse<StudentCourse>>(`/student/courses/${courseId}`, input)
  return data.data
}

export async function deleteStudentCourse(courseId: number): Promise<void> {
  await api.delete(`/student/courses/${courseId}`)
}
