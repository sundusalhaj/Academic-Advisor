<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use HasFactory;

    protected $table = 'course';

    protected $primaryKey = 'course_id';

    public $timestamps = false;

    protected $fillable = [
        'course_code',
        'course_name',
        'credit_hours',
        'semester_number',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'credit_hours' => 'integer',
            'semester_number' => 'integer',
        ];
    }

    public function prerequisites(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'course_prerequisite', 'course_id', 'prerequisite_course_id');
    }

    public function dependents(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'course_prerequisite', 'prerequisite_course_id', 'course_id');
    }

    public function specializations(): BelongsToMany
    {
        return $this->belongsToMany(Specialization::class, 'specialization_course', 'course_id', 'specialization_id');
    }

    public function resources(): BelongsToMany
    {
        return $this->belongsToMany(LearningResource::class, 'course_resource', 'course_id', 'resource_id');
    }

    public function careerPaths(): BelongsToMany
    {
        return $this->belongsToMany(CareerPath::class, 'career_path_course', 'course_id', 'career_path_id')
            ->withPivot('relevance_level');
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(StudentProfile::class, 'student_course', 'course_id', 'user_id')
            ->using(StudentCourse::class)
            ->withPivot('status', 'grade')
            ->withTimestamps(createdAt: false, updatedAt: 'updated_at');
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(CourseEvaluation::class, 'course_id', 'course_id');
    }

    public function studyPlans(): BelongsToMany
    {
        return $this->belongsToMany(StudyPlan::class, 'study_plan_course', 'course_id', 'plan_id');
    }

    #[Scope]
    protected function ordered(Builder $query): void
    {
        $query
            ->orderBy($query->qualifyColumn('semester_number'))
            ->orderBy($query->qualifyColumn('course_code'))
            ->orderBy($query->qualifyColumn('course_id'));
    }

    #[Scope]
    protected function filter(Builder $query, array $filters): void
    {
        $query
            ->when($filters['semester'] ?? null, fn (Builder $q, $semester) => $q->where('semester_number', $semester))
            ->when($filters['specialization_id'] ?? null, fn (Builder $q, $id) => $q->whereRelation('specializations', 'specialization.specialization_id', $id))
            ->when(trim($filters['search'] ?? ''), function (Builder $q, string $search) {
                $pattern = '%'.$search.'%';

                $q->where(fn (Builder $q) => $q->where('course_name', 'like', $pattern)->orWhere('course_code', 'like', $pattern));
            });
    }
}
