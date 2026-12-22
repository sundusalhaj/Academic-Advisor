<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Specialization extends Model
{
    use HasFactory;

    protected $table = 'specialization';

    protected $primaryKey = 'specialization_id';

    public $timestamps = false;

    protected $fillable = [
        'specialization_name',
        'description',
    ];

    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'specialization_course', 'specialization_id', 'course_id');
    }

    public function students(): HasMany
    {
        return $this->hasMany(StudentProfile::class, 'specialization_id', 'specialization_id');
    }
}
