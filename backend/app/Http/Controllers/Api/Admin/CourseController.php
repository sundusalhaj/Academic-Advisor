<?php

namespace App\Http\Controllers\Api\Admin;

use App\Actions\DeleteUnusedRecord;
use App\Actions\SaveCourse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveCourseRequest;
use App\Http\Resources\Admin\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class CourseController extends Controller
{
    private const RELATIONS = ['prerequisites:course_id', 'specializations:specialization_id'];

    private const USED_BY = [
        'students' => ['relation' => 'students', 'label' => 'سجلات الطلاب'],
        'plans' => ['relation' => 'studyPlans', 'label' => 'الخطط الدراسية'],
        'evaluations' => ['relation' => 'evaluations', 'label' => 'التقييمات'],
        'prerequisite_for' => ['relation' => 'dependents', 'label' => 'مقررات تتطلبه'],
    ];

    public function index(): AnonymousResourceCollection
    {
        return CourseResource::collection(Course::query()->with(self::RELATIONS)->ordered()->get());
    }

    public function store(SaveCourseRequest $request, SaveCourse $saveCourse): JsonResponse
    {
        return $this->resource($saveCourse->handle(new Course, $request->validated()))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Course $course): CourseResource
    {
        return $this->resource($course);
    }

    public function update(SaveCourseRequest $request, Course $course, SaveCourse $saveCourse): CourseResource
    {
        return $this->resource($saveCourse->handle($course, $request->validated()));
    }

    public function destroy(Course $course, DeleteUnusedRecord $delete): Response
    {
        $delete->handle($course, "مقرر «{$course->course_name}»", self::USED_BY);

        return response()->noContent();
    }

    private function resource(Course $course): CourseResource
    {
        return new CourseResource($course->load(self::RELATIONS));
    }
}
