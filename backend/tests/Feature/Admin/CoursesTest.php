<?php

namespace Tests\Feature\Admin;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\LearningResource;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CoursesTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/admin/courses';

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->admin()->create());
    }

    public function test_the_list_holds_every_course_with_its_links_in_catalog_order(): void
    {
        $advanced = Course::factory()->create(['semester_number' => 4]);
        $intro = Course::factory()->create(['semester_number' => 1]);
        $specialization = Specialization::factory()->create();
        $advanced->prerequisites()->attach($intro);
        $advanced->specializations()->attach($specialization);

        $this->getJson(self::URL)
            ->assertOk()
            ->assertJsonPath('data.*.id', [$intro->course_id, $advanced->course_id])
            ->assertJsonPath('data.0.prerequisite_ids', [])
            ->assertJsonPath('data.1', [
                'id' => $advanced->course_id,
                'code' => $advanced->course_code,
                'name' => $advanced->course_name,
                'credit_hours' => $advanced->credit_hours,
                'semester_number' => 4,
                'description' => null,
                'prerequisite_ids' => [$intro->course_id],
                'specialization_ids' => [$specialization->specialization_id],
            ]);
    }

    public function test_the_number_of_queries_does_not_grow_with_the_courses(): void
    {
        $this->chain(2);
        DB::enableQueryLog();
        $this->getJson(self::URL)->assertOk();
        $before = count(DB::getQueryLog());

        $this->chain(3);
        DB::flushQueryLog();
        $this->getJson(self::URL)->assertOk()->assertJsonCount(5, 'data');

        $this->assertCount($before, DB::getQueryLog());
    }

    public function test_a_course_can_be_created_with_its_links(): void
    {
        $prerequisite = Course::factory()->create();
        $specialization = Specialization::factory()->create();

        $response = $this->postJson(self::URL, $this->payload([
            'description' => 'وصف',
            'prerequisite_ids' => [$prerequisite->course_id],
            'specialization_ids' => [$specialization->specialization_id],
        ]))
            ->assertCreated()
            ->assertJsonPath('data.code', 'RQX101')
            ->assertJsonPath('data.name', 'مقرر جديد')
            ->assertJsonPath('data.credit_hours', 3)
            ->assertJsonPath('data.semester_number', 5)
            ->assertJsonPath('data.description', 'وصف')
            ->assertJsonPath('data.prerequisite_ids', [$prerequisite->course_id])
            ->assertJsonPath('data.specialization_ids', [$specialization->specialization_id]);

        $this->getJson(self::URL.'/'.$response->json('data.id'))->assertOk()->assertExactJson($response->json());
    }

    public function test_links_are_optional_when_creating(): void
    {
        $this->postJson(self::URL, $this->payload(['code' => null]))
            ->assertCreated()
            ->assertJsonPath('data.code', null)
            ->assertJsonPath('data.prerequisite_ids', [])
            ->assertJsonPath('data.specialization_ids', []);

        $this->postJson(self::URL, $this->payload(['code' => null, 'name' => 'مقرر آخر']))->assertCreated();
    }

    public function test_an_update_replaces_the_links_that_were_sent(): void
    {
        [$first, $second, $course] = Course::factory()->count(3)->create();
        [$specialization, $other] = Specialization::factory()->count(2)->create();
        $course->prerequisites()->attach($first);
        $course->specializations()->attach($specialization);
        $url = self::URL."/{$course->course_id}";

        $own = ['code' => $course->course_code, 'name' => $course->course_name];

        $this->putJson($url, $this->payload([...$own, 'prerequisite_ids' => [$second->course_id]]))
            ->assertOk()
            ->assertJsonPath('data.credit_hours', 3)
            ->assertJsonPath('data.prerequisite_ids', [$second->course_id])
            ->assertJsonPath('data.specialization_ids', [$specialization->specialization_id]);

        $this->putJson($url, $this->payload([...$own, 'prerequisite_ids' => [], 'specialization_ids' => [$other->specialization_id]]))
            ->assertOk()
            ->assertJsonPath('data.prerequisite_ids', [])
            ->assertJsonPath('data.specialization_ids', [$other->specialization_id]);
    }

    public function test_invalid_fields_are_rejected(): void
    {
        $existing = Course::factory()->create();

        $this->postJson(self::URL, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'credit_hours', 'semester_number'])
            ->assertJsonMissingValidationErrors('code');

        $this->postJson(self::URL, [
            'code' => $existing->course_code,
            'name' => $existing->course_name,
            'credit_hours' => 7,
            'semester_number' => 11,
            'prerequisite_ids' => [$existing->course_id, $existing->course_id, 999],
            'specialization_ids' => [999],
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'code', 'name', 'credit_hours', 'semester_number',
            'prerequisite_ids.0', 'prerequisite_ids.2', 'specialization_ids.0',
        ]);

        $this->postJson(self::URL, $this->payload(['credit_hours' => 0, 'semester_number' => 0, 'prerequisite_ids' => 5]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['credit_hours', 'semester_number', 'prerequisite_ids']);

        $this->assertSame(1, Course::count());
    }

    public function test_a_course_cannot_require_itself(): void
    {
        [$course] = $this->chain(1);

        $this->putJson(self::URL."/{$course->course_id}", $this->payload(['prerequisite_ids' => [$course->course_id]]))
            ->assertUnprocessable()
            ->assertJsonPath('errors.prerequisite_ids.0', 'لا يمكن أن يكون المقرر متطلباً سابقاً لنفسه.');

        $this->assertDatabaseEmpty('course_prerequisite');
    }

    public function test_a_direct_cycle_is_rejected_and_nothing_is_saved(): void
    {
        [$first, $second] = $this->chain(2);

        $this->putJson(self::URL."/{$first->course_id}", $this->payload(['prerequisite_ids' => [$second->course_id]]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('prerequisite_ids');

        $this->assertSame($first->course_name, $first->refresh()->course_name);
        $this->assertSame(0, $first->prerequisites()->count());
    }

    public function test_an_indirect_cycle_is_rejected(): void
    {
        [$first, , , $last] = $this->chain(4);
        $unrelated = Course::factory()->create();

        $this->putJson(self::URL."/{$first->course_id}", $this->payload([
            'prerequisite_ids' => [$unrelated->course_id, $last->course_id],
        ]))
            ->assertUnprocessable()
            ->assertJsonPath('errors.prerequisite_ids.0', "لا يمكن إضافة «{$last->course_name}» كمتطلب سابق لأنه يعتمد على هذا المقرر.");

        $this->assertDatabaseCount('course_prerequisite', 3);
    }

    public function test_two_routes_to_the_same_prerequisite_are_not_a_cycle(): void
    {
        [$first, $second, $third] = $this->chain(3);

        $this->putJson(self::URL."/{$third->course_id}", $this->payload([
            'prerequisite_ids' => [$first->course_id, $second->course_id],
        ]))->assertOk();
    }

    public function test_an_unused_course_is_deleted_with_its_own_links(): void
    {
        [$intro, $course] = $this->chain(2);
        $course->specializations()->attach(Specialization::factory()->create());
        $course->careerPaths()->attach(
            CareerPath::create(['path_name' => 'Backend', 'description' => '...']),
            ['relevance_level' => 3],
        );
        $course->resources()->attach(LearningResource::create(['title' => 'Book', 'resource_type' => 'book', 'url' => 'https://example.com']));

        $this->deleteJson(self::URL."/{$course->course_id}")->assertNoContent();

        $this->assertModelMissing($course);
        $this->assertModelExists($intro);
        foreach (['course_prerequisite', 'specialization_course', 'career_path_course', 'course_resource'] as $table) {
            $this->assertDatabaseEmpty($table);
        }
    }

    public function test_a_course_in_use_is_not_deleted(): void
    {
        [$course] = $this->chain(3);
        [$student, $other] = StudentProfile::factory()->count(2)->create();
        $course->students()->attach([$student->user_id, $other->user_id], ['status' => 'passed']);
        $student->studyPlans()->create(['target_semester' => 2, 'total_credit_hours' => 3])->courses()->attach($course);
        $student->courseEvaluations()->create(['course_id' => $course->course_id, 'difficulty' => 'easy', 'recommended' => true]);

        $response = $this->deleteJson(self::URL."/{$course->course_id}")
            ->assertConflict()
            ->assertJsonPath('code', 'in_use')
            ->assertJsonPath('usage', ['students' => 2, 'plans' => 1, 'evaluations' => 1, 'prerequisite_for' => 1]);

        $this->assertStringContainsString($course->course_name, $response->json('message'));
        $this->assertModelExists($course);
        $this->assertDatabaseCount('student_course', 2);
        $this->assertDatabaseCount('study_plan_course', 1);
        $this->assertDatabaseCount('course_evaluation', 1);
        $this->assertDatabaseCount('course_prerequisite', 2);
    }

    public function test_usage_lists_only_what_blocks_the_deletion(): void
    {
        [$course] = $this->chain(2);

        $this->deleteJson(self::URL."/{$course->course_id}")
            ->assertConflict()
            ->assertJsonPath('usage', ['prerequisite_for' => 1]);
    }

    public function test_an_unknown_course_is_not_found(): void
    {
        $this->getJson(self::URL.'/999')->assertNotFound();
        $this->putJson(self::URL.'/999', $this->payload())->assertNotFound();
        $this->deleteJson(self::URL.'/999')->assertNotFound();
    }

    private function chain(int $length): array
    {
        $courses = Course::factory()->count($length)->create()->all();

        for ($i = 1; $i < $length; $i++) {
            $courses[$i]->prerequisites()->attach($courses[$i - 1]);
        }

        return $courses;
    }

    private function payload(array $overrides = []): array
    {
        return ['code' => 'RQX101', 'name' => 'مقرر جديد', 'credit_hours' => 3, 'semester_number' => 5, ...$overrides];
    }
}
