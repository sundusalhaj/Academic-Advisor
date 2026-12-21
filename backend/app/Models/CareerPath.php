<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CareerPath extends Model
{
    protected $table = 'career_path';

    protected $primaryKey = 'career_path_id';

    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'path_name',
        'description',
    ];

    /**
     * The learning roadmap: skills ordered by their step in the path.
     *
     * @return BelongsToMany<Skill, $this>
     */
    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'career_path_skill', 'career_path_id', 'skill_id')
            ->withPivot('step_order')
            ->orderByPivot('step_order');
    }

    /**
     * @return BelongsToMany<Course, $this>
     */
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'career_path_course', 'career_path_id', 'course_id')
            ->withPivot('relevance_level');
    }

    /**
     * @return HasMany<CareerPathEvaluation, $this>
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(CareerPathEvaluation::class, 'career_path_id', 'career_path_id');
    }

    /**
     * @return HasMany<StudentProfile, $this>
     */
    public function students(): HasMany
    {
        return $this->hasMany(StudentProfile::class, 'career_path_id', 'career_path_id');
    }
}
