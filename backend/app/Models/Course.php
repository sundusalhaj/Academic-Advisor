<?php

namespace App\Models;

use Database\Factories\CourseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    /** @use HasFactory<CourseFactory> */
    use HasFactory;

    protected $table = 'course';

    protected $primaryKey = 'course_id';

    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'course_code',
        'course_name',
        'credit_hours',
        'semester_number',
        'description',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'credit_hours' => 'integer',
            'semester_number' => 'integer',
        ];
    }

    /**
     * Courses that must be passed before this one.
     *
     * @return BelongsToMany<Course, $this>
     */
    public function prerequisites(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'course_prerequisite', 'course_id', 'prerequisite_course_id');
    }

    /**
     * Courses that require this one.
     *
     * @return BelongsToMany<Course, $this>
     */
    public function dependents(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'course_prerequisite', 'prerequisite_course_id', 'course_id');
    }

    /**
     * @return BelongsToMany<Specialization, $this>
     */
    public function specializations(): BelongsToMany
    {
        return $this->belongsToMany(Specialization::class, 'specialization_course', 'course_id', 'specialization_id');
    }

    /**
     * @return BelongsToMany<LearningResource, $this>
     */
    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(LearningResource::class, 'course_resource', 'course_id', 'resource_id');
    }

    /**
     * @return BelongsToMany<CareerPath, $this>
     */
    public function careerPaths(): BelongsToMany
    {
        return $this->belongsToMany(CareerPath::class, 'career_path_course', 'course_id', 'career_path_id')
            ->withPivot('relevance_level');
    }

    /**
     * @return BelongsToMany<StudentProfile, $this, StudentCourse>
     */
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(StudentProfile::class, 'student_course', 'course_id', 'user_id')
            ->using(StudentCourse::class)
            ->withPivot('status', 'grade')
            ->withTimestamps(createdAt: false, updatedAt: 'updated_at');
    }

    /**
     * @return HasMany<CourseEvaluation, $this>
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(CourseEvaluation::class, 'course_id', 'course_id');
    }
}
