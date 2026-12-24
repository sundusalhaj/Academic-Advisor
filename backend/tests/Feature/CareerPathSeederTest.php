<?php

namespace Tests\Feature;

use App\Models\CareerPath;
use App\Models\Skill;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CareerPathSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_every_path_and_skill_has_a_description(): void
    {
        $this->assertSame(7, CareerPath::count());
        $this->assertSame(40, Skill::count());
        $this->assertSame(0, CareerPath::where('description', '')->count());
        $this->assertSame(0, Skill::where('description', '')->count());
    }

    public function test_the_steps_of_every_path_are_continuous_from_one(): void
    {
        foreach (CareerPath::with('skills')->get() as $path) {
            $steps = $path->skills->map(fn (Skill $skill) => (int) $skill->pivot->step_order)->all();

            $this->assertNotEmpty($steps, $path->path_name);
            $this->assertSame(range(1, count($steps)), $steps, $path->path_name);
        }
    }

    public function test_every_entry_of_the_data_file_is_linked_once(): void
    {
        foreach (require database_path('data/career_paths.php') as $row) {
            $path = CareerPath::where('path_name', $row['name'])->sole();

            $this->assertSame($row['skills'], $path->skills->pluck('skill_name')->all());

            foreach ($row['courses'] as $level => $codes) {
                $this->assertContains($level, [1, 2, 3]);
                $this->assertEqualsCanonicalizing(
                    $codes,
                    $path->courses()->wherePivot('relevance_level', $level)->pluck('course_code')->all(),
                    $path->path_name,
                );
            }
        }
    }

    public function test_every_skill_belongs_to_a_path(): void
    {
        $this->assertSame([], Skill::doesntHave('careerPaths')->pluck('skill_name')->all());
    }

    public function test_a_skill_with_the_same_name_is_shared_between_paths(): void
    {
        $this->assertSame(3, Skill::where('skill_name', 'Git وإدارة الإصدارات')->sole()->careerPaths()->count());
    }

    public function test_seeding_twice_does_not_duplicate_rows(): void
    {
        $counts = fn (): array => array_map(
            fn (string $table) => DB::table($table)->count(),
            ['career_path', 'skill', 'career_path_skill', 'career_path_course'],
        );
        $before = $counts();

        $this->seed();

        $this->assertSame($before, $counts());
    }
}
