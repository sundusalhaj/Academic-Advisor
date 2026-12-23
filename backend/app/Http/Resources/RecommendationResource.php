<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RecommendationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'course' => new CourseResource($this->resource['course']),
            'relevance_level' => $this->resource['relevance_level'],
            'recommended_percentage' => $this->resource['recommended_percentage'],
        ];
    }
}
