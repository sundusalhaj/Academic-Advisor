import { api } from './client'
import type { ApiResponse, Course, CourseDetail, CourseFilters, CourseGraph, Specialization } from './types'

export function cleanCourseFilters(filters: CourseFilters = {}): CourseFilters {
  const result: CourseFilters = {}
  if (filters.semester !== undefined) result.semester = filters.semester
  if (filters.specialization_id !== undefined) result.specialization_id = filters.specialization_id
  const search = filters.search?.trim()
  if (search) result.search = search
  return result
}

export async function getSpecializations(): Promise<Specialization[]> {
  const { data } = await api.get<ApiResponse<Specialization[]>>('/specializations')
  return data.data
}

export async function getCourses(filters: CourseFilters = {}): Promise<Course[]> {
  const { data } = await api.get<ApiResponse<Course[]>>('/courses', { params: cleanCourseFilters(filters) })
  return data.data
}

export async function getCourse(id: number): Promise<CourseDetail> {
  const { data } = await api.get<ApiResponse<CourseDetail>>(`/courses/${id}`)
  return data.data
}

export async function getCourseGraph(specializationId?: number): Promise<CourseGraph> {
  const params = specializationId !== undefined ? { specialization_id: specializationId } : undefined
  const { data } = await api.get<ApiResponse<CourseGraph>>('/courses/graph', { params })
  return data.data
}
