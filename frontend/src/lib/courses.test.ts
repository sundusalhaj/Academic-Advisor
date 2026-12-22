import { describe, expect, it } from 'vitest'
import type { Course, StudentCourse } from '../api/types'
import { countPrerequisites, groupBySemester, indexByCourse, sumCreditHours } from './courses'
import { formatCourseCount, formatHourCount, formatSemester } from './format'

function course(id: number, semester: number, hours: number, code = `C${id}`): Course {
  return { id, code, name: `مقرر ${id}`, credit_hours: hours, semester_number: semester, description: null }
}

describe('groupBySemester', () => {
  it('groups by semester in ascending order and totals the credit hours', () => {
    const groups = groupBySemester([course(5, 2, 3), course(1, 1, 4), course(2, 1, 3), course(9, 10, 4)])

    expect(groups.map((group) => group.semester)).toEqual([1, 2, 10])
    expect(groups[0].totalHours).toBe(7)
    expect(groups[1].totalHours).toBe(3)
    expect(groups[2].totalHours).toBe(4)
  })

  it('keeps the order the API sent inside a semester', () => {
    const groups = groupBySemester([course(3, 1, 3, 'B'), course(1, 1, 3, 'A'), course(2, 1, 3, 'C')])
    expect(groups[0].courses.map((item) => item.id)).toEqual([3, 1, 2])
  })

  it('returns no groups for an empty list', () => {
    expect(groupBySemester([])).toEqual([])
  })
})

describe('course helpers', () => {
  it('sums credit hours', () => {
    expect(sumCreditHours([course(1, 1, 3), course(2, 1, 4)])).toBe(7)
    expect(sumCreditHours([])).toBe(0)
  })

  it('counts prerequisites per dependent course from the graph edges', () => {
    const counts = countPrerequisites([
      { source: 1, target: 3 },
      { source: 2, target: 3 },
      { source: 3, target: 4 },
    ])
    expect(counts.get(3)).toBe(2)
    expect(counts.get(4)).toBe(1)
    expect(counts.get(1)).toBeUndefined()
  })

  it('indexes the student records by course id', () => {
    const record: StudentCourse = { course: course(7, 1, 3), status: 'passed', grade: 80, updated_at: '' }
    expect(indexByCourse([record]).get(7)).toBe(record)
  })
})

describe('Arabic formatting', () => {
  it('names semesters', () => {
    expect(formatSemester(1)).toBe('الفصل الأول')
    expect(formatSemester(10)).toBe('الفصل العاشر')
  })

  it('agrees counted nouns with the number', () => {
    expect(formatCourseCount(1)).toBe('مقرر واحد')
    expect(formatCourseCount(2)).toBe('مقرران')
    expect(formatCourseCount(5)).toBe('5 مقررات')
    expect(formatCourseCount(12)).toBe('12 مقرراً')
    expect(formatHourCount(0)).toBe('0 ساعة')
    expect(formatHourCount(18)).toBe('18 ساعة')
    expect(formatHourCount(9)).toBe('9 ساعات')
  })
})
