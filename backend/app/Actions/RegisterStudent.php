<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class RegisterStudent
{
    /**
     * Create a pending student account with its academic profile.
     *
     * @param  array{university_id: string, full_name: string, academic_year: int|string, password: string, email?: string|null}  $data
     */
    public function handle(array $data, UploadedFile $studentCard): User
    {
        $cardPath = $studentCard->store('student-cards', 'public');

        try {
            return DB::transaction(function () use ($data, $cardPath) {
                $user = User::create([
                    'email' => $data['email'] ?? null,
                    'password_hash' => $data['password'],
                    'role' => User::ROLE_STUDENT,
                    'account_status' => User::STATUS_PENDING,
                ]);

                $user->profile()->create([
                    'university_id' => $data['university_id'],
                    'full_name' => $data['full_name'],
                    'academic_year' => $data['academic_year'],
                    'student_card_image' => $cardPath,
                ]);

                return $user;
            });
        } catch (Throwable $e) {
            Storage::disk('public')->delete($cardPath);

            throw $e;
        }
    }
}
