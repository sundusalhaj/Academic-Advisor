<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class AdminFormRequest extends FormRequest
{
    protected const MAX_DESCRIPTION_LENGTH = 5000;

    public function authorize(): bool
    {
        return true;
    }

    protected function idList(string $field, string $table, string $key): array
    {
        return [
            $field => ['sometimes', 'array'],
            "{$field}.*" => ['bail', 'required', 'integer', 'distinct', Rule::exists($table, $key)],
        ];
    }
}
