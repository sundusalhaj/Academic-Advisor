<?php

namespace App\Http\Controllers\Api\Student;

use App\Actions\ReplaceStudentCourses;
use App\Actions\SaveStudentCourse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ReplaceCoursesRequest;
use App\Http\Requests\Student\SaveCourseRequest;
use App\Http\Resources\StudentCourseResource;
use App\Models\Course;
use App\Models\StudentProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class CourseController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return $this->list($request->user()->profile);
    }

    public function replace(ReplaceCoursesRequest $request, ReplaceStudentCourses $replaceCourses): AnonymousResourceCollection
    {
        $profile = $request->user()->profile;

        $replaceCourses->handle($profile, $request->validated('courses'));

        return $this->list($profile);
    }

    public function update(SaveCourseRequest $request, Course $course, SaveStudentCourse $saveCourse): StudentCourseResource
    {
        return new StudentCourseResource(
            $saveCourse->handle($request->user()->profile, $course, $request->validated())
        );
    }

    public function destroy(Request $request, Course $course): Response
    {
        $removed = $request->user()->profile->completedCourses()->detach($course->course_id);

        abort_if($removed === 0, 404);

        return response()->noContent();
    }

    private function list(StudentProfile $profile): AnonymousResourceCollection
    {
        return StudentCourseResource::collection($profile->completedCourses()->ordered()->get());
    }
}
