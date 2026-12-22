<?php

namespace App\Actions;

use App\Models\StudentProfile;

class UpdateStudentProfile
{
    public function handle(StudentProfile $profile, array $data): StudentProfile
    {
        $profile->update($data);

        return $profile;
    }
}
