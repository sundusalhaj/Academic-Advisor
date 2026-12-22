<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->course_id,
            'code' => $this->course_code,
            'name' => $this->course_name,
            'credit_hours' => $this->credit_hours,
            'semester_number' => $this->semester_number,
            'description' => $this->description,
        ];
    }
}
