<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class ChangeStudentStatus
{
    public function handle(User $student, string $status): User
    {
        return DB::transaction(function () use ($student, $status) {
            $student->forceFill(['account_status' => $status])->save();

            if ($status === User::STATUS_REJECTED) {
                $student->tokens()->delete();
            }

            return $student;
        });
    }
}
