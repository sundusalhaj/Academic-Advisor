<?php

namespace App\Http\Controllers\Api;

use App\Actions\AuthenticateUser;
use App\Actions\RegisterStudent;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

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

        return (new UserResource($this->withProfile($user)))
            ->additional(['message' => 'تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Issue an API token to an approved user.
     */
    public function login(LoginRequest $request, AuthenticateUser $authenticate): JsonResponse
    {
        $user = $authenticate->handle($request->validated('login'), $request->validated('password'));

        return response()->json([
            'data' => [
                'token' => $user->createToken('api')->plainTextToken,
                'user' => new UserResource($this->withProfile($user)),
            ],
        ]);
    }

    /**
     * Revoke the token used for this request.
     */
    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($this->withProfile($request->user()));
    }

    private function withProfile(User $user): User
    {
        return $user->loadMissing('profile.specialization', 'profile.careerPath');
    }
}
