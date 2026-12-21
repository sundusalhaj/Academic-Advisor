<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state: an approved student account.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'email' => fake()->unique()->safeEmail(),
            'password_hash' => static::$password ??= Hash::make('password'),
            'role' => User::ROLE_STUDENT,
            'account_status' => User::STATUS_APPROVED,
        ];
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => User::ROLE_ADMIN]);
    }

    public function pending(): static
    {
        return $this->state(fn () => ['account_status' => User::STATUS_PENDING]);
    }

    public function rejected(): static
    {
        return $this->state(fn () => ['account_status' => User::STATUS_REJECTED]);
    }
}
