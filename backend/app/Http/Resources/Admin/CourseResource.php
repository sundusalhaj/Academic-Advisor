<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\CourseResource as BaseCourseResource;
use Illuminate\Http\Request;

class CourseResource extends BaseCourseResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'prerequisite_ids' => $this->prerequisites->pluck('course_id')->sort()->values(),
            'specialization_ids' => $this->specializations->pluck('specialization_id')->sort()->values(),
        ];
    }
}
