<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseEvaluation extends Model
{
    public const DIFFICULTIES = ['easy', 'medium', 'hard'];

    public const MAX_EXPERIENCE_LENGTH = 1000;

    protected $table = 'course_evaluation';

    protected $primaryKey = 'evaluation_id';

    protected $fillable = [
        'user_id',
        'course_id',
        'difficulty',
        'recommended',
        'experience',
    ];

    protected function casts(): array
    {
        return [
            'recommended' => 'boolean',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class, 'user_id', 'user_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id', 'course_id');
    }
}
