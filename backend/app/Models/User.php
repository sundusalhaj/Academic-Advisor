<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_STUDENT = 'student';

    public const ROLE_ADMIN = 'admin';

    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    /**
     * The table only records when the account was created.
     */
    public const UPDATED_AT = null;

    protected $table = 'user_account';

    protected $primaryKey = 'user_id';

    /**
     * The column that stores the hashed password.
     *
     * @var string
     */
    protected $authPasswordName = 'password_hash';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'email',
        'password_hash',
        'role',
        'account_status',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password_hash',
    ];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => self::ROLE_STUDENT,
        'account_status' => self::STATUS_PENDING,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password_hash' => 'hashed',
        ];
    }

    /**
     * The table has no "remember me" column.
     */
    public function getRememberTokenName()
    {
        return '';
    }

    /**
     * The academic profile; only students have one.
     *
     * @return HasOne<StudentProfile, $this>
     */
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
