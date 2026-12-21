<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class StudyPlan extends Model
{
    /**
     * The table only records when the plan was created.
     */
    public const UPDATED_AT = null;

    public const TERM_REGULAR = 'regular';

    public const TERM_SUMMER = 'summer';

    protected $table = 'study_plan';

    protected $primaryKey = 'plan_id';

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'term' => self::TERM_REGULAR,
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'target_semester',
        'term',
        'total_credit_hours',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'target_semester' => 'integer',
            'total_credit_hours' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<StudentProfile, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class, 'user_id', 'user_id');
    }

    /**
     * @return BelongsToMany<Course, $this>
     */
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'study_plan_course', 'plan_id', 'course_id');
    }
}
