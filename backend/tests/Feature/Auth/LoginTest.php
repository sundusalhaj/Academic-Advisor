<?php

namespace Tests\Feature\Auth;

use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_approved_student_logs_in_with_the_university_id(): void
    {
        $specialization = Specialization::factory()->create(['specialization_name' => 'الذكاء الصنعي']);
        $this->student('approved', ['specialization_id' => $specialization->specialization_id]);

        $response = $this->postJson('/api/auth/login', ['login' => '202112345', 'password' => 'password']);

        $response->assertOk()
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'role', 'account_status', 'email', 'created_at', 'profile']]])
            ->assertJsonPath('data.user.role', 'student')
            ->assertJsonPath('data.user.account_status', 'approved')
            ->assertJsonPath('data.user.profile.university_id', '202112345')
            ->assertJsonPath('data.user.profile.specialization.name', 'الذكاء الصنعي');

        $this->withToken($response->json('data.token'))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.profile.university_id', '202112345');
    }

    public function test_a_pending_student_cannot_log_in(): void
    {
        $this->student('pending');

        $this->postJson('/api/auth/login', ['login' => '202112345', 'password' => 'password'])
            ->assertForbidden()
            ->assertJsonPath('code', 'account_pending')
            ->assertJsonPath('message', 'حسابك بانتظار موافقة المدير')
            ->assertJsonMissingPath('data.token');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_a_rejected_student_cannot_log_in(): void
    {
        $this->student('rejected');

        $this->postJson('/api/auth/login', ['login' => '202112345', 'password' => 'password'])
            ->assertForbidden()
            ->assertJsonPath('code', 'account_rejected');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_a_wrong_password_is_a_validation_error_on_login(): void
    {
        $this->student('pending');

        $this->postJson('/api/auth/login', ['login' => '202112345', 'password' => 'wrong-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['login']);
    }

    public function test_an_unknown_login_is_a_validation_error(): void
    {
        $this->postJson('/api/auth/login', ['login' => 'nobody', 'password' => 'password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['login']);
    }

    public function test_login_and_password_are_required(): void
    {
        $this->postJson('/api/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['login', 'password']);
    }

    public function test_an_admin_logs_in_with_the_email(): void
    {
        User::factory()->admin()->create(['email' => 'admin@example.com']);

        $this->postJson('/api/auth/login', ['login' => 'admin@example.com', 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonPath('data.user.email', 'admin@example.com')
            ->assertJsonPath('data.user.profile', null);
    }

    public function test_a_student_cannot_log_in_with_the_email(): void
    {
        $this->student('approved', [], ['email' => 'sara@example.com']);

        $this->postJson('/api/auth/login', ['login' => 'sara@example.com', 'password' => 'password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['login']);
    }

    public function test_me_requires_a_token(): void
    {
        $this->getJson('/api/auth/me')
            ->assertUnauthorized()
            ->assertExactJson(['message' => 'Unauthenticated.']);
    }

    public function test_api_routes_answer_in_json_without_an_accept_header(): void
    {
        $this->get('/api/auth/me')->assertUnauthorized()->assertJsonPath('message', 'Unauthenticated.');
        $this->get('/api/does-not-exist')->assertNotFound()->assertJsonPath('message', 'العنصر المطلوب غير موجود');
    }

    public function test_logout_revokes_the_current_token(): void
    {
        $this->student('approved');
        $token = $this->postJson('/api/auth/login', ['login' => '202112345', 'password' => 'password'])->json('data.token');

        $this->withToken($token)->postJson('/api/auth/logout')->assertNoContent();

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    /**
     * @param  array<string, mixed>  $profile
     * @param  array<string, mixed>  $account
     */
    private function student(string $status, array $profile = [], array $account = []): User
    {
        $user = User::factory()->create(['account_status' => $status, ...$account]);
        StudentProfile::factory()->for($user)->create(['university_id' => '202112345', ...$profile]);

        return $user;
    }
}
