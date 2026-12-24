# Academic Advisor: API contract (v1)

This is the shared contract between the backend (Laravel) and the frontend (React + TS). Both sides build against it.

## Conventions

- **Base URL:** `/api`.
- **Format:** JSON request and response bodies, with `Accept: application/json`. File upload is the exception: `multipart/form-data`.
- **Auth:** `Authorization: Bearer <token>` (Laravel Sanctum personal access tokens).
- **Naming:** field names are snake_case. API ids are named `id`, whatever the DB column is called.

### Errors

| Status | Meaning | Body |
|---|---|---|
| 401 | Not authenticated | `{ "message": "Unauthenticated." }` |
| 403 | Authenticated but not allowed | `{ "message": "...", "code": "forbidden" \| "account_pending" \| "account_rejected" }` |
| 404 | Not found | `{ "message": "..." }` |
| 409 | Business-rule conflict | `{ "message": "...", "code": "<code>", ...extra }` |
| 422 | Validation failed (standard Laravel shape) | `{ "message": "...", "errors": { "field": ["..."] } }` |

### Rules

- Messages shown to the user are Arabic and come from the backend. The frontend displays `message` and `errors[...]` as they are.
- List endpoints return `{ "data": [...] }`.
- Single-object endpoints return `{ "data": {...} }`.
- Admin endpoints are under `/api/admin/*` and require `role=admin`.
- Student endpoints are under `/api/student/*` and require `role=student` and `account_status=approved`.

## Shared resources (shapes)

```ts
type Role = "student" | "admin";
type AccountStatus = "pending" | "approved" | "rejected";

interface Specialization { id: number; name: string; description: string | null; }

interface Course {
  id: number; code: string | null; name: string;
  credit_hours: number; semester_number: number; description: string | null;
}

interface StudentProfile {
  university_id: string; full_name: string; academic_year: number;
  gpa: number | null;
  specialization: Specialization | null;
  career_path: { id: number; name: string } | null;
  student_card_image_url: string;
}

interface User {
  id: number; role: Role; account_status: AccountStatus;
  email: string | null; created_at: string;
  profile: StudentProfile | null;   // null for admin
}

type CourseStatus = "passed" | "failed";
interface StudentCourse { course: Course; status: CourseStatus; grade: number | null; updated_at: string; }

interface LearningResource { id: number; title: string; resource_type: string; url: string; description: string | null; }
// resource_type values used by the seed: "video" | "course" | "article" | "book" | "documentation"

interface Skill { id: number; name: string; description: string; }
interface CareerPath { id: number; name: string; description: string; }

type Difficulty = "easy" | "medium" | "hard";
interface Evaluation {
  id: number; course_id: number; difficulty: Difficulty; recommended: boolean;
  experience: string | null; created_at: string; updated_at: string;
  is_mine: boolean;              // authors are anonymous to other students
}
interface EvaluationStats {
  count: number;
  difficulty: { easy: number; medium: number; hard: number };   // percentages 0–100, 1 decimal
  recommended_percentage: number | null;                         // null when count = 0
}

type Term = "regular" | "summer";
interface StudyPlan {
  id: number; target_semester: number; term: Term; total_credit_hours: number;
  max_credit_hours: number; created_at: string; courses: Course[];
}
```

## 1. Auth (batch 1)

### `POST /api/auth/register`

- **Body:** multipart.

  | Field | Rule |
  |---|---|
  | `university_id` | required, string, max 20, unique |
  | `full_name` | required, max 100 |
  | `academic_year` | required, integer 1–5 |
  | `password` | required, min 8, confirmed |
  | `password_confirmation` | required |
  | `student_card_image` | required, image jpg/jpeg/png, max 4 MB |
  | `email` | optional, email, unique |

- **201:** `{ "message": "تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير", "data": User }`. Status is `pending`, and **no token** is returned.
- **422:** duplicate `university_id` gives the error message `"الرقم الجامعي مسجل مسبقاً"`.

### `POST /api/auth/login`

- **Body:** `{ login, password }`. `login` is the `university_id` for students, or the email for admins.
- **200:** `{ "data": { "token": string, "user": User } }`.
- **422:** wrong credentials (`errors.login`).
- **403:** `code: account_pending` or `code: account_rejected`, with no token.

### Other auth endpoints

| Endpoint | Response |
|---|---|
| `POST /api/auth/logout` (auth) | 204 |
| `GET /api/auth/me` (auth) | `{ data: User }` |

## 2. Catalog (batch 2)

### Lists

| Endpoint | Response |
|---|---|
| `GET /api/specializations` (auth) | `{ data: Specialization[] }` |
| `GET /api/courses?semester=&specialization_id=&search=` (auth) | `{ data: Course[] }`, ordered by semester then code |

### `GET /api/courses/{id}` (auth)

