import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getCourse, getCourseGraph, getCourses, getSpecializations } from '../api/catalog'
import type { CourseFilters } from '../api/types'
import { queryKeys } from './keys'

const REFERENCE_STALE_TIME = 5 * 60_000

export function useSpecializations() {
  return useQuery({
    queryKey: queryKeys.specializations,
    queryFn: getSpecializations,
    staleTime: REFERENCE_STALE_TIME,
  })
}

export function useCourses(filters: CourseFilters = {}, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.courses.list(filters),
    queryFn: () => getCourses(filters),
    staleTime: REFERENCE_STALE_TIME,
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  })
}

export function useCourse(id: number) {
  return useQuery({
    queryKey: queryKeys.courses.detail(id),
    queryFn: () => getCourse(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useCourseGraph(specializationId?: number, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.courses.graph(specializationId),
    queryFn: () => getCourseGraph(specializationId),
    enabled: options.enabled ?? true,
  })
}
