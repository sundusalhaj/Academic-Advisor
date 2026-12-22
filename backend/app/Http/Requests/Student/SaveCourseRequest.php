<?php

namespace App\Http\Requests\Student;

use App\Models\StudentCourse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['nullable', 'required_without:grade', Rule::in([StudentCourse::STATUS_PASSED, StudentCourse::STATUS_FAILED])],
            'grade' => ['nullable', 'numeric', 'decimal:0,2', 'between:0,100'],
        ];
    }

    public static function contradictionMessage(): string
    {
        return 'الحالة لا تتوافق مع العلامة، فالنجاح يكون بعلامة '.config('advisor.pass_grade').' فما فوق.';
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if (! $validator->errors()->has('grade') && StudentCourse::contradicts($this->input('status'), $this->input('grade'))) {
                    $validator->errors()->add('status', self::contradictionMessage());
                }
            },
        ];
    }
}
