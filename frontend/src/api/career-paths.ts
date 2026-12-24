import { api } from './client'
import type { ApiResponse, CareerPath, CareerPathDetail } from './types'

export async function getCareerPaths(): Promise<CareerPath[]> {
  const { data } = await api.get<ApiResponse<CareerPath[]>>('/career-paths')
  return data.data
}

export async function getCareerPath(id: number): Promise<CareerPathDetail> {
  const { data } = await api.get<ApiResponse<CareerPathDetail>>(`/career-paths/${id}`)
  return data.data
}
