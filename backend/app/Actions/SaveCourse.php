<?php

namespace App\Actions;

use App\Models\Course;
use App\Services\PrerequisiteCycle;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaveCourse
{
    public function __construct(private readonly PrerequisiteCycle $cycle) {}

    public function handle(Course $course, array $data): Course
    {
        return DB::transaction(function () use ($course, $data) {
            $course->fill([
                'course_code' => $data['code'] ?? null,
                'course_name' => $data['name'],
                'credit_hours' => $data['credit_hours'],
                'semester_number' => $data['semester_number'],
                'description' => $data['description'] ?? null,
            ])->save();

            if (isset($data['prerequisite_ids'])) {
                $prerequisiteIds = array_map(intval(...), array_values($data['prerequisite_ids']));

                $this->ensureNoCycle($course, $prerequisiteIds);
                $course->prerequisites()->sync($prerequisiteIds);
            }

            if (isset($data['specialization_ids'])) {
                $course->specializations()->sync($data['specialization_ids']);
            }

            return $course;
        });
    }

    private function ensureNoCycle(Course $course, array $prerequisiteIds): void
    {
        $conflict = $this->cycle->find($course->course_id, $prerequisiteIds);

        if ($conflict === null) {
            return;
        }

        $name = Course::query()->whereKey($conflict)->value('course_name');

        throw ValidationException::withMessages([
            'prerequisite_ids' => $conflict === $course->course_id
                ? 'لا يمكن أن يكون المقرر متطلباً سابقاً لنفسه.'
                : "لا يمكن إضافة «{$name}» كمتطلب سابق لأنه يعتمد على هذا المقرر.",
        ]);
    }
}
