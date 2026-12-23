<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class RecommendationsTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private const URL = '/api/student/recommendations';

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = $this->readyStudent();
        Sanctum::actingAs($this->student->user);
    }

    public function test_only_approved_students_get_recommendations(): void
    {
        Sanctum::actingAs(StudentProfile::factory()->for(User::factory()->pending())->create()->user);
        $this->getJson(self::URL)->assertForbidden()->assertJsonPath('code', 'account_pending');

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson(self::URL)->assertForbidden()->assertJsonPath('code', 'forbidden');
    }

    public function test_guests_get_401(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson(self::URL)->assertUnauthorized();
    }

    public function test_the_response_uses_the_contract_shape(): void
    {
        $path = $this->chooseCareerPath($this->student);
        $rated = $this->courseFor($this->student, ['course_code' => 'RQF313', 'course_name' => 'رياضيات 3']);
        $plain = $this->courseFor($this->student, ['course_code' => 'RQF314']);
        $path->courses()->attach($rated, ['relevance_level' => 4]);
        $this->evaluate($rated, true, true, false);

        $this->getJson(self::URL)
            ->assertOk()
            ->assertExactJson(['data' => [
                'max_credit_hours' => 18,
                'courses' => [
                    [
                        'course' => [
                            'id' => $rated->course_id,
                            'code' => 'RQF313',
                            'name' => 'رياضيات 3',
                            'credit_hours' => 3,
                            'semester_number' => 3,
                            'description' => null,
                        ],
                        'relevance_level' => 4,
                        'recommended_percentage' => 66.7,
                    ],
                    [
                        'course' => [
                            'id' => $plain->course_id,
                            'code' => 'RQF314',
                            'name' => $plain->course_name,
                            'credit_hours' => 3,
                            'semester_number' => 3,
                            'description' => null,
                        ],
                        'relevance_level' => null,
                        'recommended_percentage' => null,
                    ],
                ],
            ]]);
    }

    public function test_the_list_is_empty_when_nothing_is_eligible(): void
    {
        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.courses', []);
    }

    public static function limits(): array
    {
        return [
            '1.99 in the default term' => ['', 1.99, 12],
            '2.00 in a regular term' => ['?term=regular', 2.00, 18],
            '2.99 in a regular term' => ['?term=regular', 2.99, 18],
            '3.00 in a regular term' => ['?term=regular', 3.00, 21],
            '1.99 in summer' => ['?term=summer', 1.99, 9],
            '3.00 in summer' => ['?term=summer', 3.00, 9],
        ];
    }

    #[DataProvider('limits')]
    public function test_the_credit_hour_limit_follows_the_term_and_the_gpa(string $query, float $gpa, int $expected): void
    {
        $this->student->update(['gpa' => $gpa]);

        $this->getJson(self::URL.$query)->assertOk()->assertJsonPath('data.max_credit_hours', $expected);
    }

    public function test_an_unknown_term_is_rejected(): void
    {
        $this->getJson(self::URL.'?term=winter')
            ->assertUnprocessable()
            ->assertJsonPath('errors.term.0', 'قيمة نوع الفصل غير صالحة.');
    }

    public function test_an_incomplete_profile_lists_everything_missing(): void
    {
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        $this->getJson(self::URL)
            ->assertConflict()
            ->assertExactJson([
                'message' => 'يرجى استكمال بياناتك الأكاديمية أولاً',
                'code' => 'profile_incomplete',
                'missing' => ['gpa', 'specialization', 'completed_courses'],
            ]);
    }

    public function test_only_the_missing_data_is_listed(): void
    {
        $this->student->update(['gpa' => null]);
        $this->getJson(self::URL)->assertConflict()->assertJsonPath('missing', ['gpa']);

        $this->student->update(['gpa' => 0, 'specialization_id' => null]);
        Sanctum::actingAs($this->student->user->fresh());
        $this->getJson(self::URL)->assertConflict()->assertJsonPath('missing', ['specialization']);
    }

    public function test_a_failed_course_counts_as_a_course_record(): void
    {
        $this->student->completedCourses()->detach();
        $this->getJson(self::URL)->assertConflict()->assertJsonPath('missing', ['completed_courses']);

        $this->failCourse($this->student, Course::factory()->create());
        $this->getJson(self::URL)->assertOk();
    }
}
