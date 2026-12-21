<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->user_id,
            'role' => $this->role,
            'account_status' => $this->account_status,
            'email' => $this->email,
            'created_at' => $this->created_at?->toISOString(),
            'profile' => $this->isStudent() && $this->profile
                ? new StudentProfileResource($this->profile)
                : null,
        ];
    }
}
