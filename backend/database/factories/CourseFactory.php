<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class CourseFactory extends Factory
{
    public function definition(): array
    {
        $semester = fake()->numberBetween(1, 10);

        return [
            'course_code' => strtoupper(fake()->unique()->bothify('RQ??'.($semester % 10).'##')),
            'course_name' => fake()->unique()->words(2, true),
            'credit_hours' => fake()->numberBetween(2, 5),
            'semester_number' => $semester,
            'description' => null,
        ];
    }
}
