<?php

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;

class SaveSpecializationRequest extends AdminFormRequest
{
    public function rules(): array
    {
        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('specialization', 'specialization_name')
                    ->ignore($this->route('specialization')?->specialization_id, 'specialization_id'),
            ],
            'description' => ['nullable', 'string', 'max:'.self::MAX_DESCRIPTION_LENGTH],
        ];
    }
}
