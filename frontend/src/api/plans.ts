import { api } from './client'
import type { ApiResponse, CreatePlanPayload, Recommendations, StudyPlan, Term } from './types'

export async function getRecommendations(term: Term): Promise<Recommendations> {
  const { data } = await api.get<ApiResponse<Recommendations>>('/student/recommendations', { params: { term } })
  return data.data
}

export async function getPlans(): Promise<StudyPlan[]> {
  const { data } = await api.get<ApiResponse<StudyPlan[]>>('/student/plans')
  return data.data
}

export async function getPlan(id: number): Promise<StudyPlan> {
  const { data } = await api.get<ApiResponse<StudyPlan>>(`/student/plans/${id}`)
  return data.data
}

export async function createPlan(payload: CreatePlanPayload): Promise<StudyPlan> {
  const { data } = await api.post<ApiResponse<StudyPlan>>('/student/plans', payload)
  return data.data
}

export async function deletePlan(id: number): Promise<void> {
  await api.delete(`/student/plans/${id}`)
}
