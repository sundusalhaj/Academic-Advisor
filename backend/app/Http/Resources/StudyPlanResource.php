<?php

namespace App\Http\Resources;

use App\Services\CreditHourLimit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudyPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->plan_id,
            'target_semester' => $this->target_semester,
            'term' => $this->term,
            'total_credit_hours' => $this->total_credit_hours,
            'max_credit_hours' => app(CreditHourLimit::class)->for($this->term, $this->student->gpa),
            'created_at' => $this->created_at?->toISOString(),
            'courses' => CourseResource::collection($this->courses),
        ];
    }
}
