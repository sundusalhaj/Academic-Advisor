<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\LearningResource;
use App\Models\Skill;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LearningResourceSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_every_skill_has_at_least_two_resources(): void
    {
        $this->assertSame([], Skill::has('resources', '<', 2)->pluck('skill_name')->all());
    }

    public function test_every_core_course_of_a_path_has_a_resource(): void
    {
        $withoutResources = Course::query()
            ->whereRelation('careerPaths', 'career_path_course.relevance_level', 3)
            ->doesntHave('resources')
            ->pluck('course_code');

        $this->assertSame([], $withoutResources->all());
    }

    public function test_every_resource_is_complete_and_linked(): void
    {
        $resources = LearningResource::withCount('skills', 'courses')->get();

        $this->assertCount(count(require database_path('data/learning_resources.php')), $resources);

        foreach ($resources as $resource) {
            $this->assertContains($resource->resource_type, ['video', 'course', 'article', 'book', 'documentation'], $resource->title);
            $this->assertStringStartsWith('https://', $resource->url);
            $this->assertNotEmpty($resource->description, $resource->title);
            $this->assertGreaterThan(0, $resource->skills_count + $resource->courses_count, $resource->title);
        }
    }

    public function test_seeding_twice_does_not_duplicate_rows(): void
    {
        $counts = fn (): array => array_map(
            fn (string $table) => DB::table($table)->count(),
            ['learning_resource', 'skill_resource', 'course_resource'],
        );
        $before = $counts();

        $this->seed();

        $this->assertSame($before, $counts());
    }

    public function test_no_evaluations_are_seeded(): void
    {
        $this->assertDatabaseEmpty('course_evaluation');
        $this->assertDatabaseEmpty('career_path_evaluation');
    }
}
