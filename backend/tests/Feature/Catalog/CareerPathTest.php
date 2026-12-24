<?php

namespace Tests\Feature\Catalog;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\LearningResource;
use App\Models\Skill;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CareerPathTest extends TestCase
{
    use RefreshDatabase;

    public function test_career_paths_require_authentication(): void
    {
        $this->getJson('/api/career-paths')->assertUnauthorized();
        $this->getJson('/api/career-paths/1')->assertUnauthorized();
    }

    public function test_an_unknown_path_is_not_found(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/career-paths/999')->assertNotFound()->assertJsonPath('message', 'العنصر المطلوب غير موجود');
        $this->getJson('/api/career-paths/abc')->assertNotFound();
    }

    public function test_paths_are_listed_for_students(): void
    {
        $path = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        $this->getJson('/api/career-paths')
            ->assertOk()
            ->assertExactJson(['data' => [
                ['id' => $path->career_path_id, 'name' => 'Backend', 'description' => 'Server side'],
            ]]);
    }

    public function test_the_detail_uses_the_contract_shape_and_order(): void
    {
        $path = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        $second = Skill::create(['skill_name' => 'Laravel', 'description' => 'Framework']);
        $first = Skill::create(['skill_name' => 'SQL', 'description' => 'Queries']);
        $path->skills()->attach([$second->skill_id => ['step_order' => 2], $first->skill_id => ['step_order' => 1]]);
        $resource = LearningResource::create(['title' => 'SQL', 'resource_type' => 'course', 'url' => 'https://example.com/sql', 'description' => 'درس']);
        $first->resources()->attach($resource);

        $useful = Course::factory()->create(['semester_number' => 1]);
        $coreLate = Course::factory()->create(['semester_number' => 7]);
        $coreEarly = Course::factory()->create(['semester_number' => 6]);
        $path->courses()->attach([
            $useful->course_id => ['relevance_level' => 1],
            $coreLate->course_id => ['relevance_level' => 3],
            $coreEarly->course_id => ['relevance_level' => 3],
        ]);
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        $courseItem = fn (Course $course, int $level): array => [
            'course' => [
                'id' => $course->course_id,
                'code' => $course->course_code,
                'name' => $course->course_name,
                'credit_hours' => $course->credit_hours,
                'semester_number' => $course->semester_number,
                'description' => $course->description,
            ],
            'relevance_level' => $level,
        ];

        $this->getJson("/api/career-paths/{$path->career_path_id}")
            ->assertOk()
            ->assertExactJson(['data' => [
                'id' => $path->career_path_id,
                'name' => 'Backend',
                'description' => 'Server side',
                'skills' => [
                    [
                        'id' => $first->skill_id,
                        'name' => 'SQL',
                        'description' => 'Queries',
                        'step_order' => 1,
                        'resources' => [[
                            'id' => $resource->resource_id,
                            'title' => 'SQL',
                            'resource_type' => 'course',
                            'url' => 'https://example.com/sql',
                            'description' => 'درس',
                        ]],
                    ],
                    ['id' => $second->skill_id, 'name' => 'Laravel', 'description' => 'Framework', 'step_order' => 2, 'resources' => []],
                ],
                'courses' => [$courseItem($coreEarly, 3), $courseItem($coreLate, 3), $courseItem($useful, 1)],
            ]]);
    }

    public function test_every_seeded_path_opens_with_a_constant_number_of_queries(): void
    {
        $this->seed();
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        $paths = $this->getJson('/api/career-paths')->assertOk()->assertJsonCount(7, 'data')->json('data');

        foreach ($paths as $path) {
            DB::enableQueryLog();
            DB::flushQueryLog();

            $detail = $this->getJson("/api/career-paths/{$path['id']}")->assertOk()->json('data');

            $this->assertCount(4, DB::getQueryLog());
            $this->assertNotEmpty($detail['courses']);

            foreach ($detail['skills'] as $skill) {
                $this->assertGreaterThanOrEqual(2, count($skill['resources']), $skill['name']);
            }
        }
    }
}
