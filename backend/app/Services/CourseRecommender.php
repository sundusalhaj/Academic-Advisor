<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Course;
use App\Models\StudentCourse;
use App\Models\StudentProfile;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CourseRecommender
{
    public function __construct(private readonly EvaluationStatistics $statistics) {}

    public function recommend(StudentProfile $student): Collection
    {
        if ($missing = $student->missingAcademicData()) {
            throw ApiException::profileIncomplete($missing);
        }

        $courses = $this->eligibleCourses($student);
        $relevance = $this->relevanceLevels($student);
        $statistics = $this->statistics->forCourses($courses->modelKeys());

        return $courses
            ->toBase()
            ->map(fn (Course $course) => [
                'course' => $course,
                'relevance_level' => $relevance[$course->course_id] ?? null,
                'recommended_percentage' => $statistics[$course->course_id]['recommended_percentage'],
            ])
            ->sort(fn (array $a, array $b) => $this->sortKey($a) <=> $this->sortKey($b))
            ->values();
    }

    private function eligibleCourses(StudentProfile $student): EloquentCollection
    {
        $passedIds = StudentCourse::query()
            ->where('user_id', $student->user_id)
            ->where('status', StudentCourse::STATUS_PASSED)
            ->pluck('course_id');

        return Course::query()
            ->whereRelation('specializations', 'specialization.specialization_id', $student->specialization_id)
            ->whereKeyNot($passedIds)
            ->whereDoesntHave('prerequisites', fn ($query) => $query->whereNotIn('course_prerequisite.prerequisite_course_id', $passedIds))
            ->get();
    }

    private function relevanceLevels(StudentProfile $student): Collection
    {
        if ($student->career_path_id === null) {
            return collect();
        }

        return DB::table('career_path_course')
            ->where('career_path_id', $student->career_path_id)
            ->pluck('relevance_level', 'course_id')
            ->map(fn ($level) => (int) $level);
    }

    private function sortKey(array $item): array
    {
        $course = $item['course'];

        return [
            $course->semester_number,
            $item['relevance_level'] === null,
            -($item['relevance_level'] ?? 0),
            $item['recommended_percentage'] === null,
            -($item['recommended_percentage'] ?? 0),
            $course->course_code === null,
            (string) $course->course_code,
            $course->course_id,
        ];
    }
}
