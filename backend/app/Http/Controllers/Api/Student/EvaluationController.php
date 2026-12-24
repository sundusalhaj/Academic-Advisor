<?php

namespace App\Http\Controllers\Api\Student;

use App\Actions\SaveCourseEvaluation;
use App\Http\Controllers\Controller;
use App\Http\Requests\Student\SaveEvaluationRequest;
use App\Http\Resources\EvaluationResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class EvaluationController extends Controller
{
    public function update(SaveEvaluationRequest $request, Course $course, SaveCourseEvaluation $saveEvaluation): JsonResponse
    {
        $evaluation = $saveEvaluation->handle($request->user()->profile, $course, $request->validated());

        return (new EvaluationResource($evaluation))->response()->setStatusCode(200);
    }

    public function destroy(Request $request, Course $course): Response
    {
        $request->user()->profile->courseEvaluations()
            ->where('course_id', $course->course_id)
            ->firstOrFail()
            ->delete();

        return response()->noContent();
    }
}
