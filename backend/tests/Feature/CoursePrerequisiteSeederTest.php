<?php

namespace Tests\Feature;

use App\Models\Course;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CoursePrerequisiteSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_every_prerequisite_link_of_the_catalog_is_seeded(): void
    {
        $this->assertDatabaseCount('course_prerequisite', 32);
    }

    public function test_courses_have_their_prerequisites(): void
    {
        $this->assertPrerequisites('RQF208', ['RQF104']);
        $this->assertPrerequisites('RQITC521', ['RQFE1']);
        $this->assertPrerequisites('RQITC628', ['RQITC523', 'RQITC521']);
        $this->assertPrerequisites('RQITC940', ['RQITC732', 'RQITC733']);
        $this->assertPrerequisites('RQITE049', ['RQITC732']);
    }

    public function test_the_unusual_links_are_kept_as_drawn(): void
    {
        $this->assertPrerequisites('RQITC627', ['RQF106']);
        $this->assertPrerequisites('RQITC734', ['RQF417']);
    }

    public function test_courses_outside_the_table_have_no_prerequisites(): void
    {
        $this->assertPrerequisites('RQF104', []);
        $this->assertPrerequisites('RQITE956', []);
        $this->assertSame(0, Course::where('course_name', 'مشروع التخرج')->sole()->prerequisites()->count());
    }

    public function test_seeding_twice_does_not_duplicate_links(): void
    {
        $this->seed();

        $this->assertDatabaseCount('course_prerequisite', 32);
    }

    private function assertPrerequisites(string $code, array $codes): void
    {
        $this->assertEqualsCanonicalizing(
            $codes,
            Course::where('course_code', $code)->sole()->prerequisites()->pluck('course_code')->all(),
        );
    }
}