Returns `{ data: CourseDetail }`:

```ts
interface CourseDetail extends Course {
  prerequisites: Course[];          // courses required before this one
  dependents: Course[];             // courses that require this one
  specializations: Specialization[];
  resources: LearningResource[];    // filled in batch 4 (empty array before)
  career_paths: { id: number; name: string; relevance_level: number }[]; // batch 4
  evaluation_stats: EvaluationStats;                                       // batch 4
  my_status: CourseStatus | null;   // for students; null for admin / not entered
  my_evaluation: Evaluation | null; // batch 4
  can_evaluate: boolean;            // student passed it
}
```

### `GET /api/courses/graph?specialization_id=` (auth)

Default is the student's specialization. Returns:

```ts
{ data: {
  nodes: { id: number; code: string | null; name: string; semester_number: number; credit_hours: number;
           status: CourseStatus | null; in_career_path: boolean }[];
  edges: { source: number; target: number }[];   // source = prerequisite, target = course
} }
```

## 3. Student academic profile (batch 2)

### `GET /api/student/profile`

Returns `{ data: User }`.

### `PUT /api/student/profile`

- **Body:** `{ full_name?, academic_year?, gpa?, specialization_id?, career_path_id? }`.
- `gpa` is between 0 and 4 with 2 decimals.
- `career_path_id` can be null.
- **200:** `{ data: User }`.

### Completed courses

| Endpoint | Body / response |
|---|---|
| `GET /api/student/courses` | `{ data: StudentCourse[] }` |
| `PUT /api/student/courses` | Bulk replace. Body `{ courses: { course_id, status?, grade? }[] }`. Returns `{ data: StudentCourse[] }` |
| `PUT /api/student/courses/{course_id}` | Upsert one. Body `{ status?, grade? }`. Returns `{ data: StudentCourse }` |
| `DELETE /api/student/courses/{course_id}` | 204 |

**Rules for `status` and `grade`:**
- `grade` is 0–100.
- If `grade` is given, `status` is derived (`grade >= 50` means `passed`, otherwise `failed`), and a contradicting `status` gives 422.
- If `grade` is absent, `status` is required.
- Only passed courses satisfy prerequisites.

## 4. Recommendations and plans (batch 3)

### `GET /api/student/recommendations?term=regular|summer`

`term` is optional and defaults to `regular`.

**200:**

```ts
{ data: {
  max_credit_hours: number;
  courses: { course: Course; relevance_level: number | null; recommended_percentage: number | null }[];  // already ordered
} }
```

**Filter.** A course is listed only if all of these hold:
- All of its prerequisites are passed.
- It is not already passed.
- It belongs to the student's specialization.

**Order:**
1. `semester_number` ascending.
2. Then `relevance_level` to the student's career path, descending (null last).
3. Then `recommended_percentage`, descending (null last).
4. Then `code`.

**Credit hour limit:** comes from `config/advisor.php`, kept in one place.

| Term | GPA | Max hours |
|---|---|---|
| `regular` | gpa < 2.00 | 12 |
| `regular` | gpa ≥ 3.00 | 21 |
| `regular` | otherwise | 18 |
| `summer` | any | 9 |

**409** `code: "profile_incomplete"`, `missing: ("gpa" | "specialization" | "completed_courses")[]`, when the gpa, the specialization or every completed course is missing.

### `POST /api/student/plans`

**Body:** `{ course_ids?: number[], target_semester?: number, term?: "regular" | "summer" }`. `term` defaults to `regular`, and the limit used is that term's limit.

**If `course_ids` is omitted,** the server auto-fills from the recommendations in order. It adds each course that still fits under `max_credit_hours`, skipping any that would exceed it.

**If `course_ids` is given,** each course must be in the current recommendations, and the total must be ≤ `max_credit_hours`. Otherwise it returns 422:

| Problem | Error key |
|---|---|
| A course is unknown or not in the recommendations | `course_ids.{index}` |
| The same course is sent twice | `course_ids.{index}` |
| The total is over the limit | `course_ids` |
| The list is empty | `course_ids` |

**`target_semester` default:** the highest `semester_number` among passed courses + 1, capped at 10.

**201:** `{ data: StudyPlan }`.

**409:**
- `code: "profile_incomplete"` with `missing`, as for the recommendations.
- `code: "no_eligible_courses"`, when `course_ids` is omitted and there is no course to fill the plan with. No plan is saved.

### Saved plans

`max_credit_hours` is not stored with the plan. It is computed from the plan's `term` and the student's **current** GPA, so it can later be lower than `total_credit_hours`.

| Endpoint | Response |
|---|---|
| `GET /api/student/plans` | `{ data: StudyPlan[] }`, newest first |
| `GET /api/student/plans/{id}` | `{ data: StudyPlan }`. Returns 404 if the plan isn't the student's own |
| `DELETE /api/student/plans/{id}` | 204. Returns 404 if the plan isn't the student's own |

