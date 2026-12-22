<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class StudentProfileFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'university_id' => fake()->unique()->numerify('20########'),
            'full_name' => fake()->name(),
            'student_card_image' => 'student-cards/'.fake()->uuid().'.png',
            'academic_year' => fake()->numberBetween(1, 5),
            'gpa' => null,
        ];
    }
}
