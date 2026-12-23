import { describe, expect, it } from 'vitest'
import type { StudentCourse } from '../../../api/types'
import {
  allowedStatuses,
  applyGrade,
  applyStatus,
  baselineFrom,
  buildPayload,
  changedIds,
  EMPTY_ROW,
  GRADE_ERROR,
  gradeErrors,
  mapServerErrors,
  parseGrade,
  statusFromGrade,
  summarize,
  type Drafts,
} from './completed-courses'

function record(id: number, status: 'passed' | 'failed', grade: number | null): StudentCourse {
  return {
    course: { id, code: `C${id}`, name: `مقرر ${id}`, credit_hours: 3, semester_number: 1, description: null },
    status,
    grade,
    updated_at: '2026-12-01T00:00:00Z',
  }
}

describe('grade to status', () => {
  it('passes from 50 and fails below it', () => {
    expect(statusFromGrade(50)).toBe('passed')
    expect(statusFromGrade(100)).toBe('passed')
    expect(statusFromGrade(49.99)).toBe('failed')
    expect(statusFromGrade(0)).toBe('failed')
  })

  it('parses grades between 0 and 100', () => {
    expect(parseGrade('')).toEqual({ ok: true, value: null })
    expect(parseGrade(' 75 ')).toEqual({ ok: true, value: 75 })
    expect(parseGrade('٨٢٫٥')).toEqual({ ok: true, value: 82.5 })
    expect(parseGrade('101')).toEqual({ ok: false, error: GRADE_ERROR })
    expect(parseGrade('-3')).toEqual({ ok: false, error: GRADE_ERROR })
    expect(parseGrade('7a')).toEqual({ ok: false, error: GRADE_ERROR })
  })

  it('sets the status from a typed grade', () => {
    expect(applyGrade(EMPTY_ROW, '64')).toEqual({ status: 'passed', grade: '64' })
    expect(applyGrade({ status: 'passed', grade: '64' }, '31')).toEqual({ status: 'failed', grade: '31' })
  })

  it('keeps the status when the grade is cleared or still invalid', () => {
    expect(applyGrade({ status: 'failed', grade: '31' }, '')).toEqual({ status: 'failed', grade: '' })
    expect(applyGrade({ status: 'passed', grade: '' }, '1000')).toEqual({ status: 'passed', grade: '1000' })
  })

  it('does not allow a status that contradicts the grade', () => {
    const row = { status: 'passed' as const, grade: '80' }
    expect(allowedStatuses(row)).toEqual(['none', 'passed'])
    expect(applyStatus(row, 'failed')).toBe(row)
    expect(allowedStatuses({ status: 'passed', grade: '' })).toEqual(['none', 'passed', 'failed'])
    expect(applyStatus({ status: 'passed', grade: '' }, 'failed')).toEqual({ status: 'failed', grade: '' })
  })

  it('clears the grade when the course is marked as not studied', () => {
    expect(applyStatus({ status: 'failed', grade: '20' }, 'none')).toEqual(EMPTY_ROW)
  })
})

describe('diff and payload', () => {
  const baseline = baselineFrom([record(1, 'passed', 90), record(2, 'failed', null), record(9, 'passed', null)])

  it('builds the baseline from the saved records', () => {
    expect(baseline).toEqual({
      1: { status: 'passed', grade: '90' },
      2: { status: 'failed', grade: '' },
      9: { status: 'passed', grade: '' },
    })
  })

  it('lists only edits that differ from the saved state', () => {
    const edits: Drafts = {
      1: { status: 'passed', grade: '90.0' },
      2: { status: 'passed', grade: '' },
      3: { status: 'none', grade: '' },
      4: { status: 'failed', grade: '12' },
      9: EMPTY_ROW,
    }
    expect(changedIds(baseline, edits)).toEqual([2, 4, 9])
  })

  it('sends every studied course, saved or edited, and drops the removed ones', () => {
    const edits: Drafts = {
      2: { status: 'passed', grade: '' },
      4: { status: 'failed', grade: '12' },
      9: EMPTY_ROW,
    }
    expect(buildPayload(baseline, edits)).toEqual({
      courses: [
        { course_id: 1, status: 'passed', grade: 90 },
        { course_id: 2, status: 'passed' },
        { course_id: 4, status: 'failed', grade: 12 },
      ],
    })
  })

  it('keeps records outside the edited table untouched', () => {
    expect(buildPayload(baseline, {}).courses.map((item) => item.course_id)).toEqual([1, 2, 9])
  })

  it('sends an empty list when every course is cleared', () => {
    expect(buildPayload(baseline, { 1: EMPTY_ROW, 2: EMPTY_ROW, 9: EMPTY_ROW })).toEqual({ courses: [] })
  })

  it('reports invalid grades of edited rows', () => {
    expect(gradeErrors({ 4: { status: 'none', grade: '120' }, 5: { status: 'passed', grade: '70' } })).toEqual({
      4: GRADE_ERROR,
    })
  })
})

describe('mapServerErrors', () => {
  const payload = {
    courses: [
      { course_id: 11, status: 'passed' as const, grade: 70 },
      { course_id: 12, status: 'failed' as const },
    ],
  }

  it('maps indexed keys to course rows', () => {
    expect(
      mapServerErrors({ 'courses.1.status': 'الحالة غير صالحة.', 'courses.0.grade': 'العلامة غير صالحة.' }, payload),
    ).toEqual({ rows: { 12: 'الحالة غير صالحة.', 11: 'العلامة غير صالحة.' }, general: [] })
  })

  it('keeps other messages general', () => {
    expect(mapServerErrors({ courses: 'القائمة مطلوبة.', 'courses.7.grade': 'خطأ' }, payload)).toEqual({
      rows: {},
      general: ['القائمة مطلوبة.', 'خطأ'],
    })
  })
})

describe('summarize', () => {
  it('counts passed courses and hours and failed courses', () => {
    expect(
      summarize([
        { credit_hours: 3, status: 'passed' },
        { credit_hours: 4, status: 'passed' },
        { credit_hours: 2, status: 'failed' },
        { credit_hours: 3, status: 'none' },
      ]),
    ).toEqual({ passedCount: 2, passedHours: 7, failedCount: 1 })
  })
})
