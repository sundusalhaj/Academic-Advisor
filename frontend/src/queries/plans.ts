import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { parseApiError } from '../api/errors'
import { createPlan, deletePlan, getPlan, getPlans, getRecommendations } from '../api/plans'
import type { CreatePlanPayload, StudyPlan, Term } from '../api/types'
import { queryKeys } from './keys'

export function useRecommendations(term: Term) {
  return useQuery({
    queryKey: queryKeys.student.recommendations.term(term),
    queryFn: () => getRecommendations(term),
  })
}

export function usePlans() {
  return useQuery({ queryKey: queryKeys.student.plans.list(), queryFn: getPlans })
}

export function usePlan(id: number) {
  return useQuery({
    queryKey: queryKeys.student.plans.detail(id),
    queryFn: () => getPlan(id),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useCreatePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePlanPayload) => createPlan(payload),
    onSuccess: async (plan: StudyPlan) => {
      queryClient.setQueryData(queryKeys.student.plans.detail(plan.id), plan)
      await queryClient.invalidateQueries({ queryKey: queryKeys.student.plans.list() })
    },
    onError: (error) => {
      const { status } = parseApiError(error)
      if (status !== 409 && status !== 422) return
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.recommendations.all() })
    },
  })
}

export function useDeletePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deletePlan(id),
    onSuccess: async (_data, id) => {
      queryClient.setQueryData<StudyPlan[]>(queryKeys.student.plans.list(), (previous) =>
        previous?.filter((plan) => plan.id !== id),
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.student.plans.list() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.student.plans.detail(id), refetchType: 'none' }),
      ])
    },
  })
}
