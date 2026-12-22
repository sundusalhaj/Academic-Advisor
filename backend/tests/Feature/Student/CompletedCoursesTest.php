<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CompletedCoursesTest extends TestCase
{
    use RefreshDatabase;

    private const CONTRADICTION = 'الحالة لا تتوافق مع العلامة، فالنجاح يكون بعلامة 50 فما فوق.';

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = StudentProfile::factory()->create();
        Sanctum::actingAs($this->student->user);
    }

    public function test_a_pending_student_cannot_manage_courses(): void
    {
        $course = Course::factory()->create();
        Sanctum::actingAs(StudentProfile::factory()->for(User::factory()->pending())->create()->user);

        $this->getJson('/api/student/courses')->assertForbidden()->assertJsonPath('code', 'account_pending');
        $this->putJson('/api/student/courses', ['courses' => []])->assertForbidden();
        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'passed'])->assertForbidden();
        $this->deleteJson("/api/student/courses/{$course->course_id}")->assertForbidden();
    }

    public function test_an_admin_cannot_manage_courses(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/student/courses')->assertForbidden()->assertJsonPath('code', 'forbidden');
    }

    public function test_the_list_uses_the_student_course_shape_in_catalog_order(): void
    {
        $later = Course::factory()->create(['course_code' => 'RQF208', 'semester_number' => 2]);
        $first = Course::factory()->create(['course_code' => 'RQF104', 'semester_number' => 1, 'course_name' => 'رياضيات 1', 'credit_hours' => 3]);
        $this->student->completedCourses()->attach([
            $later->course_id => ['status' => 'failed', 'grade' => 40],
            $first->course_id => ['status' => 'passed', 'grade' => null],
        ]);

        $response = $this->getJson('/api/student/courses')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.course', [
                'id' => $first->course_id,
                'code' => 'RQF104',
                'name' => 'رياضيات 1',
                'credit_hours' => 3,
                'semester_number' => 1,
                'description' => null,
            ])
            ->assertJsonPath('data.0.status', 'passed')
            ->assertJsonPath('data.0.grade', null)
            ->assertJsonPath('data.1.status', 'failed')
            ->assertJsonPath('data.1.grade', 40);

        $this->assertNotNull($response->json('data.0.updated_at'));
    }

    public function test_the_list_only_holds_the_students_own_courses(): void
    {
        StudentProfile::factory()->create()->completedCourses()->attach(Course::factory()->create(), ['status' => 'passed']);

        $this->getJson('/api/student/courses')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_the_status_is_derived_from_the_grade(): void
    {
        $course = Course::factory()->create();

        $this->putJson("/api/student/courses/{$course->course_id}", ['grade' => 50])
            ->assertOk()
            ->assertJsonPath('data.course.id', $course->course_id)
            ->assertJsonPath('data.status', 'passed')
            ->assertJsonPath('data.grade', 50);

        $this->putJson("/api/student/courses/{$course->course_id}", ['grade' => 49.5])
            ->assertOk()
            ->assertJsonPath('data.status', 'failed')
            ->assertJsonPath('data.grade', 49.5);

        $this->assertDatabaseCount('student_course', 1);
        $this->assertDatabaseHas('student_course', ['user_id' => $this->student->user_id, 'course_id' => $course->course_id, 'status' => 'failed']);
    }

    public function test_a_matching_status_with_a_grade_is_accepted(): void
    {
        $course = Course::factory()->create();

        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'passed', 'grade' => 88])
            ->assertOk()
            ->assertJsonPath('data.status', 'passed');
    }

    public function test_a_status_without_a_grade_is_stored_as_is(): void
    {
        $course = Course::factory()->create();
        $this->student->completedCourses()->attach($course, ['status' => 'passed', 'grade' => 70]);

        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'failed'])
            ->assertOk()
            ->assertJsonPath('data.status', 'failed')
            ->assertJsonPath('data.grade', null);
    }

    public function test_a_status_contradicting_the_grade_is_rejected(): void
    {
        $course = Course::factory()->create();

        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'passed', 'grade' => 30])
            ->assertUnprocessable()
            ->assertJsonPath('errors.status.0', self::CONTRADICTION);

        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'failed', 'grade' => 50])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->assertDatabaseCount('student_course', 0);
    }

    public function test_the_status_is_required_without_a_grade(): void
    {
        $course = Course::factory()->create();

        $this->putJson("/api/student/courses/{$course->course_id}", [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.status.0', 'حقل الحالة مطلوب عند غياب العلامة.');
    }

    public function test_invalid_status_and_grade_are_rejected(): void
    {
        $course = Course::factory()->create();

        $this->putJson("/api/student/courses/{$course->course_id}", ['status' => 'excellent', 'grade' => 101])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status', 'grade']);

        $this->putJson("/api/student/courses/{$course->course_id}", ['grade' => -1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['grade']);
    }

    public function test_an_unknown_course_is_not_found_for_a_single_course(): void
    {
        $this->putJson('/api/student/courses/99999', ['status' => 'passed'])->assertNotFound();
        $this->deleteJson('/api/student/courses/99999')->assertNotFound();
    }

    public function test_bulk_replace_replaces_the_whole_list(): void
    {
        [$kept, $removed, $added] = Course::factory()->count(3)->create();
        $this->student->completedCourses()->attach([
            $kept->course_id => ['status' => 'failed', 'grade' => 20],
            $removed->course_id => ['status' => 'passed'],
        ]);

        $this->putJson('/api/student/courses', ['courses' => [
            ['course_id' => $kept->course_id, 'grade' => 65],
            ['course_id' => $added->course_id, 'status' => 'failed'],
        ]])
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->assertEqualsCanonicalizing(
            [$kept->course_id => 'passed', $added->course_id => 'failed'],
            $this->student->completedCourses()->get()->mapWithKeys(fn (Course $c) => [$c->course_id => $c->pivot->status])->all(),
        );
        $this->assertSame(65.0, $this->student->completedCourses()->whereKey($kept->course_id)->first()->pivot->grade);
    }

    public function test_bulk_replace_with_an_empty_list_clears_every_course(): void
    {
        $this->student->completedCourses()->attach(Course::factory()->create(), ['status' => 'passed']);

        $this->putJson('/api/student/courses', ['courses' => []])
            ->assertOk()
            ->assertExactJson(['data' => []]);

        $this->assertDatabaseCount('student_course', 0);
    }

    public function test_bulk_replace_rejects_duplicate_courses(): void
    {
        $course = Course::factory()->create();

        $this->putJson('/api/student/courses', ['courses' => [
            ['course_id' => $course->course_id, 'status' => 'passed'],
            ['course_id' => $course->course_id, 'status' => 'failed'],
        ]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['courses.0.course_id', 'courses.1.course_id'])
            ->assertJsonPath('errors', fn (array $errors) => $errors['courses.0.course_id'][0] === 'قيمة المقرر مكررة.');

        $this->assertDatabaseCount('student_course', 0);
    }

    public function test_bulk_replace_rejects_unknown_courses_and_keeps_the_old_list(): void
    {
        $course = Course::factory()->create();
        $this->student->completedCourses()->attach($course, ['status' => 'passed']);

        $this->putJson('/api/student/courses', ['courses' => [
            ['course_id' => 99999, 'status' => 'passed'],
        ]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['courses.0.course_id']);

        $this->assertDatabaseCount('student_course', 1);
    }

    public function test_bulk_replace_checks_each_status_and_grade(): void
    {
        [$a, $b, $c] = Course::factory()->count(3)->create();

        $this->putJson('/api/student/courses', ['courses' => [
            ['course_id' => $a->course_id, 'status' => 'passed', 'grade' => 10],
            ['course_id' => $b->course_id],
            ['course_id' => $c->course_id, 'grade' => 75],
        ]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['courses.0.status', 'courses.1.status'])
            ->assertJsonMissingValidationErrors(['courses.2.status', 'courses.2.grade'])
            ->assertJsonPath('errors', fn (array $errors) => $errors['courses.0.status'][0] === self::CONTRADICTION);
    }

    public function test_the_courses_field_is_required_for_bulk_replace(): void
    {
        $this->putJson('/api/student/courses', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['courses']);
    }

    public function test_a_course_is_removed(): void
    {
        $course = Course::factory()->create();
        $this->student->completedCourses()->attach($course, ['status' => 'passed']);

        $this->deleteJson("/api/student/courses/{$course->course_id}")->assertNoContent();

        $this->assertDatabaseCount('student_course', 0);
    }

    public function test_removing_a_course_that_was_not_entered_is_not_found(): void
    {
        $course = Course::factory()->create();
        StudentProfile::factory()->create()->completedCourses()->attach($course, ['status' => 'passed']);

        $this->deleteJson("/api/student/courses/{$course->course_id}")->assertNotFound();

        $this->assertDatabaseCount('student_course', 1);
    }
}
