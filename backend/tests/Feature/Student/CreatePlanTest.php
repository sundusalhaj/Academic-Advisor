<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\StudentProfile;
use App\Models\StudyPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class CreatePlanTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private const URL = '/api/student/plans';

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = $this->readyStudent();
        Sanctum::actingAs($this->student->user);
    }

    public function test_a_pending_student_cannot_create_a_plan(): void
    {
        Sanctum::actingAs(StudentProfile::factory()->for(User::factory()->pending())->create()->user);

        $this->postJson(self::URL)->assertForbidden()->assertJsonPath('code', 'account_pending');
    }

    public function test_an_incomplete_profile_is_rejected(): void
    {
        $this->courseFor($this->student);
        $this->student->update(['gpa' => null]);

        $this->postJson(self::URL)
            ->assertConflict()
            ->assertJsonPath('code', 'profile_incomplete')
            ->assertJsonPath('missing', ['gpa']);
        $this->assertDatabaseCount('study_plan', 0);
    }

    public function test_an_automatic_plan_uses_the_contract_shape(): void
    {
        $course = $this->courseFor($this->student, ['course_code' => 'RQF313', 'course_name' => 'رياضيات 3']);

        $response = $this->postJson(self::URL)->assertCreated();

        $plan = StudyPlan::sole();
        $this->assertSame($this->student->user_id, $plan->user_id);
        $this->assertNotNull($response->json('data.created_at'));
        $response->assertExactJson(['data' => [
            'id' => $plan->plan_id,
            'target_semester' => 2,
            'term' => 'regular',
            'total_credit_hours' => 3,
            'max_credit_hours' => 18,
            'created_at' => $plan->created_at->toISOString(),
            'courses' => [[
                'id' => $course->course_id,
                'code' => 'RQF313',
                'name' => 'رياضيات 3',
                'credit_hours' => 3,
                'semester_number' => 3,
                'description' => null,
            ]],
        ]]);
    }

    public function test_automatic_fill_skips_a_course_that_does_not_fit_and_adds_a_later_smaller_one(): void
    {
        $this->student->update(['gpa' => 1.5]);
        $first = $this->courseFor($this->student, ['course_code' => 'A', 'credit_hours' => 5]);
        $second = $this->courseFor($this->student, ['course_code' => 'B', 'credit_hours' => 5]);
        $this->courseFor($this->student, ['course_code' => 'C', 'credit_hours' => 3]);
        $small = $this->courseFor($this->student, ['course_code' => 'D', 'credit_hours' => 2]);
        $this->courseFor($this->student, ['course_code' => 'E', 'credit_hours' => 2]);

        $this->postJson(self::URL)
            ->assertCreated()
            ->assertJsonPath('data.total_credit_hours', 12)
            ->assertJsonPath('data.max_credit_hours', 12)
            ->assertJsonPath('data.courses.*.id', [$first->course_id, $second->course_id, $small->course_id]);
    }

    public function test_automatic_fill_follows_the_recommendation_order(): void
    {
        $path = $this->chooseCareerPath($this->student);
        $this->courseFor($this->student, ['course_code' => 'A', 'credit_hours' => 5]);
        $relevant = $this->courseFor($this->student, ['course_code' => 'B', 'credit_hours' => 5]);
        $path->courses()->attach($relevant, ['relevance_level' => 5]);

        $this->postJson(self::URL, ['term' => 'summer'])
            ->assertCreated()
            ->assertJsonPath('data.courses.*.id', [$relevant->course_id]);
    }

    public static function limits(): array
    {
        return [
            'regular 1.99' => ['regular', 1.99, 12],
            'regular 2.00' => ['regular', 2.00, 18],
            'regular 2.99' => ['regular', 2.99, 18],
            'regular 3.00' => ['regular', 3.00, 21],
            'summer 1.99' => ['summer', 1.99, 9],
            'summer 3.00' => ['summer', 3.00, 9],
        ];
    }

    #[DataProvider('limits')]
    public function test_automatic_fill_reaches_exactly_the_limit(string $term, float $gpa, int $limit): void
    {
        $this->student->update(['gpa' => $gpa]);
        foreach (range(1, 8) as $ignored) {
            $this->courseFor($this->student, ['credit_hours' => 3]);
        }

        $this->postJson(self::URL, ['term' => $term])
            ->assertCreated()
            ->assertJsonPath('data.term', $term)
            ->assertJsonPath('data.max_credit_hours', $limit)
            ->assertJsonPath('data.total_credit_hours', $limit);
    }

    public function test_an_empty_plan_is_not_saved(): void
    {
        $this->postJson(self::URL)
            ->assertConflict()
            ->assertExactJson([
                'message' => 'لا توجد مقررات متاحة لإضافتها إلى الخطة حالياً',
                'code' => 'no_eligible_courses',
            ]);
        $this->assertDatabaseCount('study_plan', 0);
    }

    public function test_the_target_semester_follows_the_latest_passed_course(): void
    {
        $this->courseFor($this->student);
        $this->passCourse($this->student, Course::factory()->create(['semester_number' => 5]));
        $this->failCourse($this->student, Course::factory()->create(['semester_number' => 7]));

        $this->postJson(self::URL)->assertCreated()->assertJsonPath('data.target_semester', 6);
    }

    public function test_the_target_semester_is_capped_at_ten(): void
    {
        $this->courseFor($this->student);
        $this->passCourse($this->student, Course::factory()->create(['semester_number' => 10]));

        $this->postJson(self::URL)->assertCreated()->assertJsonPath('data.target_semester', 10);
    }

    public function test_the_target_semester_is_one_when_nothing_is_passed(): void
    {
        $this->student->completedCourses()->detach();
        $this->failCourse($this->student, $this->courseFor($this->student));

        $this->postJson(self::URL)->assertCreated()->assertJsonPath('data.target_semester', 1);
    }

    public function test_the_target_semester_can_be_chosen(): void
    {
        $this->courseFor($this->student);

        $this->postJson(self::URL, ['target_semester' => 4])->assertCreated()->assertJsonPath('data.target_semester', 4);
    }

    public function test_invalid_target_semester_and_term_are_rejected(): void
    {
        $this->postJson(self::URL, ['target_semester' => 11, 'term' => 'winter'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.target_semester.0', 'يجب أن تكون قيمة الفصل المستهدف بين 1 و 10.')
            ->assertJsonPath('errors.term.0', 'قيمة نوع الفصل غير صالحة.');
    }
}
