<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class StudyPlan extends Model
{
    public const UPDATED_AT = null;

    public const TERM_REGULAR = 'regular';

    public const TERM_SUMMER = 'summer';

    public const TERMS = [self::TERM_REGULAR, self::TERM_SUMMER];

    public const LAST_SEMESTER = 10;

    protected $table = 'study_plan';

    protected $primaryKey = 'plan_id';

    protected $attributes = [
        'term' => self::TERM_REGULAR,
    ];

    protected $fillable = [
        'user_id',
        'target_semester',
        'term',
        'total_credit_hours',
    ];

    protected function casts(): array
    {
        return [
            'target_semester' => 'integer',
            'total_credit_hours' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class, 'user_id', 'user_id');
    }

    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'study_plan_course', 'plan_id', 'course_id')->ordered();
    }
}
