<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SpecializationResource;
use App\Models\Specialization;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SpecializationController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return SpecializationResource::collection(
            Specialization::query()->orderBy('specialization_id')->get()
        );
    }
}
