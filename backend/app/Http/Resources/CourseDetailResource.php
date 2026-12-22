<?php

namespace App\Http\Resources;

use App\Models\Course;
use App\Models\StudentCourse;
use Illuminate\Http\Request;

class CourseDetailResource extends CourseResource
{
    public function __construct(Course $course, private readonly array $evaluationStats)
    {
        parent::__construct($course);
    }

    public function toArray(Request $request): array
    {
        $myStatus = $this->students->first()?->pivot->status;
        $myEvaluation = $this->evaluations->first();

        return [
            ...parent::toArray($request),
            'prerequisites' => CourseResource::collection($this->prerequisites),
            'dependents' => CourseResource::collection($this->dependents),
            'specializations' => SpecializationResource::collection($this->specializations),
            'resources' => LearningResourceResource::collection($this->resources),
            'career_paths' => $this->careerPaths->map(fn ($path) => [
                'id' => $path->career_path_id,
                'name' => $path->path_name,
                'relevance_level' => (int) $path->pivot->relevance_level,
            ])->values(),
            'evaluation_stats' => $this->evaluationStats,
            'my_status' => $myStatus,
            'my_evaluation' => $myEvaluation ? new EvaluationResource($myEvaluation) : null,
            'can_evaluate' => $myStatus === StudentCourse::STATUS_PASSED,
        ];
    }
}
