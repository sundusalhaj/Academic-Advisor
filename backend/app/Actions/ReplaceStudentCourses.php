<?php

namespace App\Actions;

use App\Models\StudentCourse;
use App\Models\StudentProfile;
use Illuminate\Support\Facades\DB;

class ReplaceStudentCourses
{
    public function handle(StudentProfile $profile, array $courses): void
    {
        $rows = [];
        foreach ($courses as $course) {
            $rows[(int) $course['course_id']] = StudentCourse::resultFor($course['status'] ?? null, $course['grade'] ?? null);
        }

        DB::transaction(fn () => $profile->completedCourses()->sync($rows));
    }
}
