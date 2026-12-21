<?php

namespace App\Http\Controllers\Api;

use App\Actions\RegisterStudent;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class AuthController extends Controller
{
    /**
     * Request a student account. It stays pending until an admin approves it.
     */
    public function register(RegisterRequest $request, RegisterStudent $registerStudent): JsonResponse
    {
        $user = $registerStudent->handle(
            $request->safe()->except('student_card_image'),
            $request->file('student_card_image'),
        );

        return (new UserResource($user->load('profile.specialization', 'profile.careerPath')))
            ->additional(['message' => 'تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير'])
            ->response()
            ->setStatusCode(201);
    }
}
