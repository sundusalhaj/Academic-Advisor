<?php

namespace App\Http\Requests\Student;

use App\Models\StudentCourse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ReplaceCoursesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'courses' => ['present', 'array'],
            'courses.*' => ['array'],
            'courses.*.course_id' => ['required', 'integer', 'distinct', Rule::exists('course', 'course_id')],
            'courses.*.status' => ['nullable', 'required_without:courses.*.grade', Rule::in([StudentCourse::STATUS_PASSED, StudentCourse::STATUS_FAILED])],
            'courses.*.grade' => ['nullable', 'numeric', 'decimal:0,2', 'between:0,100'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                foreach ((array) $this->input('courses', []) as $index => $course) {
                    if (
                        is_array($course)
                        && ! $validator->errors()->has("courses.{$index}.grade")
                        && StudentCourse::contradicts($course['status'] ?? null, $course['grade'] ?? null)
                    ) {
                        $validator->errors()->add("courses.{$index}.status", SaveCourseRequest::contradictionMessage());
                    }
                }
            },
        ];
    }
}
