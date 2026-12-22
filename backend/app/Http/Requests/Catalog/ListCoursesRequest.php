<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListCoursesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'semester' => ['nullable', 'integer', 'between:1,10'],
            'specialization_id' => ['nullable', 'integer', Rule::exists('specialization', 'specialization_id')],
            'search' => ['nullable', 'string', 'max:100'],
        ];
    }
}
