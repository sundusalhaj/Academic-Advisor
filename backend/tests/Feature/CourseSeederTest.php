<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Specialization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CourseSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_the_whole_catalog_is_seeded(): void
    {
        $this->assertSame(58, Course::count());
        $this->assertSame(1, Course::whereNull('course_code')->count());
    }

    public function test_each_specialization_has_its_courses(): void
    {
        $this->assertSame(50, $this->specialization('هندسة البرمجيات ونظم المعلومات')->courses()->count());
        $this->assertSame(50, $this->specialization('الذكاء الصنعي')->courses()->count());
        $this->assertSame(50, $this->specialization('الشبكات الحاسوبية')->courses()->count());
    }

    public function test_courses_have_their_catalog_hours_and_semester(): void
    {
        $this->assertCourse('RQF106', 'مدخل إلى البرمجة', 4, 1);
        $this->assertCourse('RQF210', 'أسس الهندسة الكهربائية', 5, 2);
        $this->assertCourse('RQITC043', 'أنظمة الوسائط المتعددة', 3, 10);
        $this->assertCourse('RQITE948', 'هندسة برمجيات 2', 4, 9);
    }

    public function test_faculty_requirements_are_spread_over_the_first_four_years(): void
    {
        $this->assertSame(
            ['RQFE1' => 3, 'RQFE2' => 5, 'RQFE3' => 4, 'RQFE5' => 2, 'RQFE9' => 7],
            Course::where('course_code', 'like', 'RQFE%')->orderBy('course_code')->pluck('semester_number', 'course_code')->all(),
        );
    }

    public function test_the_graduation_project_has_no_code_and_belongs_to_every_specialization(): void
    {
        $project = Course::where('course_name', 'مشروع التخرج')->sole();

        $this->assertNull($project->course_code);
        $this->assertSame(4, $project->credit_hours);
        $this->assertSame(9, $project->semester_number);
        $this->assertSame(3, $project->specializations()->count());
    }

    public function test_specialization_courses_follow_the_catalog(): void
    {
        $this->assertSpecializations('RQF104', ['SE', 'AI', 'NET']);
        $this->assertSpecializations('RQITE947', ['SE']);
        $this->assertSpecializations('RQITE956', ['AI']);
        $this->assertSpecializations('RQITE953', ['NET']);
        $this->assertSpecializations('RQITE050', ['SE', 'NET']);
        $this->assertSpecializations('RQITE051', ['SE', 'AI']);
    }

    public function test_seeding_twice_does_not_duplicate_courses(): void
    {
        $this->seed();

        $this->assertSame(58, Course::count());
        $this->assertDatabaseCount('specialization_course', 150);
    }

    private function assertCourse(string $code, string $name, int $hours, int $semester): void
    {
        $course = Course::where('course_code', $code)->sole();

        $this->assertSame($name, $course->course_name);
        $this->assertSame($hours, $course->credit_hours);
        $this->assertSame($semester, $course->semester_number);
    }

    private function assertSpecializations(string $code, array $keys): void
    {
        $names = ['SE' => 'هندسة البرمجيات ونظم المعلومات', 'AI' => 'الذكاء الصنعي', 'NET' => 'الشبكات الحاسوبية'];

        $this->assertEqualsCanonicalizing(
            array_map(fn (string $key) => $names[$key], $keys),
            Course::where('course_code', $code)->sole()->specializations()->pluck('specialization_name')->all(),
        );
    }

    private function specialization(string $name): Specialization
    {
        return Specialization::where('specialization_name', $name)->sole();
    }
}
