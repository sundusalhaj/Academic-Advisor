<?php

use App\Http\Controllers\Api\Admin\CourseController as AdminCourseController;
use App\Http\Controllers\Api\Admin\SpecializationController as AdminSpecializationController;
use App\Http\Controllers\Api\Admin\StudentController as AdminStudentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CareerPathController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\EvaluationController;
use App\Http\Controllers\Api\SpecializationController;
use App\Http\Controllers\Api\Student\CourseController as StudentCourseController;
use App\Http\Controllers\Api\Student\EvaluationController as StudentEvaluationController;
use App\Http\Controllers\Api\Student\PlanController;
use App\Http\Controllers\Api\Student\ProfileController;
use App\Http\Controllers\Api\Student\RecommendationController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('specializations', [SpecializationController::class, 'index']);
    Route::get('courses', [CourseController::class, 'index']);
    Route::get('courses/graph', [CourseController::class, 'graph']);
    Route::get('courses/{course}', [CourseController::class, 'show'])->whereNumber('course');
    Route::get('courses/{course}/evaluations', [EvaluationController::class, 'index'])->whereNumber('course');

    Route::get('career-paths', [CareerPathController::class, 'index']);
    Route::get('career-paths/{careerPath}', [CareerPathController::class, 'show'])->whereNumber('careerPath');
});

Route::middleware(['auth:sanctum', 'role:student', 'approved'])->prefix('student')->group(function () {
    Route::get('profile', [ProfileController::class, 'show']);
    Route::put('profile', [ProfileController::class, 'update']);

    Route::get('courses', [StudentCourseController::class, 'index']);
    Route::put('courses', [StudentCourseController::class, 'replace']);
    Route::put('courses/{course}', [StudentCourseController::class, 'update'])->whereNumber('course');
    Route::delete('courses/{course}', [StudentCourseController::class, 'destroy'])->whereNumber('course');

    Route::put('courses/{course}/evaluation', [StudentEvaluationController::class, 'update'])->whereNumber('course');
    Route::delete('courses/{course}/evaluation', [StudentEvaluationController::class, 'destroy'])->whereNumber('course');

    Route::get('recommendations', [RecommendationController::class, 'index']);

    Route::get('plans', [PlanController::class, 'index']);
    Route::post('plans', [PlanController::class, 'store']);
    Route::get('plans/{plan}', [PlanController::class, 'show'])->whereNumber('plan');
    Route::delete('plans/{plan}', [PlanController::class, 'destroy'])->whereNumber('plan');
});

Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('students', [AdminStudentController::class, 'index']);
    Route::post('students/{student}/approve', [AdminStudentController::class, 'approve'])->whereNumber('student');
    Route::post('students/{student}/reject', [AdminStudentController::class, 'reject'])->whereNumber('student');

    Route::apiResource('courses', AdminCourseController::class)->whereNumber('course');
    Route::apiResource('specializations', AdminSpecializationController::class)->whereNumber('specialization');
});
