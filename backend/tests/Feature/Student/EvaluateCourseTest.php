<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\CourseEvaluation;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class EvaluateCourseTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private const VALID = ['difficulty' => 'medium', 'recommended' => true];

    private StudentProfile $student;

    private Course $course;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = StudentProfile::factory()->create();
        $this->course = Course::factory()->create();
        $this->passCourse($this->student, $this->course);
        Sanctum::actingAs($this->student->user);
    }

    public function test_only_approved_students_can_evaluate(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->putJson($this->url(), self::VALID)->assertForbidden()->assertJsonPath('code', 'forbidden');
        $this->deleteJson($this->url())->assertForbidden();

        Sanctum::actingAs(StudentProfile::factory()->for(User::factory()->pending())->create()->user);
        $this->putJson($this->url(), self::VALID)->assertForbidden()->assertJsonPath('code', 'account_pending');
    }

    public function test_guests_get_401(): void
    {
        $this->app['auth']->forgetGuards();

        $this->putJson($this->url(), self::VALID)->assertUnauthorized();
        $this->deleteJson($this->url())->assertUnauthorized();
    }

    public function test_a_student_evaluates_a_passed_course(): void
    {
        $response = $this->putJson($this->url(), ['difficulty' => 'hard', 'recommended' => false, 'experience' => '  مقرر يحتاج إلى تدريب عملي  '])
            ->assertOk()
            ->assertJsonPath('data.course_id', $this->course->course_id)
            ->assertJsonPath('data.difficulty', 'hard')
            ->assertJsonPath('data.recommended', false)
            ->assertJsonPath('data.experience', 'مقرر يحتاج إلى تدريب عملي')
            ->assertJsonPath('data.is_mine', true);

        $this->assertDatabaseHas('course_evaluation', [
            'evaluation_id' => $response->json('data.id'),
            'user_id' => $this->student->user_id,
        ]);
        $this->getJson("/api/courses/{$this->course->course_id}")
            ->assertJsonPath('data.my_evaluation', $response->json('data'))
            ->assertJsonPath('data.evaluation_stats.count', 1);
    }

    public function test_evaluating_again_replaces_the_evaluation(): void
    {
        $first = $this->putJson($this->url(), [...self::VALID, 'experience' => 'رأي أول'])->assertOk()->json('data');

        $this->travel(1)->hours();
        $second = $this->putJson($this->url(), ['difficulty' => 'easy', 'recommended' => false])->assertOk()->json('data');

        $this->assertSame($first['id'], $second['id']);
        $this->assertSame($first['created_at'], $second['created_at']);
        $this->assertNotSame($first['updated_at'], $second['updated_at']);
        $this->assertSame(['easy', false, null], [$second['difficulty'], $second['recommended'], $second['experience']]);
        $this->assertDatabaseCount('course_evaluation', 1);
    }

    public function test_an_evaluation_does_not_touch_another_students(): void
    {
        $this->evaluate($this->course, false);

        $this->putJson($this->url(), self::VALID)->assertOk();
        $this->assertDatabaseCount('course_evaluation', 2);

        $this->deleteJson($this->url())->assertNoContent();
        $this->assertFalse(CourseEvaluation::sole()->recommended);
    }

    public function test_an_empty_experience_becomes_null(): void
    {
        $this->putJson($this->url(), [...self::VALID, 'experience' => '   '])->assertOk()->assertJsonPath('data.experience', null);
    }

    public function test_the_experience_length_is_limited(): void
    {
        $this->putJson($this->url(), [...self::VALID, 'experience' => str_repeat('ن', 1000)])->assertOk();
        $this->putJson($this->url(), [...self::VALID, 'experience' => str_repeat('ن', 1001)])
            ->assertUnprocessable()
            ->assertJsonPath('errors.experience.0', 'يجب ألا يتجاوز طول وصف التجربة 1000 محرفاً.');
    }

    public static function invalidInput(): array
    {
        return [
            'no difficulty' => [['recommended' => true], 'difficulty', 'حقل مستوى الصعوبة مطلوب.'],
            'unknown difficulty' => [['difficulty' => 'extreme', 'recommended' => true], 'difficulty', 'قيمة مستوى الصعوبة غير صالحة.'],
            'no recommendation' => [['difficulty' => 'easy'], 'recommended', 'يرجى تحديد إن كنت تنصح بالمقرر.'],
            'text recommendation' => [['difficulty' => 'easy', 'recommended' => 'maybe'], 'recommended', 'يرجى تحديد إن كنت تنصح بالمقرر.'],
        ];
    }

    #[DataProvider('invalidInput')]
    public function test_invalid_input_is_rejected(array $input, string $field, string $message): void
    {
        $this->putJson($this->url(), $input)->assertUnprocessable()->assertJsonPath("errors.{$field}.0", $message);
    }

    public function test_a_course_that_is_not_passed_cannot_be_evaluated(): void
    {
        $failed = Course::factory()->create();
        $this->failCourse($this->student, $failed);

        foreach ([$failed, Course::factory()->create()] as $course) {
            $this->putJson($this->url($course), self::VALID)
                ->assertConflict()
                ->assertExactJson(['message' => 'يمكنك تقييم المقررات التي نجحت بها فقط', 'code' => 'course_not_passed']);
        }

        $this->assertDatabaseEmpty('course_evaluation');
    }

    public function test_an_evaluation_survives_when_the_course_is_no_longer_passed(): void
    {
        $this->putJson($this->url(), self::VALID)->assertOk();
        $this->failCourse($this->student, $this->course);

        $this->putJson($this->url(), ['difficulty' => 'hard', 'recommended' => false])->assertConflict();
        $this->getJson("/api/courses/{$this->course->course_id}")
            ->assertJsonPath('data.can_evaluate', false)
            ->assertJsonPath('data.my_evaluation.difficulty', 'medium');

        $this->deleteJson($this->url())->assertNoContent();
        $this->assertDatabaseEmpty('course_evaluation');
    }

    public function test_deleting_without_an_evaluation_is_not_found(): void
    {
        $this->evaluate($this->course, true);

        $this->deleteJson($this->url())->assertNotFound()->assertJsonPath('message', 'العنصر المطلوب غير موجود');
        $this->assertDatabaseCount('course_evaluation', 1);
    }

    public function test_an_unknown_course_is_not_found(): void
    {
        $this->putJson('/api/student/courses/999/evaluation', self::VALID)->assertNotFound();
        $this->deleteJson('/api/student/courses/999/evaluation')->assertNotFound();
    }

    private function url(?Course $course = null): string
    {
        return '/api/student/courses/'.($course ?? $this->course)->course_id.'/evaluation';
    }
}