## 5. Career paths and evaluations (batch 4)

### Career paths (auth)

| Endpoint | Response |
|---|---|
| `GET /api/career-paths` | `{ data: CareerPath[] }` |
| `GET /api/career-paths/{id}` | `{ data: CareerPath & { skills: (Skill & { step_order: number; resources: LearningResource[] })[]; courses: { course: Course; relevance_level: number }[] } }`. Skills are ordered by `step_order` |

### Evaluations

| Endpoint | Body / response |
|---|---|
| `GET /api/courses/{id}/evaluations` (auth) | `{ data: { stats: EvaluationStats; items: Evaluation[] } }`, newest first |
| `PUT /api/student/courses/{course_id}/evaluation` | Upsert own. Body `{ difficulty, recommended, experience? }`. Returns `{ data: Evaluation }` |
| `DELETE /api/student/courses/{course_id}/evaluation` | 204 |

**Evaluation rules:**
- Allowed only if the student has `passed` that course. Otherwise it returns 409 `code: "course_not_passed"`.
- Each student has one evaluation per course.

**`relevance_level` scale:** 3 = أساسي (core), 2 = مهم (important), 1 = مفيد (useful).

**After a course stops being passed** (the student edits their record), an existing evaluation is kept, but it can no longer be edited until the course is passed again.

**Details:**
- `experience` is trimmed, at most 1000 characters; blank becomes null. `PUT` replaces the whole evaluation (omitting `experience` clears it) and always returns 200.
- `DELETE` returns 404 when there is no evaluation, and works even if the course is no longer passed.
- Path courses are ordered by relevance (highest first), then semester, then code.

## 6. Admin (batch 5)

### Students

| Endpoint | Response |
|---|---|
| `GET /api/admin/students?status=pending\|approved\|rejected` | `{ data: User[] }` |
| `POST /api/admin/students/{id}/approve` | `{ data: User }` |
| `POST /api/admin/students/{id}/reject` | `{ data: User }` |

### CRUD (index / store / show / update / destroy)

| Endpoint | Extra fields |
|---|---|
| `/api/admin/courses` | `prerequisite_ids: number[]`, `specialization_ids: number[]` |
| `/api/admin/specializations` | none |
| `/api/admin/skills` | `resource_ids: number[]` |
| `/api/admin/resources` | `skill_ids: number[]`, `course_ids: number[]` |
| `/api/admin/career-paths` | `skills: { skill_id, step_order }[]`, `courses: { course_id, relevance_level }[]` |

### Evaluations and dashboard

| Endpoint | Response |
|---|---|
| `GET /api/admin/evaluations?course_id=` | `{ data: (Evaluation & { course: Course; student: { id, full_name, university_id } })[] }` |
| `DELETE /api/admin/evaluations/{id}` | 204 |
| `GET /api/admin/dashboard` | `{ data: { students: { pending, approved, rejected }, courses, evaluations, plans } }` |

### Admin rules

**Access:** every `/api/admin/*` route needs an admin token; a student gets 403.

**Students**
- Ordered newest first. Optional `search` matches the name or university ID. `status` is optional.
- Approve works from `pending` or `rejected`, reject from `pending` or `approved`. Repeating the current state is a no-op returning 200.
- Rejecting revokes all of the student's tokens. An id that is not a student gives 404.

**CRUD responses**
- `index` and `show` return the entity in its shared shape plus the extra fields above, so an edit form needs no second request. `store` returns 201 and `update` 200, both `{ data: <same shape as show> }`. `destroy` returns 204.
- `index` also returns usage counts: `students_count` for specializations and career paths, `skills_count` and `courses_count` for career paths, `career_paths_count` for skills.
- `PUT` sends the whole record. Relation arrays replace the stored ones; an omitted relation array is left as it is.

**Validation (422)**
- Names are required and unique; `course_code` is unique but may be null. `credit_hours` 1-6, `semester_number` 1-10.
- Resource `url` must be `http` or `https`. `resource_type` is one of the shared values.
- `relevance_level` is 1, 2 or 3. `step_order` values are distinct; the server stores them as 1..n in the order given.
- A course cannot be its own prerequisite, and prerequisites cannot form a cycle (error key `prerequisite_ids`).

**Deleting a record in use:** 409 `code: "in_use"` with a clear Arabic message and `usage: { <relation>: count }` (non-zero counts only). Nothing is deleted.

| Record | Blocked by (`usage` keys) |
|---|---|
| Course | `students`, `plans`, `evaluations`, `prerequisite_for` |
| Specialization | `students`, `courses` |
| Career path | `students` |
| Skill | `career_paths` |
| Resource | never blocked; its links are removed |
