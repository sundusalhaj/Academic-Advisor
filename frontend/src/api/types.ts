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

export interface Course {
  id: number
  code: string | null
  name: string
  credit_hours: number
  semester_number: number
  description: string | null
}

export type CourseStatus = 'passed' | 'failed'

export interface StudentCourse {
  course: Course
  status: CourseStatus
  grade: number | null
  updated_at: string
}

/** Values used by the seed: "video" | "course" | "article" | "book" | "documentation". */
export type ResourceType = 'video' | 'course' | 'article' | 'book' | 'documentation' | (string & {})

export interface LearningResource {
  id: number
  title: string
  resource_type: ResourceType
  url: string
  description: string | null
}

export interface Skill {
  id: number
  name: string
  description: string
}

export interface CareerPath {
  id: number
  name: string
  description: string
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Evaluation {
  id: number
  course_id: number
  difficulty: Difficulty
  recommended: boolean
  experience: string | null
  created_at: string
  updated_at: string
  /** Authors are anonymous to other students. */
  is_mine: boolean
}

export interface EvaluationStats {
  count: number
  /** Percentages 0–100 with one decimal. */
  difficulty: { easy: number; medium: number; hard: number }
  /** `null` when `count` is 0. */
  recommended_percentage: number | null
}

export interface StudyPlan {
  id: number
  target_semester: number
  total_credit_hours: number
  max_credit_hours: number
  created_at: string
  courses: Course[]
}

// ---------------------------------------------------------------------------
// Envelopes and errors
// ---------------------------------------------------------------------------

/** Every endpoint wraps its payload in `data`. */
export interface ApiResponse<T> {
  data: T
}

export type ForbiddenCode = 'forbidden' | 'account_pending' | 'account_rejected'

/** Body of a 4xx response. `errors` only on 422, `code` on 403/409. */
export interface ApiErrorBody {
  message?: string
  code?: string
  errors?: Record<string, string[]>
  [extra: string]: unknown
}

// ---------------------------------------------------------------------------
// 1. Auth
// ---------------------------------------------------------------------------

export interface RegisterPayload {
  university_id: string
  full_name: string
  academic_year: number
  password: string
  password_confirmation: string
  /** Optional; omitted from the request when empty. */
  email?: string
  student_card_image: File
}

export interface RegisterResponse {
  message: string
  data: User
}

export interface LoginPayload {
  /** University id for students, email for admins. */
  login: string
  password: string
}

export interface LoginResult {
  token: string
  user: User
}

// ---------------------------------------------------------------------------
// 2. Catalog
// ---------------------------------------------------------------------------

export interface CourseFilters {
  semester?: number
  specialization_id?: number
  search?: string
}

export interface CourseDetail extends Course {
  /** Courses required before this one. */
  prerequisites: Course[]
  /** Courses that require this one. */
  dependents: Course[]
  specializations: Specialization[]
  resources: LearningResource[]
  career_paths: { id: number; name: string; relevance_level: number }[]
  evaluation_stats: EvaluationStats
  /** For students; `null` for admins or when not entered. */
  my_status: CourseStatus | null
  my_evaluation: Evaluation | null
  /** The student passed this course. */
  can_evaluate: boolean
}

export interface CourseGraphNode {
  id: number
  code: string | null
  name: string
  semester_number: number
  credit_hours: number
  status: CourseStatus | null
  in_career_path: boolean
}

export interface CourseGraphEdge {
  /** Prerequisite course id. */
  source: number
  /** Dependent course id. */
  target: number
}

export interface CourseGraph {
  nodes: CourseGraphNode[]
  edges: CourseGraphEdge[]
}

// ---------------------------------------------------------------------------
// 3. Student academic profile
// ---------------------------------------------------------------------------

export interface UpdateProfilePayload {
  full_name?: string
  academic_year?: number
  /** 0–4, two decimals. */
  gpa?: number | null
  specialization_id?: number
  career_path_id?: number | null
}

export interface StudentCourseInput {
  status?: CourseStatus
  /** 0–100. When given, the server derives `status` from it. */
  grade?: number | null
}

export interface BulkStudentCoursesPayload {
  courses: (StudentCourseInput & { course_id: number })[]
}

// ---------------------------------------------------------------------------
// 4. Recommendations and plans
// ---------------------------------------------------------------------------

export interface RecommendedCourse {
  course: Course
  relevance_level: number | null
  recommended_percentage: number | null
}

export interface Recommendations {
  max_credit_hours: number
  /** Already ordered by the server. */
  courses: RecommendedCourse[]
}

export type ProfileMissingItem = 'gpa' | 'specialization' | 'completed_courses'

/** 409 body of `GET /student/recommendations`. */
export interface ProfileIncompleteError extends ApiErrorBody {
  code: 'profile_incomplete'
  missing: ProfileMissingItem[]
}

export interface CreatePlanPayload {
  course_ids?: number[]
  target_semester?: number
}

// ---------------------------------------------------------------------------
// 5. Career paths and evaluations
// ---------------------------------------------------------------------------

export interface CareerPathSkill extends Skill {
  step_order: number
  resources: LearningResource[]
}

export interface CareerPathDetail extends CareerPath {
  /** Ordered by `step_order`. */
  skills: CareerPathSkill[]
  courses: { course: Course; relevance_level: number }[]
}

export interface CourseEvaluations {
  stats: EvaluationStats
  /** Newest first. */
  items: Evaluation[]
}

export interface EvaluationPayload {
  difficulty: Difficulty
  recommended: boolean
  experience?: string | null
}

// ---------------------------------------------------------------------------
// 6. Admin
// ---------------------------------------------------------------------------

export interface AdminEvaluation extends Evaluation {
  course: Course
  student: { id: number; full_name: string; university_id: string }
}

export interface AdminDashboard {
  students: { pending: number; approved: number; rejected: number }
  courses: number
  evaluations: number
  plans: number
}
