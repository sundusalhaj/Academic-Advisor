<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class PrerequisiteCycle
{
    public function find(int $courseId, array $prerequisiteIds): ?int
    {
        $prerequisitesOf = DB::table('course_prerequisite')
            ->lockForUpdate()
            ->get()
            ->groupBy('course_id')
            ->map(fn ($links) => $links->pluck('prerequisite_course_id')->map(intval(...))->all());

        foreach ($prerequisiteIds as $prerequisiteId) {
            $pending = [$prerequisiteId];
            $visited = [];

            while ($pending !== []) {
                $current = array_pop($pending);

                if ($current === $courseId) {
                    return $prerequisiteId;
                }

                if (! isset($visited[$current])) {
                    $visited[$current] = true;
                    array_push($pending, ...$prerequisitesOf->get($current, []));
                }
            }
        }

        return null;
    }
}
