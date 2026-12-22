<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class StudentCourse extends Pivot
{
    public const STATUS_PASSED = 'passed';

    public const STATUS_FAILED = 'failed';

    public const CREATED_AT = null;

    protected $table = 'student_course';

    protected function casts(): array
    {
        return [
            'grade' => 'float',
            'updated_at' => 'datetime',
        ];
    }

    public static function statusForGrade(float|int|string $grade): string
    {
        return (float) $grade >= config('advisor.pass_grade')
            ? self::STATUS_PASSED
            : self::STATUS_FAILED;
    }

    public static function resultFor(?string $status, float|int|string|null $grade): array
    {
        return [
            'status' => $grade !== null ? self::statusForGrade($grade) : $status,
            'grade' => $grade !== null ? (float) $grade : null,
        ];
    }

    public static function contradicts(?string $status, float|int|string|null $grade): bool
    {
        return $status !== null && is_numeric($grade) && $status !== self::statusForGrade($grade);
    }
}
