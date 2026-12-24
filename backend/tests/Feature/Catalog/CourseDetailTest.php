<?php

namespace Tests\Feature\Catalog;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\CourseEvaluation;
use App\Models\LearningResource;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseDetailTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_the_course_detail_requires_authentication(): void
    {
        $this->getJson('/api/courses/'.$this->course('RQITC521')->course_id)->assertUnauthorized();
    }

    public function test_an_unknown_course_is_not_found(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/99999')
            ->assertNotFound()
            ->assertJsonPath('message', 'العنصر المطلوب غير موجود');
    }

    public function test_the_detail_lists_prerequisites_dependents_and_specializations(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $course = $this->course('RQITC521');

        $response = $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.id', $course->course_id)
            ->assertJsonPath('data.code', 'RQITC521')
            ->assertJsonPath('data.name', 'خوارزميات وبنى المعطيات')
            ->assertJsonPath('data.credit_hours', 3)
            ->assertJsonPath('data.semester_number', 5)
            ->assertJsonCount(3, 'data.specializations');

        $this->assertSame(['RQFE1'], collect($response->json('data.prerequisites'))->pluck('code')->all());
        $this->assertSame(['RQITC625', 'RQITC628', 'RQITC837'], collect($response->json('data.dependents'))->pluck('code')->all());
    }

    public function test_an_admin_has_no_personal_status(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/'.$this->course('RQF104')->course_id)
            ->assertOk()
            ->assertJsonPath('data.my_status', null)
            ->assertJsonPath('data.my_evaluation', null)
            ->assertJsonPath('data.can_evaluate', false);
    }

    public function test_evaluation_stats_are_empty_without_evaluations(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/'.$this->course('RQF104')->course_id)
            ->assertOk()
            ->assertJsonPath('data.evaluation_stats', [
                'count' => 0,
                'difficulty' => ['easy' => 0, 'medium' => 0, 'hard' => 0],
                'recommended_percentage' => null,
            ]);
    }

    public function test_a_student_who_passed_the_course_can_evaluate_it(): void
    {
        $course = $this->course('RQF104');
        $student = $this->student();
        $student->completedCourses()->attach($course, ['status' => 'passed', 'grade' => 75]);

        $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.my_status', 'passed')
            ->assertJsonPath('data.can_evaluate', true)
            ->assertJsonPath('data.my_evaluation', null);
    }

    public function test_a_student_who_failed_the_course_cannot_evaluate_it(): void
    {
        $course = $this->course('RQF104');
        $this->student()->completedCourses()->attach($course, ['status' => 'failed', 'grade' => 30]);

        $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.my_status', 'failed')
            ->assertJsonPath('data.can_evaluate', false);
    }

    public function test_another_students_status_is_not_shown(): void
    {
        $course = $this->course('RQF104');
        StudentProfile::factory()->create()->completedCourses()->attach($course, ['status' => 'passed']);
        $this->student();

        $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.my_status', null)
            ->assertJsonPath('data.can_evaluate', false);
    }

    public function test_evaluation_stats_and_my_evaluation_are_computed(): void
    {
        $course = $this->course('RQF104');
        $student = $this->student();
        $this->evaluate($course, $student, 'easy', true);
        $this->evaluate($course, StudentProfile::factory()->create(), 'hard', true);
        $this->evaluate($course, StudentProfile::factory()->create(), 'hard', false);

        $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.evaluation_stats', [
                'count' => 3,
                'difficulty' => ['easy' => 33.3, 'medium' => 0, 'hard' => 66.7],
                'recommended_percentage' => 66.7,
            ])
            ->assertJsonPath('data.my_evaluation.difficulty', 'easy')
            ->assertJsonPath('data.my_evaluation.recommended', true)
            ->assertJsonPath('data.my_evaluation.course_id', $course->course_id)
            ->assertJsonPath('data.my_evaluation.is_mine', true);
    }

    public function test_a_course_without_links_has_empty_lists(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/'.$this->course('RQF105')->course_id)
            ->assertOk()
            ->assertJsonPath('data.resources', [])
            ->assertJsonPath('data.career_paths', []);
    }

    public function test_the_seeded_career_paths_are_listed_most_relevant_first(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $response = $this->getJson('/api/courses/'.$this->course('RQITC625')->course_id)->assertOk();

        $this->assertSame([
            ['تطوير الواجهات الخلفية (Backend)', 3],
            ['تحليل البيانات', 3],
            ['تطوير تطبيقات الموبايل', 2],
            ['تطوير الواجهات الأمامية (Frontend)', 1],
        ], array_map(fn (array $path) => [$path['name'], $path['relevance_level']], $response->json('data.career_paths')));
    }

    public function test_linked_resources_and_career_paths_are_listed(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $course = $this->course('RQF105');
        $resource = LearningResource::create(['title' => 'SQL', 'resource_type' => 'video', 'url' => 'https://example.com/sql']);
        $course->resources()->attach($resource);
        $low = CareerPath::create(['path_name' => 'Frontend', 'description' => 'UI']);
        $high = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        $course->careerPaths()->attach([$low->career_path_id => ['relevance_level' => 2], $high->career_path_id => ['relevance_level' => 3]]);

        $this->getJson("/api/courses/{$course->course_id}")
            ->assertOk()
            ->assertJsonPath('data.resources.0', [
                'id' => $resource->resource_id,
                'title' => 'SQL',
                'resource_type' => 'video',
                'url' => 'https://example.com/sql',
                'description' => null,
            ])
            ->assertJsonPath('data.career_paths', [
                ['id' => $high->career_path_id, 'name' => 'Backend', 'relevance_level' => 3],
                ['id' => $low->career_path_id, 'name' => 'Frontend', 'relevance_level' => 2],
            ]);
    }

    private function course(string $code): Course
    {
        return Course::where('course_code', $code)->sole();
    }

    private function student(): StudentProfile
    {
        $profile = StudentProfile::factory()->create();
        Sanctum::actingAs($profile->user);

        return $profile;
    }

    private function evaluate(Course $course, StudentProfile $student, string $difficulty, bool $recommended): void
    {
        CourseEvaluation::create([
            'user_id' => $student->user_id,
            'course_id' => $course->course_id,
            'difficulty' => $difficulty,
            'recommended' => $recommended,
        ]);
    }
}
