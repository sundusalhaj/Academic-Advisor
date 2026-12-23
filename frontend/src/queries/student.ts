import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  deleteStudentCourse,
  getProfile,
  getStudentCourses,
  replaceStudentCourses,
  updateProfile,
  upsertStudentCourse,
} from '../api/student'
import type { BulkStudentCoursesPayload, StudentCourse, StudentCourseInput, UpdateProfilePayload, User } from '../api/types'
import { meQueryKey } from '../auth/auth-context'
import { queryKeys } from './keys'

export function useProfile() {
  return useQuery({ queryKey: queryKeys.student.profile(), queryFn: getProfile })
}

export function useStudentCourses() {
  return useQuery({ queryKey: queryKeys.student.courses(), queryFn: getStudentCourses })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: async (user: User) => {
      queryClient.setQueryData(queryKeys.student.profile(), user)
      queryClient.setQueryData(meQueryKey, user)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: meQueryKey }),
        queryClient.invalidateQueries({ queryKey: queryKeys.courses.graphs() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.student.recommendations.all() }),
      ])
    },
  })
}

function invalidateCourseStatus(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.courses.details() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.courses.graphs() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.student.recommendations.all() }),
  ])
}

export function useReplaceStudentCourses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: BulkStudentCoursesPayload) => replaceStudentCourses(payload),
    onSuccess: async (records: StudentCourse[]) => {
      queryClient.setQueryData(queryKeys.student.courses(), records)
      await invalidateCourseStatus(queryClient)
    },
  })
}

export function useUpsertStudentCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ courseId, input }: { courseId: number; input: StudentCourseInput }) =>
      upsertStudentCourse(courseId, input),
    onSuccess: async (record: StudentCourse) => {
      queryClient.setQueryData<StudentCourse[]>(queryKeys.student.courses(), (previous) =>
        previous
          ? [...previous.filter((item) => item.course.id !== record.course.id), record]
          : previous,
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.student.courses() }),
        invalidateCourseStatus(queryClient),
      ])
    },
  })
}

export function useDeleteStudentCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (courseId: number) => deleteStudentCourse(courseId),
    onSuccess: async (_data, courseId) => {
      queryClient.setQueryData<StudentCourse[]>(queryKeys.student.courses(), (previous) =>
        previous?.filter((item) => item.course.id !== courseId),
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.student.courses() }),
        invalidateCourseStatus(queryClient),
      ])
    },
  })
}
