<?php

namespace App\Http\Requests\Student;

use App\Models\CourseEvaluation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveEvaluationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'difficulty' => ['required', Rule::in(CourseEvaluation::DIFFICULTIES)],
            'recommended' => ['required', 'boolean'],
            'experience' => ['nullable', 'string', 'max:'.CourseEvaluation::MAX_EXPERIENCE_LENGTH],
        ];
    }

    public function messages(): array
    {
        return [
            'recommended.required' => 'يرجى تحديد إن كنت تنصح بالمقرر.',
            'recommended.boolean' => 'يرجى تحديد إن كنت تنصح بالمقرر.',
        ];
    }
}
