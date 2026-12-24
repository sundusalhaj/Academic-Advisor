<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentProfile extends Model
{
    use HasFactory;

    protected $table = 'student_profile';

    protected $primaryKey = 'user_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'university_id',
        'full_name',
        'student_card_image',
        'academic_year',
        'gpa',
        'specialization_id',
        'career_path_id',
    ];

    protected function casts(): array
    {
        return [
            'academic_year' => 'integer',
            'gpa' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function specialization(): BelongsTo
    {
        return $this->belongsTo(Specialization::class, 'specialization_id', 'specialization_id');
    }

    public function careerPath(): BelongsTo
    {
        return $this->belongsTo(CareerPath::class, 'career_path_id', 'career_path_id');
    }

    public function completedCourses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'student_course', 'user_id', 'course_id')
            ->using(StudentCourse::class)
            ->withPivot('status', 'grade')
            ->withTimestamps(createdAt: false, updatedAt: 'updated_at');
    }

    public function hasPassed(Course $course): bool
    {
        return $this->completedCourses()
            ->whereKey($course->course_id)
            ->wherePivot('status', StudentCourse::STATUS_PASSED)
            ->exists();
    }

    public function missingAcademicData(): array
    {
        return array_keys(array_filter([
            'gpa' => $this->gpa === null,
            'specialization' => $this->specialization_id === null,
            'completed_courses' => $this->completedCourses()->doesntExist(),
        ]));
    }

    public function courseEvaluations(): HasMany
    {
        return $this->hasMany(CourseEvaluation::class, 'user_id', 'user_id');
    }

    public function careerPathEvaluations(): HasMany
    {
        return $this->hasMany(CareerPathEvaluation::class, 'user_id', 'user_id');
    }

    public function studyPlans(): HasMany
    {
        return $this->hasMany(StudyPlan::class, 'user_id', 'user_id');
    }
}
