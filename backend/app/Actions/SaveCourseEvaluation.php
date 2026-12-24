<?php

namespace App\Actions;

use App\Exceptions\ApiException;
use App\Models\Course;
use App\Models\CourseEvaluation;
use App\Models\StudentProfile;

class SaveCourseEvaluation
{
    public function handle(StudentProfile $student, Course $course, array $data): CourseEvaluation
    {
        if (! $student->hasPassed($course)) {
            throw ApiException::courseNotPassed();
        }

        return $student->courseEvaluations()->updateOrCreate(['course_id' => $course->course_id], [
            'difficulty' => $data['difficulty'],
            'recommended' => $data['recommended'],
            'experience' => $data['experience'] ?? null,
        ]);
    }
}
