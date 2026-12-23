<?php

namespace App\Http\Requests\Student;

use App\Models\StudyPlan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecommendationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'term' => ['nullable', Rule::in(StudyPlan::TERMS)],
        ];
    }
}
