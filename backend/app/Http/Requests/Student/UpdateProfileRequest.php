<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['sometimes', 'required', 'string', 'max:100'],
            'academic_year' => ['sometimes', 'required', 'integer', 'between:1,5'],
            'gpa' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'between:0,4'],
            'specialization_id' => ['sometimes', 'required', 'integer', Rule::exists('specialization', 'specialization_id')],
            'career_path_id' => ['sometimes', 'nullable', 'integer', Rule::exists('career_path', 'career_path_id')],
        ];
    }
}
