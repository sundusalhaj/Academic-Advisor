<?php

namespace App\Actions;

use App\Exceptions\ApiException;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthenticateUser
{
    /**
     * Check the credentials and return the user, who must be approved.
     *
     * @throws ValidationException when the credentials are wrong
     * @throws ApiException when the account is pending or rejected
     */
    public function handle(string $login, string $password): User
    {
        $user = $this->findUser($login);

        if (! $user || ! Hash::check($password, $user->password_hash)) {
            throw ValidationException::withMessages([
                'login' => 'الرقم الجامعي أو البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ]);
        }

        if (! $user->isApproved()) {
            throw ApiException::accountNotApproved($user);
        }

        return $user;
    }

    /**
     * Students sign in with their university ID; admins with their email.
     */
    private function findUser(string $login): ?User
    {
        return User::query()
            ->where('role', User::ROLE_STUDENT)
            ->whereRelation('profile', 'university_id', $login)
            ->first()
            ?? User::query()
                ->where('role', User::ROLE_ADMIN)
                ->where('email', $login)
                ->first();
    }
}
