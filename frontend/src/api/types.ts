/**
 * Types from the shared API contract (docs/api_contract.md, v1).
 * Field names mirror the JSON exactly (snake_case).
 */

export type Role = 'student' | 'admin'
export type AccountStatus = 'pending' | 'approved' | 'rejected'

export interface Specialization {
  id: number
  name: string
  description: string | null
}

export interface StudentProfile {
  university_id: string
  full_name: string
  academic_year: number
  gpa: number | null
  specialization: Specialization | null
  career_path: { id: number; name: string } | null
  student_card_image_url: string
}

export interface User {
  id: number
  role: Role
  account_status: AccountStatus
  email: string | null
  created_at: string
  /** `null` for admins. */
  profile: StudentProfile | null
}
