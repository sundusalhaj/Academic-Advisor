import { api } from './client'
import type { ApiResponse, CourseEvaluations, Evaluation, EvaluationPayload } from './types'

export async function getCourseEvaluations(courseId: number): Promise<CourseEvaluations> {
  const { data } = await api.get<ApiResponse<CourseEvaluations>>(`/courses/${courseId}/evaluations`)
  return data.data
}

export async function saveEvaluation(courseId: number, payload: EvaluationPayload): Promise<Evaluation> {
  const { data } = await api.put<ApiResponse<Evaluation>>(`/student/courses/${courseId}/evaluation`, payload)
  return data.data
}

export async function deleteEvaluation(courseId: number): Promise<void> {
  await api.delete(`/student/courses/${courseId}/evaluation`)
}
