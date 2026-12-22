<?php

namespace App\Http\Controllers\Api\Student;

use App\Actions\UpdateStudentProfile;
use App\Http\Controllers\Controller;
use App\Http\Requests\Student\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show(Request $request): UserResource
    {
        return new UserResource($this->withProfile($request->user()));
    }

    public function update(UpdateProfileRequest $request, UpdateStudentProfile $updateProfile): UserResource
    {
        $user = $request->user();

        $updateProfile->handle($user->profile, $request->validated());

        return new UserResource($this->withProfile($user));
    }

    private function withProfile(User $user): User
    {
        return $user->load('profile.specialization', 'profile.careerPath');
    }
}
