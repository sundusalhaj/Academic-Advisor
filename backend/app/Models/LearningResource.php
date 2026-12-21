<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class LearningResource extends Model
{
    protected $table = 'learning_resource';

    protected $primaryKey = 'resource_id';

    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'resource_type',
        'url',
        'description',
    ];

    /**
     * @return BelongsToMany<Skill, $this>
     */
    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'skill_resource', 'resource_id', 'skill_id');
    }

    /**
     * @return BelongsToMany<Course, $this>
     */
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'course_resource', 'resource_id', 'course_id');
    }
}
