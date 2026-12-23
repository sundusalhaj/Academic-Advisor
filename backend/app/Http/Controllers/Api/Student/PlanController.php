<?php

namespace App\Http\Controllers\Api\Student;

use App\Actions\CreateStudyPlan;
use App\Http\Controllers\Controller;
use App\Http\Requests\Student\StorePlanRequest;
use App\Http\Resources\StudyPlanResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class PlanController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $plans = $request->user()->profile->studyPlans()
            ->with('student', 'courses')
            ->latest()
            ->latest('plan_id')
            ->get();

        return StudyPlanResource::collection($plans);
    }

    public function store(StorePlanRequest $request, CreateStudyPlan $createPlan): JsonResponse
    {
        $plan = $createPlan->handle($request->user()->profile, $request->validated());

        return (new StudyPlanResource($plan->load('student', 'courses')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, int $plan): StudyPlanResource
    {
        return new StudyPlanResource(
            $request->user()->profile->studyPlans()->with('student', 'courses')->findOrFail($plan)
        );
    }

    public function destroy(Request $request, int $plan): Response
    {
        $request->user()->profile->studyPlans()->findOrFail($plan)->delete();

        return response()->noContent();
    }
}
