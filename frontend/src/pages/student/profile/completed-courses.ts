import type { BulkStudentCoursesPayload, CourseStatus, StudentCourse } from '../../../api/types'
import { normalizeDigits } from '../../../lib/digits'

export const PASS_MARK = 50
export const GRADE_MAX = 100

export type RowStatus = CourseStatus | 'none'

export interface RowDraft {
  status: RowStatus
  grade: string
}

export type Drafts = Record<number, RowDraft>

export const EMPTY_ROW: RowDraft = { status: 'none', grade: '' }

export const GRADE_ERROR = `أدخل علامة بين 0 و${GRADE_MAX}.`

export function statusFromGrade(grade: number): CourseStatus {
  return grade >= PASS_MARK ? 'passed' : 'failed'
}

export type ParsedGrade = { ok: true; value: number | null } | { ok: false; error: string }

export function parseGrade(raw: string): ParsedGrade {
  const value = normalizeDigits(raw)
  if (!value) return { ok: true, value: null }
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return { ok: false, error: GRADE_ERROR }
  const number = Number(value)
  if (number > GRADE_MAX) return { ok: false, error: GRADE_ERROR }
  return { ok: true, value: number }
}

function gradeValue(row: RowDraft): number | null {
  const parsed = parseGrade(row.grade)
  return parsed.ok ? parsed.value : null
}

export function applyGrade(row: RowDraft, raw: string): RowDraft {
  const parsed = parseGrade(raw)
  if (parsed.ok && parsed.value !== null) return { status: statusFromGrade(parsed.value), grade: raw }
  return { status: row.status, grade: raw }
}

export function allowedStatuses(row: RowDraft): RowStatus[] {
  const grade = gradeValue(row)
  if (grade === null) return ['none', 'passed', 'failed']
  return ['none', statusFromGrade(grade)]
}

export function applyStatus(row: RowDraft, status: RowStatus): RowDraft {
  if (status === 'none') return EMPTY_ROW
  if (!allowedStatuses(row).includes(status)) return row
  return { status, grade: row.grade }
}

export function draftFromRecord(record: StudentCourse): RowDraft {
  return { status: record.status, grade: record.grade !== null ? String(record.grade) : '' }
}

export function baselineFrom(records: StudentCourse[]): Drafts {
  return Object.fromEntries(records.map((record) => [record.course.id, draftFromRecord(record)]))
}

export function rowsEqual(a: RowDraft, b: RowDraft): boolean {
  if (a.status !== b.status) return false
  const gradeA = parseGrade(a.grade)
  const gradeB = parseGrade(b.grade)
  if (gradeA.ok && gradeB.ok) return gradeA.value === gradeB.value
  return normalizeDigits(a.grade) === normalizeDigits(b.grade)
}

export function effectiveRow(id: number, baseline: Drafts, edits: Drafts): RowDraft {
  return edits[id] ?? baseline[id] ?? EMPTY_ROW
}

export function changedIds(baseline: Drafts, edits: Drafts): number[] {
  return Object.keys(edits)
    .map(Number)
    .filter((id) => !rowsEqual(edits[id], baseline[id] ?? EMPTY_ROW))
    .sort((a, b) => a - b)
}

export function gradeErrors(edits: Drafts): Record<number, string> {
  const errors: Record<number, string> = {}
  for (const [id, row] of Object.entries(edits)) {
    const parsed = parseGrade(row.grade)
    if (!parsed.ok) errors[Number(id)] = parsed.error
  }
  return errors
}

export function buildPayload(baseline: Drafts, edits: Drafts): BulkStudentCoursesPayload {
  const ids = new Set([...Object.keys(baseline), ...Object.keys(edits)].map(Number))
  const courses: BulkStudentCoursesPayload['courses'] = []
  for (const id of [...ids].sort((a, b) => a - b)) {
    const row = effectiveRow(id, baseline, edits)
    if (row.status === 'none') continue
    const grade = gradeValue(row)
    courses.push(grade !== null ? { course_id: id, status: row.status, grade } : { course_id: id, status: row.status })
  }
  return { courses }
}

export interface MappedErrors {
  rows: Record<number, string>
  general: string[]
}

export function mapServerErrors(
  fieldErrors: Record<string, string>,
  payload: BulkStudentCoursesPayload,
): MappedErrors {
  const result: MappedErrors = { rows: {}, general: [] }
  for (const [key, message] of Object.entries(fieldErrors)) {
    const match = /^courses\.(\d+)(?:\.|$)/.exec(key)
    const item = match ? payload.courses[Number(match[1])] : undefined
    if (item && !(item.course_id in result.rows)) result.rows[item.course_id] = message
    else if (!item) result.general.push(message)
  }
  return result
}

export interface CompletionSummary {
  passedCount: number
  passedHours: number
  failedCount: number
}

export function summarize(rows: { credit_hours: number; status: RowStatus }[]): CompletionSummary {
  const summary: CompletionSummary = { passedCount: 0, passedHours: 0, failedCount: 0 }
  for (const row of rows) {
    if (row.status === 'passed') {
      summary.passedCount += 1
      summary.passedHours += row.credit_hours
    } else if (row.status === 'failed') {
      summary.failedCount += 1
    }
  }
  return summary
}
