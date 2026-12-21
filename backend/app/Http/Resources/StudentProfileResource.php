<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * @mixin \App\Models\StudentProfile
 */
class StudentProfileResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'university_id' => $this->university_id,
            'full_name' => $this->full_name,
            'academic_year' => $this->academic_year,
            'gpa' => $this->gpa,
            'specialization' => $this->specialization
                ? new SpecializationResource($this->specialization)
                : null,
            'career_path' => $this->careerPath
                ? ['id' => $this->careerPath->career_path_id, 'name' => $this->careerPath->path_name]
                : null,
            'student_card_image_url' => Storage::disk('public')->url($this->student_card_image),
        ];
    }
}
