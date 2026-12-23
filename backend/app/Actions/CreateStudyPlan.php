<?php

namespace App\Actions;

use App\Exceptions\ApiException;
use App\Models\Course;
use App\Models\StudentCourse;
use App\Models\StudentProfile;
use App\Models\StudyPlan;
use App\Services\CourseRecommender;
use App\Services\CreditHourLimit;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateStudyPlan
{
    public function __construct(
        private readonly CourseRecommender $recommender,
        private readonly CreditHourLimit $limit,
    ) {}

    public function handle(StudentProfile $student, array $data): StudyPlan
    {
        $term = $data['term'] ?? StudyPlan::TERM_REGULAR;
        $maxHours = $this->limit->for($term, $student->gpa);
        $recommended = $this->recommender->recommend($student)->pluck('course');

        $courses = isset($data['course_ids'])
            ? $this->choose($data['course_ids'], $recommended, $maxHours)
            : $this->fill($recommended, $maxHours);

        return DB::transaction(function () use ($student, $data, $term, $courses) {
            $plan = $student->studyPlans()->create([
                'target_semester' => $data['target_semester'] ?? $this->nextSemester($student),
                'term' => $term,
                'total_credit_hours' => $courses->sum('credit_hours'),
            ]);
            $plan->courses()->attach($courses->pluck('course_id'));

            return $plan;
        });
    }

    private function fill(Collection $recommended, int $maxHours): Collection
    {
        $total = 0;

        $courses = $recommended->filter(function (Course $course) use (&$total, $maxHours) {
            if ($total + $course->credit_hours > $maxHours) {
                return false;
            }

            $total += $course->credit_hours;

            return true;
        });

        if ($courses->isEmpty()) {
            throw ApiException::noEligibleCourses();
        }

        return $courses;
    }

    private function choose(array $courseIds, Collection $recommended, int $maxHours): Collection
    {
        $recommended = $recommended->keyBy('course_id');
        $rejected = array_filter($courseIds, fn ($id) => ! $recommended->has((int) $id));

        if ($rejected !== []) {
            $names = Course::query()->whereKey($rejected)->pluck('course_name', 'course_id');

            throw ValidationException::withMessages(collect($rejected)->mapWithKeys(fn ($id, $index) => [
                "course_ids.{$index}" => $names->has((int) $id)
                    ? "لا يمكن إضافة مقرر «{$names[(int) $id]}» لأنه ليس ضمن المقررات المتاحة لك حالياً."
                    : 'المقرر المحدد غير موجود.',
            ])->all());
        }

        $courses = $recommended->only(array_map(intval(...), $courseIds));
        $total = $courses->sum('credit_hours');

        if ($total > $maxHours) {
            throw ValidationException::withMessages([
                'course_ids' => "مجموع الساعات المختارة ({$total}) يتجاوز الحد الأعلى المسموح ({$maxHours}).",
            ]);
        }

        return $courses;
    }

    private function nextSemester(StudentProfile $student): int
    {
        $latest = (int) $student->completedCourses()
            ->wherePivot('status', StudentCourse::STATUS_PASSED)
            ->max('semester_number');

        return min($latest + 1, StudyPlan::LAST_SEMESTER);
    }
}
