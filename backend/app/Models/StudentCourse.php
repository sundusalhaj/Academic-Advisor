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
        ];
    }
}
