<?php

namespace App\Http\Controllers\Api\Admin;

use App\Actions\ChangeStudentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListStudentsRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class StudentController extends Controller
{
    public function index(ListStudentsRequest $request): AnonymousResourceCollection
    {
        $students = $this->students()
            ->when($request->validated('status'), fn (Builder $query, string $status) => $query->where('account_status', $status))
            ->when($request->validated('search'), function (Builder $query, string $search) {
                $query->whereHas('profile', fn (Builder $profile) => $profile->whereAny(
                    ['full_name', 'university_id'], 'like', "%{$search}%",
                ));
            })
            ->latest()
            ->latest('user_id')
            ->get();

        return UserResource::collection($students);
    }

    public function approve(string $student, ChangeStudentStatus $changeStatus): UserResource
    {
        return new UserResource(
            $changeStatus->handle($this->students()->findOrFail($student), User::STATUS_APPROVED)
        );
    }

    public function reject(string $student, ChangeStudentStatus $changeStatus): UserResource
    {
        return new UserResource(
            $changeStatus->handle($this->students()->findOrFail($student), User::STATUS_REJECTED)
        );
    }

    private function students(): Builder
    {
        return User::query()
            ->where('role', User::ROLE_STUDENT)
            ->with('profile.specialization', 'profile.careerPath');
    }
}
