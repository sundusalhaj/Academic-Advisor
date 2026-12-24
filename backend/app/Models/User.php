<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_STUDENT = 'student';

    public const ROLE_ADMIN = 'admin';

    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    public const STATUSES = [self::STATUS_PENDING, self::STATUS_APPROVED, self::STATUS_REJECTED];

    public const UPDATED_AT = null;

    protected $table = 'user_account';

    protected $primaryKey = 'user_id';

    protected $authPasswordName = 'password_hash';

    protected $fillable = [
        'email',
        'password_hash',
        'role',
        'account_status',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected $attributes = [
        'role' => self::ROLE_STUDENT,
        'account_status' => self::STATUS_PENDING,
    ];

    protected function casts(): array
    {
        return [
            'password_hash' => 'hashed',
        ];
    }

    public function getRememberTokenName()
    {
        return '';
    }

    public function profile(): HasOne
    {
        return $this->hasOne(StudentProfile::class, 'user_id', 'user_id');
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isStudent(): bool
    {
        return $this->role === self::ROLE_STUDENT;
    }

    public function isApproved(): bool
    {
        return $this->account_status === self::STATUS_APPROVED;
    }
}
