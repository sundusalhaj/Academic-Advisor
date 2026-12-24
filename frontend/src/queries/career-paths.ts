import { useQuery } from '@tanstack/react-query'
import { getCareerPath, getCareerPaths } from '../api/career-paths'
import { queryKeys } from './keys'

const REFERENCE_STALE_TIME = 5 * 60_000

export function useCareerPaths() {
  return useQuery({
    queryKey: queryKeys.careerPaths.list(),
    queryFn: getCareerPaths,
    staleTime: REFERENCE_STALE_TIME,
  })
}

export function useCareerPath(id: number) {
  return useQuery({
    queryKey: queryKeys.careerPaths.detail(id),
    queryFn: () => getCareerPath(id),
    staleTime: REFERENCE_STALE_TIME,
    enabled: Number.isInteger(id) && id > 0,
  })
}
