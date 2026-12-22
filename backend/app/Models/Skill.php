<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Skill extends Model
{
    protected $table = 'skill';

    protected $primaryKey = 'skill_id';

    public $timestamps = false;

    protected $fillable = [
        'skill_name',
        'description',
    ];

    public function careerPaths(): BelongsToMany
    {
        return $this->belongsToMany(CareerPath::class, 'career_path_skill', 'skill_id', 'career_path_id')
            ->withPivot('step_order');
    }

    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(LearningResource::class, 'skill_resource', 'skill_id', 'resource_id');
    }
}
