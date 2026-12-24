import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { deleteEvaluation, getCourseEvaluations, saveEvaluation } from '../api/evaluations'
import { parseApiError } from '../api/errors'
import type { CourseDetail, Evaluation, EvaluationPayload } from '../api/types'
import { queryKeys } from './keys'

export function useCourseEvaluations(courseId: number) {
  return useQuery({
    queryKey: queryKeys.courses.evaluations(courseId),
    queryFn: () => getCourseEvaluations(courseId),
  })
}

async function applyMyEvaluation(queryClient: QueryClient, courseId: number, evaluation: Evaluation | null) {
  queryClient.setQueryData<CourseDetail>(queryKeys.courses.detail(courseId), (previous) =>
    previous ? { ...previous, my_evaluation: evaluation } : previous,
  )
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.courses.detail(courseId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.courses.evaluations(courseId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.student.recommendations.all() }),
  ])
}

function reloadIfNotPassed(queryClient: QueryClient, courseId: number, error: unknown) {
  if (parseApiError(error).code !== 'course_not_passed') return
  void queryClient.invalidateQueries({ queryKey: queryKeys.courses.detail(courseId) })
}

export function useSaveEvaluation(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: EvaluationPayload) => saveEvaluation(courseId, payload),
    onSuccess: (evaluation) => applyMyEvaluation(queryClient, courseId, evaluation),
    onError: (error) => reloadIfNotPassed(queryClient, courseId, error),
  })
}

export function useDeleteEvaluation(courseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteEvaluation(courseId),
    onSuccess: () => applyMyEvaluation(queryClient, courseId, null),
    onError: (error) => reloadIfNotPassed(queryClient, courseId, error),
  })
}
