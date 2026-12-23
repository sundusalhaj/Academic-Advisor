<?php

namespace Tests\Concerns;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Specialization;
use App\Models\StudentProfile;

trait CreatesAcademicRecords
{
    private function readyStudent(array $attributes = []): StudentProfile
    {
        $student = StudentProfile::factory()->create([
            'gpa' => 2.5,
            'specialization_id' => Specialization::factory()->create()->specialization_id,
            ...$attributes,
        ]);
        $this->passCourse($student, Course::factory()->create(['semester_number' => 1]));

        return $student;
    }

    private function courseFor(StudentProfile $student, array $attributes = [], array $prerequisites = []): Course
    {
        $course = Course::factory()->create(['credit_hours' => 3, 'semester_number' => 3, ...$attributes]);
        $course->specializations()->attach($student->specialization_id);
        $course->prerequisites()->attach(collect($prerequisites)->pluck('course_id'));

        return $course;
    }

    private function passCourse(StudentProfile $student, Course $course): void
    {
        $student->completedCourses()->syncWithoutDetaching([$course->course_id => ['status' => 'passed']]);
    }

    private function failCourse(StudentProfile $student, Course $course): void
    {
        $student->completedCourses()->syncWithoutDetaching([$course->course_id => ['status' => 'failed']]);
    }

    private function evaluate(Course $course, bool ...$recommended): void
    {
        foreach ($recommended as $answer) {
            $course->evaluations()->create([
                'user_id' => StudentProfile::factory()->create()->user_id,
                'difficulty' => 'medium',
                'recommended' => $answer,
            ]);
        }
    }

    private function chooseCareerPath(StudentProfile $student): CareerPath
    {
        $path = CareerPath::create(['path_name' => fake()->unique()->words(2, true), 'description' => 'وصف المسار']);
        $student->update(['career_path_id' => $path->career_path_id]);

        return $path;
    }
}
