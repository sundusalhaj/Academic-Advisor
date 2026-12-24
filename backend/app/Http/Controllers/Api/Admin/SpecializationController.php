<?php

namespace App\Http\Controllers\Api\Admin;

use App\Actions\DeleteUnusedRecord;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveSpecializationRequest;
use App\Http\Resources\Admin\SpecializationResource;
use App\Models\Specialization;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class SpecializationController extends Controller
{
    private const USED_BY = [
        'students' => ['relation' => 'students', 'label' => 'الطلاب'],
        'courses' => ['relation' => 'courses', 'label' => 'المقررات'],
    ];

    public function index(): AnonymousResourceCollection
    {
        return SpecializationResource::collection(
            Specialization::query()->withCount('students')->orderBy('specialization_id')->get()
        );
    }

    public function store(SaveSpecializationRequest $request): JsonResponse
    {
        return $this->save($request, new Specialization)->response()->setStatusCode(201);
    }

    public function show(Specialization $specialization): SpecializationResource
    {
        return new SpecializationResource($specialization);
    }

    public function update(SaveSpecializationRequest $request, Specialization $specialization): SpecializationResource
    {
        return $this->save($request, $specialization);
    }

    public function destroy(Specialization $specialization, DeleteUnusedRecord $delete): Response
    {
        $delete->handle($specialization, "اختصاص «{$specialization->specialization_name}»", self::USED_BY);

        return response()->noContent();
    }

    private function save(SaveSpecializationRequest $request, Specialization $specialization): SpecializationResource
    {
        $specialization->fill([
            'specialization_name' => $request->validated('name'),
            'description' => $request->validated('description'),
        ])->save();

        return new SpecializationResource($specialization);
    }
}
