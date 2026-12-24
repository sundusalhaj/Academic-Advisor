<?php

namespace Database\Seeders;

use App\Models\Skill;
use Illuminate\Database\Seeder;

class SkillSeeder extends Seeder
{
    public function run(): void
    {
        foreach (require database_path('data/skills.php') as $name => $description) {
            Skill::updateOrCreate(['skill_name' => $name], ['description' => $description]);
        }
    }
}
