<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccessMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'role:admin'])->get('/api/test/admin', fn () => ['ok' => true]);
        Route::middleware(['api', 'auth:sanctum', 'role:student', 'approved'])->get('/api/test/student', fn () => ['ok' => true]);
    }

    public function test_the_role_middleware_lets_the_right_role_through(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/test/admin')->assertOk();
    }

    public function test_the_role_middleware_rejects_other_roles(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/test/admin')
            ->assertForbidden()
            ->assertJsonPath('code', 'forbidden');
    }

    public function test_the_approved_middleware_lets_approved_students_through(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/test/student')->assertOk();
    }

    public function test_the_approved_middleware_rejects_pending_and_rejected_accounts(): void
    {
        Sanctum::actingAs(User::factory()->pending()->create());
        $this->getJson('/api/test/student')->assertForbidden()->assertJsonPath('code', 'account_pending');

        Sanctum::actingAs(User::factory()->rejected()->create());
        $this->getJson('/api/test/student')->assertForbidden()->assertJsonPath('code', 'account_rejected');
    }
}
