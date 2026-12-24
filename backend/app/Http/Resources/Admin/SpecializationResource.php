<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\SpecializationResource as BaseSpecializationResource;
use Illuminate\Http\Request;

class SpecializationResource extends BaseSpecializationResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'students_count' => $this->whenCounted('students'),
        ];
    }
}
