import { cleanCourseFilters } from '../api/catalog'
import type { CourseFilters } from '../api/types'

export const queryKeys = {
  specializations: ['specializations'] as const,
  courses: {
    all: ['courses'] as const,
    lists: () => [...queryKeys.courses.all, 'list'] as const,
    list: (filters: CourseFilters = {}) => [...queryKeys.courses.lists(), cleanCourseFilters(filters)] as const,
    details: () => [...queryKeys.courses.all, 'detail'] as const,
    detail: (id: number) => [...queryKeys.courses.details(), id] as const,
    graphs: () => [...queryKeys.courses.all, 'graph'] as const,
    graph: (specializationId?: number) => [...queryKeys.courses.graphs(), specializationId ?? 'default'] as const,
  },
  student: {
    all: ['student'] as const,
    profile: () => [...queryKeys.student.all, 'profile'] as const,
    courses: () => [...queryKeys.student.all, 'courses'] as const,
  },
}
