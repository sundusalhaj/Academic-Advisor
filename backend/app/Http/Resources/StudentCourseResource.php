<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'course' => new CourseResource($this->resource),
            'status' => $this->pivot->status,
            'grade' => $this->pivot->grade,
            'updated_at' => $this->pivot->updated_at?->toISOString(),
        ];
    }
}
