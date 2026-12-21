<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * A course a student has entered: passed or failed, with an optional grade.
 */
class StudentCourse extends Pivot
{
    public const STATUS_PASSED = 'passed';

    public const STATUS_FAILED = 'failed';

    /**
     * The table only records when the row was last updated.
     */
    public const CREATED_AT = null;

    protected $table = 'student_course';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'grade' => 'float',
        ];
    }
}
