<?php

namespace App\Http\Controllers\Api\Student;

use App\Actions\CreateStudyPlan;
use App\Http\Controllers\Controller;
use App\Http\Requests\Student\StorePlanRequest;
use App\Http\Resources\StudyPlanResource;
use Illuminate\Http\JsonResponse;

class PlanController extends Controller
{
    public function store(StorePlanRequest $request, CreateStudyPlan $createPlan): JsonResponse
    {
        $plan = $createPlan->handle($request->user()->profile, $request->validated());

        return (new StudyPlanResource($plan->load('student', 'courses')))
            ->response()
            ->setStatusCode(201);
    }
}
