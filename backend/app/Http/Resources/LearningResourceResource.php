<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LearningResourceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource_id,
            'title' => $this->title,
            'resource_type' => $this->resource_type,
            'url' => $this->url,
            'description' => $this->description,
        ];
    }
}
