import type { Course } from '../../../api/types'
import { sumCreditHours } from '../../../lib/courses'

export function selectWithinLimit(courses: Course[], limit: number): Course[] {
  const selected: Course[] = []
  let hours = 0
  for (const course of courses) {
    if (hours + course.credit_hours > limit) continue
    selected.push(course)
    hours += course.credit_hours
  }
  return selected
}

export function resolveSelection(courses: Course[], limit: number, chosenIds: number[] | null): Course[] {
  const candidates = chosenIds === null ? courses : courses.filter((course) => chosenIds.includes(course.id))
  return selectWithinLimit(candidates, limit)
}

export function canAdd(course: Course, selected: Course[], limit: number): boolean {
  return sumCreditHours(selected) + course.credit_hours <= limit
}

export function toggleCourse(course: Course, selected: Course[], limit: number): number[] {
  const ids = selected.map((item) => item.id)
  if (ids.includes(course.id)) return ids.filter((id) => id !== course.id)
  return canAdd(course, selected, limit) ? [...ids, course.id] : ids
}
