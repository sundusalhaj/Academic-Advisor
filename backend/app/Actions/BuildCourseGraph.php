<?php

namespace App\Actions;

use App\Models\Course;
use App\Models\StudentCourse;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class BuildCourseGraph
{
    public function handle(User $viewer, ?int $specializationId = null): array
    {
        $profile = $viewer->profile;
        $specializationId ??= $profile?->specialization_id;

        $courses = Course::query()
            ->when($specializationId, fn ($query, $id) => $query->filter(['specialization_id' => $id]))
            ->ordered()
            ->get();

        $courseIds = $courses->pluck('course_id');

        $statuses = $profile
            ? StudentCourse::query()->where('user_id', $profile->user_id)->pluck('status', 'course_id')
            : collect();

        $careerPathCourseIds = $profile?->career_path_id
            ? DB::table('career_path_course')->where('career_path_id', $profile->career_path_id)->pluck('course_id')->flip()
            : collect();

        $nodes = $courses->map(fn (Course $course) => [
            'id' => $course->course_id,
            'code' => $course->course_code,
            'name' => $course->course_name,
            'semester_number' => $course->semester_number,
            'credit_hours' => $course->credit_hours,
            'status' => $statuses[$course->course_id] ?? null,
            'in_career_path' => $careerPathCourseIds->has($course->course_id),
        ]);

        $edges = DB::table('course_prerequisite')
            ->whereIn('course_id', $courseIds)
            ->whereIn('prerequisite_course_id', $courseIds)
            ->orderBy('prerequisite_course_id')
            ->orderBy('course_id')
            ->get()
            ->map(fn (object $edge) => [
                'source' => (int) $edge->prerequisite_course_id,
                'target' => (int) $edge->course_id,
            ]);

        return [
            'nodes' => $nodes->values()->all(),
            'edges' => $edges->values()->all(),
        ];
    }
}
