<?php

namespace Database\Seeders;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Skill;
use Illuminate\Database\Seeder;
use RuntimeException;

class CareerPathSeeder extends Seeder
{
    public function run(): void
    {
        $skillIds = Skill::pluck('skill_id', 'skill_name');
        $courseIds = Course::whereNotNull('course_code')->pluck('course_id', 'course_code');

        foreach (require database_path('data/career_paths.php') as $row) {
            $path = CareerPath::updateOrCreate(
                ['path_name' => $row['name']],
                ['description' => $row['description']],
            );

            $skills = [];

            foreach ($row['skills'] as $index => $name) {
                $id = $skillIds[$name] ?? throw new RuntimeException("Skill [{$name}] is missing: run SkillSeeder first.");
                $skills[$id] = ['step_order' => $index + 1];
            }

            $courses = [];

            foreach ($row['courses'] as $level => $codes) {
                foreach ($codes as $code) {
                    $id = $courseIds[$code] ?? throw new RuntimeException("Course [{$code}] is missing: run CourseSeeder first.");
                    $courses[$id] = ['relevance_level' => $level];
                }
            }

            $path->skills()->sync($skills);
            $path->courses()->sync($courses);
        }
    }
}
