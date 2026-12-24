<?php

namespace App\Http\Controllers\Api;

use App\Actions\BuildCourseGraph;
use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\CourseGraphRequest;
use App\Http\Requests\Catalog\ListCoursesRequest;
use App\Http\Resources\CourseDetailResource;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Services\EvaluationStatistics;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CourseController extends Controller
{
    public function index(ListCoursesRequest $request): AnonymousResourceCollection
    {
        return CourseResource::collection(
            Course::query()->filter($request->validated())->ordered()->get()
        );
    }

    public function graph(CourseGraphRequest $request, BuildCourseGraph $buildGraph): JsonResponse
    {
        $specializationId = $request->validated('specialization_id');

        return response()->json([
            'data' => $buildGraph->handle($request->user(), $specializationId !== null ? (int) $specializationId : null),
        ]);
    }

    public function show(Request $request, Course $course, EvaluationStatistics $statistics): CourseDetailResource
    {
        $studentId = $request->user()->profile?->user_id ?? 0;

        $course->load([
            'prerequisites' => fn (BelongsToMany $query) => $query->ordered(),
            'dependents' => fn (BelongsToMany $query) => $query->ordered(),
            'specializations' => fn (BelongsToMany $query) => $query->orderBy('specialization.specialization_id'),
            'resources' => fn (BelongsToMany $query) => $query->orderBy('learning_resource.resource_id'),
            'careerPaths' => fn (BelongsToMany $query) => $query->orderByPivot('relevance_level', 'desc')->orderBy('career_path.career_path_id'),
            'students' => fn (BelongsToMany $query) => $query->where('student_profile.user_id', $studentId),
            'evaluations' => fn (HasMany $query) => $query->where('user_id', $studentId),
        ]);

        return new CourseDetailResource($course, $statistics->forCourse($course->course_id));
    }
}
