import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteStudentCourse, replaceStudentCourses, updateProfile, upsertStudentCourse } from '../api/student'
import { makeCourse, makeUser } from '../test/render'
import { queryKeys } from './keys'
import { useDeleteStudentCourse, useReplaceStudentCourses, useUpdateProfile, useUpsertStudentCourse } from './student'

vi.mock('../api/student')

const record = { course: makeCourse(1, 1, 3), status: 'passed' as const, grade: 70, updated_at: '' }

function setup<T>(hook: () => T) {
  const client = new QueryClient()
  for (const term of ['regular', 'summer'] as const) {
    client.setQueryData(queryKeys.student.recommendations.term(term), { max_credit_hours: 18, courses: [] })
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  const stale = () =>
    (['regular', 'summer'] as const).map(
      (term) => client.getQueryState(queryKeys.student.recommendations.term(term))?.isInvalidated,
    )
  return { result, stale }
}

describe('recommendations cache', () => {
  beforeEach(() => {
    vi.mocked(updateProfile).mockResolvedValue(makeUser())
    vi.mocked(replaceStudentCourses).mockResolvedValue([record])
    vi.mocked(upsertStudentCourse).mockResolvedValue(record)
    vi.mocked(deleteStudentCourse).mockResolvedValue(undefined)
  })

  it('is invalidated for both terms when the profile changes', async () => {
    const { result, stale } = setup(useUpdateProfile)
    expect(stale()).toEqual([false, false])
    await act(() => result.current.mutateAsync({ gpa: 3.2 }))
    expect(stale()).toEqual([true, true])
  })

  it('is invalidated when completed courses are replaced, edited or removed', async () => {
    const replace = setup(useReplaceStudentCourses)
    await act(() => replace.result.current.mutateAsync({ courses: [] }))
    expect(replace.stale()).toEqual([true, true])

    const upsert = setup(useUpsertStudentCourse)
    await act(() => upsert.result.current.mutateAsync({ courseId: 1, input: { grade: 70 } }))
    expect(upsert.stale()).toEqual([true, true])

    const remove = setup(useDeleteStudentCourse)
    await act(() => remove.result.current.mutateAsync(1))
    expect(remove.stale()).toEqual([true, true])
  })
})
