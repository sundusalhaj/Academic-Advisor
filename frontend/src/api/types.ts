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
  is_mine: boolean
}

export interface EvaluationStats {
  count: number
  difficulty: { easy: number; medium: number; hard: number }
  recommended_percentage: number | null
}

export type Term = 'regular' | 'summer'

export interface StudyPlan {
  id: number
  target_semester: number
  term: Term
  total_credit_hours: number
  max_credit_hours: number
  created_at: string
  courses: Course[]
}

export interface ApiResponse<T> {
  data: T
}

export type ForbiddenCode = 'forbidden' | 'account_pending' | 'account_rejected'

export interface ApiErrorBody {
  message?: string
  code?: string
  errors?: Record<string, string[]>
  [extra: string]: unknown
}

export interface RegisterPayload {
  university_id: string
  full_name: string
  academic_year: number
  password: string
  password_confirmation: string
  email?: string
  student_card_image: File
}

export interface RegisterResponse {
  message: string
  data: User
}

export interface LoginPayload {
  login: string
  password: string
}

export interface LoginResult {
  token: string
  user: User
}

export interface CourseFilters {
  semester?: number
  specialization_id?: number
  search?: string
}

export interface CourseDetail extends Course {
  prerequisites: Course[]
  dependents: Course[]
  specializations: Specialization[]
  resources: LearningResource[]
  career_paths: { id: number; name: string; relevance_level: number }[]
  evaluation_stats: EvaluationStats
  my_status: CourseStatus | null
  my_evaluation: Evaluation | null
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
  source: number
  target: number
}

export interface CourseGraph {
  nodes: CourseGraphNode[]
  edges: CourseGraphEdge[]
}

export interface UpdateProfilePayload {
  full_name?: string
  academic_year?: number
  gpa?: number | null
  specialization_id?: number
  career_path_id?: number | null
}

export interface StudentCourseInput {
  status?: CourseStatus
  grade?: number | null
}

export interface BulkStudentCoursesPayload {
  courses: (StudentCourseInput & { course_id: number })[]
}

export interface RecommendedCourse {
  course: Course
  relevance_level: number | null
  recommended_percentage: number | null
}

export interface Recommendations {
  max_credit_hours: number
  courses: RecommendedCourse[]
}

export type ProfileMissingItem = 'gpa' | 'specialization' | 'completed_courses'

export interface ProfileIncompleteError extends ApiErrorBody {
  code: 'profile_incomplete'
  missing: ProfileMissingItem[]
}

export interface RecommendationsQuery {
  term?: Term
}

export interface CreatePlanPayload {
  course_ids?: number[]
  target_semester?: number
  term?: Term
}

export interface CareerPathSkill extends Skill {
  step_order: number
  resources: LearningResource[]
}

export interface CareerPathDetail extends CareerPath {
  skills: CareerPathSkill[]
  courses: { course: Course; relevance_level: number }[]
}

export interface CourseEvaluations {
  stats: EvaluationStats
  items: Evaluation[]
}

export interface EvaluationPayload {
  difficulty: Difficulty
  recommended: boolean
  experience?: string | null
}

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
