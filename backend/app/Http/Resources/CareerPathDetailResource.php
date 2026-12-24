<?php

namespace App\Http\Resources;

use App\Models\Course;
use App\Models\Skill;
use Illuminate\Http\Request;

class CareerPathDetailResource extends CareerPathResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'skills' => $this->skills->map(fn (Skill $skill) => [
                'id' => $skill->skill_id,
                'name' => $skill->skill_name,
                'description' => $skill->description,
                'step_order' => (int) $skill->pivot->step_order,
                'resources' => LearningResourceResource::collection($skill->resources),
            ])->values(),
            'courses' => $this->courses->map(fn (Course $course) => [
                'course' => new CourseResource($course),
                'relevance_level' => (int) $course->pivot->relevance_level,
            ])->values(),
        ];
    }
}
