<?php

namespace Tests\Feature\Student;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Specialization;
use App\Models\StudentProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class SeededRecommendationsTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();

        $this->student = StudentProfile::factory()->create([
            'gpa' => 2.5,
            'specialization_id' => Specialization::where('specialization_name', 'هندسة البرمجيات ونظم المعلومات')->sole()->specialization_id,
        ]);

        foreach (Course::where('semester_number', '<=', 4)->get() as $course) {
            $this->passCourse($this->student, $course);
        }
    }

    public function test_the_chosen_career_path_decides_the_relevance(): void
    {
        $this->follow('تطوير الواجهات الخلفية (Backend)');
        $backend = $this->semesterFive();

        $this->assertSame(['RQITC521', 'RQITC522'], array_slice(array_keys($backend), 0, 2));
        $this->assertSame([3, 3], array_slice(array_column($backend, 'relevance_level'), 0, 2));
        $this->assertNull($backend['RQITC524']['relevance_level']);

        $this->follow('الذكاء الصنعي وتعلم الآلة');
        $ai = $this->semesterFive();

        $this->assertSame(['RQITC524', 'RQITC521'], array_slice(array_keys($ai), 0, 2));
        $this->assertSame([3, 2], array_slice(array_column($ai, 'relevance_level'), 0, 2));
        $this->assertNull($ai['RQITC522']['relevance_level']);
    }

    public function test_evaluations_decide_between_equally_relevant_courses(): void
    {
        $this->follow('تطوير الواجهات الخلفية (Backend)');

        $this->evaluateThroughTheApi('RQITC521', [true, false, false]);
        $this->evaluateThroughTheApi('RQITC522', [true, true, false]);

        $courses = $this->semesterFive();

        $this->assertSame(['RQITC522', 'RQITC521'], array_slice(array_keys($courses), 0, 2));
        $this->assertSame([66.7, 33.3], array_slice(array_column($courses, 'recommended_percentage'), 0, 2));
        $this->assertNull($courses['RQITC524']['recommended_percentage']);
    }

    private function follow(string $pathName): void
    {
        $this->student->update(['career_path_id' => CareerPath::where('path_name', $pathName)->sole()->career_path_id]);
    }

    private function evaluateThroughTheApi(string $code, array $answers): void
    {
        $course = Course::where('course_code', $code)->sole();

        foreach ($answers as $recommended) {
            $author = StudentProfile::factory()->create();
            $this->passCourse($author, $course);
            Sanctum::actingAs($author->user);

            $this->putJson("/api/student/courses/{$course->course_id}/evaluation", ['difficulty' => 'medium', 'recommended' => $recommended])->assertOk();
        }
    }

    private function semesterFive(): array
    {
        Sanctum::actingAs($this->student->user->fresh());

        return collect($this->getJson('/api/student/recommendations')->assertOk()->json('data.courses'))
            ->where('course.semester_number', 5)
            ->keyBy('course.code')
            ->all();
    }
}
