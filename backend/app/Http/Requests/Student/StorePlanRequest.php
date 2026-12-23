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
            'target_semester' => ['nullable', 'integer', 'between:1,'.StudyPlan::LAST_SEMESTER],
            'term' => ['nullable', Rule::in(StudyPlan::TERMS)],
        ];
    }
}
