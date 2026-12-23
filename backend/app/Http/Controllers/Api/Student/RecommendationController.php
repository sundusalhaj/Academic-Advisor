<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\RecommendationsRequest;
use App\Http\Resources\RecommendationResource;
use App\Models\StudyPlan;
use App\Services\CourseRecommender;
use App\Services\CreditHourLimit;
use Illuminate\Http\JsonResponse;

class RecommendationController extends Controller
{
    public function index(RecommendationsRequest $request, CourseRecommender $recommender, CreditHourLimit $limit): JsonResponse
    {
        $student = $request->user()->profile;
        $term = $request->validated('term') ?? StudyPlan::TERM_REGULAR;

        return response()->json(['data' => [
            'max_credit_hours' => $limit->for($term, $student->gpa),
            'courses' => RecommendationResource::collection($recommender->recommend($student)),
        ]]);
    }
}
