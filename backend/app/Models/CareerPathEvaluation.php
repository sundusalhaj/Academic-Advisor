<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CareerPathEvaluation extends Model
{
    /**
     * The table only records when the evaluation was created.
     */
    public const UPDATED_AT = null;

    protected $table = 'career_path_evaluation';

    protected $primaryKey = 'evaluation_id';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'career_path_id',
        'comment',
    ];

    /**
     * @return BelongsTo<StudentProfile, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class, 'user_id', 'user_id');
    }

    /**
     * @return BelongsTo<CareerPath, $this>
     */
    public function careerPath(): BelongsTo
    {
        return $this->belongsTo(CareerPath::class, 'career_path_id', 'career_path_id');
    }
}
