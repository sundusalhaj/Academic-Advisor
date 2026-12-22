<?php

namespace App\Services;

use App\Models\CourseEvaluation;

class EvaluationStatistics
{
    private const DIFFICULTIES = ['easy', 'medium', 'hard'];

    public function forCourse(int $courseId): array
    {
        return $this->forCourses([$courseId])[$courseId];
    }

    public function forCourses(iterable $courseIds): array
    {
        $courseIds = collect($courseIds)->map(fn ($id) => (int) $id)->unique()->values();

        $rows = CourseEvaluation::query()
            ->toBase()
            ->whereIn('course_id', $courseIds)
            ->groupBy('course_id')
            ->select('course_id')
            ->selectRaw('COUNT(*) AS total')
            ->selectRaw("SUM(CASE WHEN difficulty = 'easy' THEN 1 ELSE 0 END) AS easy")
            ->selectRaw("SUM(CASE WHEN difficulty = 'medium' THEN 1 ELSE 0 END) AS medium")
            ->selectRaw("SUM(CASE WHEN difficulty = 'hard' THEN 1 ELSE 0 END) AS hard")
            ->selectRaw('SUM(CASE WHEN recommended = 1 THEN 1 ELSE 0 END) AS recommended')
            ->get()
            ->keyBy('course_id');

        return $courseIds
            ->mapWithKeys(fn (int $id) => [$id => $this->format($rows->get($id))])
            ->all();
    }

    private function format(?object $row): array
    {
        $count = (int) ($row->total ?? 0);
        $percentage = fn ($value): float => $count > 0 ? round(((int) $value) * 100 / $count, 1) : 0.0;

        $difficulty = [];
        foreach (self::DIFFICULTIES as $level) {
            $difficulty[$level] = $percentage($row->{$level} ?? 0);
        }

        return [
            'count' => $count,
            'difficulty' => $difficulty,
            'recommended_percentage' => $count > 0 ? $percentage($row->recommended) : null,
        ];
    }
}
