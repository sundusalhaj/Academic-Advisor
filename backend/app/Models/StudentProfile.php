<?php

namespace App\Models;

use Database\Factories\StudentProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentProfile extends Model
{
    /** @use HasFactory<StudentProfileFactory> */
    use HasFactory;

    protected $table = 'student_profile';

    protected $primaryKey = 'user_id';

    public $incrementing = false;

    public $timestamps = false;

    /**
     * @var list<string>
     */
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

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'academic_year' => 'integer',
            'gpa' => 'float',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * @return BelongsTo<Specialization, $this>
     */
    public function specialization(): BelongsTo
    {
        return $this->belongsTo(Specialization::class, 'specialization_id', 'specialization_id');
    }

    /**
     * @return BelongsTo<CareerPath, $this>
     */
    public function careerPath(): BelongsTo
    {
        return $this->belongsTo(CareerPath::class, 'career_path_id', 'career_path_id');
    }

    /**
     * Courses the student has entered, with their status (passed / failed) and grade.
     *
     * @return BelongsToMany<Course, $this, StudentCourse>
     */
    public function completedCourses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'student_course', 'user_id', 'course_id')
            ->using(StudentCourse::class)
            ->withPivot('status', 'grade')
            ->withTimestamps(createdAt: false, updatedAt: 'updated_at');
    }

    /**
     * @return HasMany<CourseEvaluation, $this>
     */
    public function courseEvaluations(): HasMany
    {
        return $this->hasMany(CourseEvaluation::class, 'user_id', 'user_id');
    }

    /**
     * @return HasMany<CareerPathEvaluation, $this>
     */
    public function careerPathEvaluations(): HasMany
    {
        return $this->hasMany(CareerPathEvaluation::class, 'user_id', 'user_id');
    }

    /**
     * @return HasMany<StudyPlan, $this>
     */
    public function studyPlans(): HasMany
    {
        return $this->hasMany(StudyPlan::class, 'user_id', 'user_id');
    }
}
