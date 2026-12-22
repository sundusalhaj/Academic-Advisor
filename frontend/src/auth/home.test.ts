import { describe, expect, it } from 'vitest'
import { homePathFor, isPathAllowedFor } from './home'

describe('role routing helpers', () => {
  it('sends admins to /admin and students to /', () => {
    expect(homePathFor('admin')).toBe('/admin')
    expect(homePathFor('student')).toBe('/')
  })

  it('keeps each role inside its own area', () => {
    expect(isPathAllowedFor('admin', '/admin/students')).toBe(true)
    expect(isPathAllowedFor('admin', '/courses')).toBe(false)
    expect(isPathAllowedFor('student', '/courses')).toBe(true)
    expect(isPathAllowedFor('student', '/admin')).toBe(false)
    expect(isPathAllowedFor('student', '/administration')).toBe(true)
  })
})
