<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EvaluationResource;
use App\Models\Course;
use App\Services\EvaluationStatistics;
use Illuminate\Http\JsonResponse;

class EvaluationController extends Controller
{
    public function index(Course $course, EvaluationStatistics $statistics): JsonResponse
    {
        $evaluations = $course->evaluations()->latest()->latest('evaluation_id')->get();

        return response()->json(['data' => [
            'stats' => $statistics->forCourse($course->course_id),
            'items' => EvaluationResource::collection($evaluations),
        ]]);
    }
}
