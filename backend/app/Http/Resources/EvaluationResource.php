<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EvaluationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->evaluation_id,
            'course_id' => $this->course_id,
            'difficulty' => $this->difficulty,
            'recommended' => $this->recommended,
            'experience' => $this->experience,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'is_mine' => $this->user_id === $request->user()?->user_id,
        ];
    }
}
