<?php

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;

class SaveCourseRequest extends AdminFormRequest
{
    public function rules(): array
    {
        $courseId = $this->route('course')?->course_id;

        return [
            'code' => ['nullable', 'string', 'max:20', Rule::unique('course', 'course_code')->ignore($courseId, 'course_id')],
            'name' => ['required', 'string', 'max:150', Rule::unique('course', 'course_name')->ignore($courseId, 'course_id')],
            'credit_hours' => ['required', 'integer', 'between:1,6'],
            'semester_number' => ['required', 'integer', 'between:1,10'],
            'description' => ['nullable', 'string', 'max:'.self::MAX_DESCRIPTION_LENGTH],
            ...$this->idList('prerequisite_ids', 'course', 'course_id'),
            ...$this->idList('specialization_ids', 'specialization', 'specialization_id'),
        ];
    }
}
