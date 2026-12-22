import type { Course, CourseGraphEdge, CourseStatus, StudentCourse } from '../api/types'

export interface SemesterGroup<T extends Course = Course> {
  semester: number
  courses: T[]
  totalHours: number
}

export function sumCreditHours(courses: Pick<Course, 'credit_hours'>[]): number {
  return courses.reduce((total, course) => total + course.credit_hours, 0)
}

export function groupBySemester<T extends Course>(courses: T[]): SemesterGroup<T>[] {
  const groups = new Map<number, T[]>()
  for (const course of courses) {
    const group = groups.get(course.semester_number)
    if (group) group.push(course)
    else groups.set(course.semester_number, [course])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([semester, items]) => ({ semester, courses: items, totalHours: sumCreditHours(items) }))
}

export function countPrerequisites(edges: CourseGraphEdge[]): Map<number, number> {
  const counts = new Map<number, number>()
  for (const edge of edges) counts.set(edge.target, (counts.get(edge.target) ?? 0) + 1)
  return counts
}

export function indexByCourse(records: StudentCourse[]): Map<number, StudentCourse> {
  return new Map(records.map((record) => [record.course.id, record]))
}

export const courseStatusLabels: Record<CourseStatus, string> = {
  passed: 'ناجح',
  failed: 'راسب',
}
