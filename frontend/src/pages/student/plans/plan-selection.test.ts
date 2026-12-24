import { describe, expect, it } from 'vitest'
import { makeCourse } from '../../../test/render'
import { canAdd, resolveSelection, selectWithinLimit, toggleCourse } from './plan-selection'

const ids = (courses: { id: number }[]) => courses.map((course) => course.id)

describe('selectWithinLimit', () => {
  it('takes courses in order and may reach the limit exactly', () => {
    const courses = [makeCourse(5, 1, 3), makeCourse(2, 1, 4), makeCourse(9, 2, 2), makeCourse(1, 2, 3)]
    expect(ids(selectWithinLimit(courses, 9))).toEqual([5, 2, 9])
  })

  it('skips a course that does not fit and keeps trying the next ones', () => {
    const courses = [makeCourse(1, 1, 4), makeCourse(2, 1, 4), makeCourse(3, 2, 3), makeCourse(4, 2, 2)]
    expect(ids(selectWithinLimit(courses, 9))).toEqual([1, 2])
    expect(ids(selectWithinLimit(courses, 10))).toEqual([1, 2, 4])
    expect(ids(selectWithinLimit(courses, 7))).toEqual([1, 3])
  })

  it('selects nothing when no course fits', () => {
    expect(selectWithinLimit([makeCourse(1, 1, 3)], 2)).toEqual([])
    expect(selectWithinLimit([], 18)).toEqual([])
  })
})

describe('resolveSelection', () => {
  const courses = [makeCourse(1, 1, 3), makeCourse(2, 1, 3), makeCourse(3, 2, 3)]

  it('suggests courses until the student chooses', () => {
    expect(ids(resolveSelection(courses, 6, null))).toEqual([1, 2])
    expect(resolveSelection(courses, 6, [])).toEqual([])
  })

  it('keeps the recommended order and drops courses no longer eligible', () => {
    expect(ids(resolveSelection(courses, 9, [3, 99, 1]))).toEqual([1, 3])
  })

  it('never exceeds a limit that became lower', () => {
    expect(ids(resolveSelection(courses, 6, [1, 2, 3]))).toEqual([1, 2])
  })
})

describe('toggleCourse', () => {
  const [a, b, c] = [makeCourse(1, 1, 3), makeCourse(2, 1, 3), makeCourse(3, 2, 4)]

  it('adds and removes a course', () => {
    expect(toggleCourse(b, [a], 9)).toEqual([1, 2])
    expect(toggleCourse(a, [a, b], 9)).toEqual([2])
  })

  it('refuses a course over the limit', () => {
    expect(canAdd(c, [a, b], 9)).toBe(false)
    expect(toggleCourse(c, [a, b], 9)).toEqual([1, 2])
    expect(canAdd(c, [a, b], 10)).toBe(true)
  })
})
