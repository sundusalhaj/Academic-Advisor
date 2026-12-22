<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => config('advisor.admin.email')],
            [
                'password_hash' => config('advisor.admin.password'),
                'role' => User::ROLE_ADMIN,
                'account_status' => User::STATUS_APPROVED,
            ],
        );
    }
}
