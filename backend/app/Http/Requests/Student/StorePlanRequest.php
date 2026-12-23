<?php

namespace App\Http\Requests\Student;

use App\Models\StudyPlan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'course_ids' => ['sometimes', 'array', 'min:1'],
            'course_ids.*' => ['bail', 'required', 'integer', 'distinct'],
            'target_semester' => ['nullable', 'integer', 'between:1,'.StudyPlan::LAST_SEMESTER],
            'term' => ['nullable', Rule::in(StudyPlan::TERMS)],
        ];
    }

    public function messages(): array
    {
        return [
            'course_ids.min' => 'يجب اختيار مقرر واحد على الأقل.',
            'course_ids.*.distinct' => 'لا يمكن اختيار المقرر نفسه أكثر من مرة.',
        ];
    }
}
