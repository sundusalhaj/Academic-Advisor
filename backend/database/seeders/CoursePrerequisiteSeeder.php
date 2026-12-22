<?php

namespace Database\Seeders;

use App\Models\Course;
use Illuminate\Database\Seeder;
use RuntimeException;

class CoursePrerequisiteSeeder extends Seeder
{
    public function run(): void
    {
        $prerequisites = require database_path('data/prerequisites.php');

        $codes = array_unique([...array_keys($prerequisites), ...array_merge(...array_values($prerequisites))]);
        $ids = Course::query()->whereIn('course_code', $codes)->pluck('course_id', 'course_code');

        $idOf = fn (string $code): int => $ids[$code]
            ?? throw new RuntimeException("Course [{$code}] is missing: run CourseSeeder first.");

        foreach ($prerequisites as $code => $required) {
            Course::findOrFail($idOf($code))
                ->prerequisites()
                ->sync(array_map($idOf, $required));
        }
    }
}
