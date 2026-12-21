<?php

namespace Tests\Feature;

use App\Models\Specialization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_seeded_admin_can_log_in(): void
    {
        config(['advisor.admin.email' => 'boss@example.com', 'advisor.admin.password' => 'Boss@12345']);

        $this->seed();

        $this->postJson('/api/auth/login', ['login' => 'boss@example.com', 'password' => 'Boss@12345'])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonPath('data.user.account_status', 'approved');
    }

    public function test_the_three_specializations_are_seeded(): void
    {
        $this->seed();

        $this->assertEqualsCanonicalizing([
            'هندسة البرمجيات ونظم المعلومات',
            'الذكاء الصنعي',
            'الشبكات الحاسوبية',
        ], Specialization::pluck('specialization_name')->all());
    }

    public function test_seeding_twice_does_not_duplicate_rows(): void
    {
        $this->seed();
        $this->seed();

        $this->assertSame(1, User::where('role', 'admin')->count());
        $this->assertSame(3, Specialization::count());
    }
}
