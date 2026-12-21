<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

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
}
