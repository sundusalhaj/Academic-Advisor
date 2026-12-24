<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\LearningResource;
use App\Models\Skill;
use Illuminate\Database\Seeder;
use RuntimeException;

class LearningResourceSeeder extends Seeder
{
    public function run(): void
    {
        $skillIds = Skill::pluck('skill_id', 'skill_name');
        $courseIds = Course::whereNotNull('course_code')->pluck('course_id', 'course_code');

        $skillId = fn (string $name): int => $skillIds[$name]
            ?? throw new RuntimeException("Skill [{$name}] is missing: run SkillSeeder first.");
        $courseId = fn (string $code): int => $courseIds[$code]
            ?? throw new RuntimeException("Course [{$code}] is missing: run CourseSeeder first.");

        foreach (require database_path('data/learning_resources.php') as $row) {
            $resource = LearningResource::updateOrCreate(['url' => $row['url']], [
                'title' => $row['title'],
                'resource_type' => $row['type'],
                'description' => $row['description'],
            ]);

            $resource->skills()->sync(array_map($skillId, $row['skills']));
            $resource->courses()->sync(array_map($courseId, $row['courses']));
        }
    }
}
