<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Route as Router;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_use_any_admin_route(): void
    {
        foreach ($this->adminRoutes() as [$method, $uri]) {
            $this->assertSame(401, $this->json($method, $uri)->status(), "{$method} {$uri}");
        }
    }

    public function test_students_cannot_use_any_admin_route(): void
    {
        Sanctum::actingAs(User::factory()->create());

        foreach ($this->adminRoutes() as [$method, $uri]) {
            $response = $this->json($method, $uri);

            $this->assertSame(403, $response->status(), "{$method} {$uri}");
            $this->assertSame('forbidden', $response->json('code'), "{$method} {$uri}");
        }
    }

    private function adminRoutes(): array
    {
        $routes = collect(Router::getRoutes()->getRoutes())
            ->filter(fn (Route $route) => str_starts_with($route->uri(), 'api/admin'))
            ->flatMap(fn (Route $route) => array_map(
                fn (string $method) => [$method, '/'.preg_replace('/\{\w+\}/', '1', $route->uri())],
                array_diff($route->methods(), ['HEAD']),
            ))
            ->values()
            ->all();

        $this->assertNotEmpty($routes);

        return $routes;
    }
}
