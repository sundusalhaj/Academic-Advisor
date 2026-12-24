import { cleanCourseFilters } from '../api/catalog'
import type { CourseFilters, Term } from '../api/types'

export const queryKeys = {
  specializations: ['specializations'] as const,
  courses: {
    all: ['courses'] as const,
    lists: () => [...queryKeys.courses.all, 'list'] as const,
    list: (filters: CourseFilters = {}) => [...queryKeys.courses.lists(), cleanCourseFilters(filters)] as const,
    details: () => [...queryKeys.courses.all, 'detail'] as const,
    detail: (id: number) => [...queryKeys.courses.details(), id] as const,
    evaluations: (id: number) => [...queryKeys.courses.all, 'evaluations', id] as const,
    graphs: () => [...queryKeys.courses.all, 'graph'] as const,
    graph: (specializationId?: number) => [...queryKeys.courses.graphs(), specializationId ?? 'default'] as const,
  },
  careerPaths: {
    all: ['career-paths'] as const,
    list: () => [...queryKeys.careerPaths.all, 'list'] as const,
    detail: (id: number) => [...queryKeys.careerPaths.all, 'detail', id] as const,
  },
  student: {
    all: ['student'] as const,
    profile: () => [...queryKeys.student.all, 'profile'] as const,
    courses: () => [...queryKeys.student.all, 'courses'] as const,
    recommendations: {
      all: () => [...queryKeys.student.all, 'recommendations'] as const,
      term: (term: Term) => [...queryKeys.student.recommendations.all(), term] as const,
    },
    plans: {
      list: () => [...queryKeys.student.all, 'plans', 'list'] as const,
      detail: (id: number) => [...queryKeys.student.all, 'plans', 'detail', id] as const,
    },
  },
}
