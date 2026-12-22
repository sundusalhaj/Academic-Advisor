<?php

namespace App\Actions;

use App\Models\Course;
use App\Models\StudentCourse;
use App\Models\StudentProfile;

class SaveStudentCourse
{
    public function handle(StudentProfile $profile, Course $course, array $data): Course
    {
        $profile->completedCourses()->syncWithoutDetaching([
            $course->course_id => StudentCourse::resultFor($data['status'] ?? null, $data['grade'] ?? null),
        ]);

        return $profile->completedCourses()->whereKey($course->course_id)->firstOrFail();
    }
}
