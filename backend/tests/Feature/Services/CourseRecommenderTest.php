<?php

namespace Tests\Feature\Services;

use App\Models\Course;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Services\CourseRecommender;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class CourseRecommenderTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = $this->readyStudent();
    }

    public function test_only_courses_of_the_students_specialization_are_recommended(): void
    {
        $own = $this->courseFor($this->student);
        Course::factory()->create()->specializations()->attach(Specialization::factory()->create());
        Course::factory()->create();

        $this->assertRecommends([$own]);
    }

    public function test_a_passed_course_is_not_recommended(): void
    {
        $this->passCourse($this->student, $this->courseFor($this->student));

        $this->assertRecommends([]);
    }

    public function test_a_failed_course_is_recommended_again(): void
    {
        $course = $this->courseFor($this->student);
        $this->failCourse($this->student, $course);

        $this->assertRecommends([$course]);
    }

    public function test_every_prerequisite_must_be_passed(): void
    {
        $first = $this->courseFor($this->student, ['semester_number' => 1]);
        $second = $this->courseFor($this->student, ['semester_number' => 2]);
        $course = $this->courseFor($this->student, prerequisites: [$first, $second]);

        $this->assertRecommends([$first, $second]);

        $this->passCourse($this->student, $first);
        $this->assertRecommends([$second]);

        $this->failCourse($this->student, $second);
        $this->assertRecommends([$second]);

        $this->passCourse($this->student, $second);
        $this->assertRecommends([$course]);
    }

    public function test_another_students_passed_courses_do_not_count(): void
    {
        $prerequisite = $this->courseFor($this->student);
        $this->courseFor($this->student, prerequisites: [$prerequisite]);
        $this->passCourse(StudentProfile::factory()->create(), $prerequisite);

        $this->assertRecommends([$prerequisite]);
    }

    public function test_the_earliest_semester_comes_first(): void
    {
        $path = $this->chooseCareerPath($this->student);
        $later = $this->courseFor($this->student, ['semester_number' => 4, 'course_code' => 'A']);
        $earlier = $this->courseFor($this->student, ['semester_number' => 3, 'course_code' => 'B']);
        $path->courses()->attach($later, ['relevance_level' => 5]);
        $this->evaluate($later, true);

        $this->assertRecommends([$earlier, $later]);
    }

    public function test_relevance_to_the_career_path_breaks_a_semester_tie(): void
    {
        $path = $this->chooseCareerPath($this->student);
        $unrelated = $this->courseFor($this->student, ['course_code' => 'A']);
        $low = $this->courseFor($this->student, ['course_code' => 'B']);
        $high = $this->courseFor($this->student, ['course_code' => 'C']);
        $path->courses()->attach([$low->course_id => ['relevance_level' => 1], $high->course_id => ['relevance_level' => 5]]);
        $this->evaluate($unrelated, true);
        $this->evaluate($low, true);

        $this->assertRecommends([$high, $low, $unrelated]);
    }

    public function test_the_relevance_to_another_career_path_is_ignored(): void
    {
        $other = $this->chooseCareerPath($this->student);
        $this->chooseCareerPath($this->student);
        $first = $this->courseFor($this->student, ['course_code' => 'A']);
        $second = $this->courseFor($this->student, ['course_code' => 'B']);
        $other->courses()->attach($second, ['relevance_level' => 5]);

        $this->assertRecommends([$first, $second]);
        $this->assertNull($this->recommendations()[1]['relevance_level']);
    }

    public function test_the_recommended_percentage_breaks_a_relevance_tie(): void
    {
        $unrated = $this->courseFor($this->student, ['course_code' => 'A']);
        $disliked = $this->courseFor($this->student, ['course_code' => 'B']);
        $mixed = $this->courseFor($this->student, ['course_code' => 'C']);
        $liked = $this->courseFor($this->student, ['course_code' => 'D']);
        $this->evaluate($disliked, false);
        $this->evaluate($mixed, true, false);
        $this->evaluate($liked, true);

        $this->assertRecommends([$liked, $mixed, $disliked, $unrated]);
        $this->assertSame([100.0, 50.0, 0.0, null], array_column($this->recommendations(), 'recommended_percentage'));
    }

    public function test_the_code_breaks_the_last_tie_with_missing_codes_at_the_end(): void
    {
        $firstWithoutCode = $this->courseFor($this->student, ['course_code' => null]);
        $secondWithoutCode = $this->courseFor($this->student, ['course_code' => null]);
        $b = $this->courseFor($this->student, ['course_code' => 'RQF302']);
        $a = $this->courseFor($this->student, ['course_code' => 'RQF301']);

        $this->assertRecommends([$a, $b, $firstWithoutCode, $secondWithoutCode]);
    }

    public function test_the_number_of_queries_does_not_grow_with_the_courses(): void
    {
        $this->chooseCareerPath($this->student);
        $this->courseFor($this->student);
        $before = $this->countQueries();

        foreach (range(1, 5) as $ignored) {
            $this->evaluate($this->courseFor($this->student), true);
        }

        $this->assertSame($before, $this->countQueries());
    }

    private function assertRecommends(array $expected): void
    {
        $this->assertSame(
            array_map(fn (Course $course) => $course->course_id, $expected),
            array_map(fn (array $item) => $item['course']->course_id, $this->recommendations()),
        );
    }

    private function recommendations(): array
    {
        return app(CourseRecommender::class)->recommend($this->student)->all();
    }

    private function countQueries(): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->recommendations();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    }
}
