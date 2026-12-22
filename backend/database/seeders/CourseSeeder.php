<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Specialization;
use Illuminate\Database\Seeder;
use RuntimeException;

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        $specializationIds = $this->specializationIds();

        foreach (require database_path('data/courses.php') as $row) {
            $attributes = [
                'course_name' => $row['name'],
                'credit_hours' => $row['hours'],
                'semester_number' => $row['semester'],
            ];

            $course = $row['code'] !== null
                ? Course::updateOrCreate(['course_code' => $row['code']], $attributes)
                : Course::updateOrCreate(['course_code' => null, 'course_name' => $row['name']], $attributes);

            $course->specializations()->sync(
                array_map(fn (string $key) => $specializationIds[$key], $row['specializations'])
            );
        }
    }

    private function specializationIds(): array
    {
        $ids = Specialization::query()
            ->whereIn('specialization_name', SpecializationSeeder::NAMES)
            ->pluck('specialization_id', 'specialization_name');

        return array_map(
            fn (string $name) => $ids[$name] ?? throw new RuntimeException("Specialization [{$name}] is missing: run SpecializationSeeder first."),
            SpecializationSeeder::NAMES,
        );
    }
}
