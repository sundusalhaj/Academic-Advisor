<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CareerPathResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->career_path_id,
            'name' => $this->path_name,
            'description' => $this->description,
        ];
    }
}
