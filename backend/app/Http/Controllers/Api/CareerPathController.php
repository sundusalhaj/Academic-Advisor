<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CareerPathDetailResource;
use App\Http\Resources\CareerPathResource;
use App\Models\CareerPath;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CareerPathController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return CareerPathResource::collection(CareerPath::orderBy('career_path_id')->get());
    }

    public function show(CareerPath $careerPath): CareerPathDetailResource
    {
        return new CareerPathDetailResource($careerPath->load([
            'skills.resources' => fn (BelongsToMany $query) => $query->orderBy('learning_resource.resource_id'),
            'courses' => fn (BelongsToMany $query) => $query->orderByPivot('relevance_level', 'desc')->ordered(),
        ]));
    }
}
