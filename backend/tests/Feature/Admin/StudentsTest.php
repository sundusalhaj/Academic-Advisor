<?php

namespace Tests\Feature\Admin;

use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentsTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/admin/students';

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create();
        Sanctum::actingAs($this->admin);
    }

    public function test_the_list_holds_only_students_newest_first(): void
    {
        $this->travelTo('2026-10-01 10:00:00');
        $old = $this->student();
        $this->travelTo('2026-10-02 10:00:00');
        $recent = $this->student();
        $sameSecond = $this->student();

        $this->getJson(self::URL)
            ->assertOk()
            ->assertJsonPath('data.*.id', [$sameSecond->user_id, $recent->user_id, $old->user_id])
            ->assertJsonStructure(['data' => [['id', 'role', 'account_status', 'email', 'created_at', 'profile' => [
                'university_id', 'full_name', 'academic_year', 'gpa', 'specialization', 'career_path', 'student_card_image_url',
            ]]]]);
    }

    public function test_the_list_can_be_filtered_by_status(): void
    {
        $this->student();
        $pending = $this->student('pending');
        $this->student('rejected');

        $this->getJson(self::URL.'?status=pending')->assertOk()->assertJsonPath('data.*.id', [$pending->user_id]);
        $this->getJson(self::URL.'?status=')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson(self::URL.'?status=blocked')->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_search_matches_the_name_or_the_university_id(): void
    {
        $sara = $this->student('pending', ['full_name' => 'سارة الأحمد', 'university_id' => '2021000111']);
        $omar = $this->student('approved', ['full_name' => 'عمر الخطيب', 'university_id' => '2022000222']);

        $this->getJson(self::URL.'?search='.urlencode('سارة'))->assertOk()->assertJsonPath('data.*.id', [$sara->user_id]);
        $this->getJson(self::URL.'?search=2022')->assertOk()->assertJsonPath('data.*.id', [$omar->user_id]);
        $this->getJson(self::URL.'?search=2022&status=pending')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson(self::URL.'?search[]=2022')->assertUnprocessable()->assertJsonValidationErrors('search');
    }

    public function test_the_number_of_queries_does_not_grow_with_the_students(): void
    {
        $specializationId = Specialization::factory()->create()->specialization_id;
        $this->student('approved', ['specialization_id' => $specializationId]);
        DB::enableQueryLog();
        $this->getJson(self::URL)->assertOk();
        $before = count(DB::getQueryLog());

        $this->student('approved', ['specialization_id' => $specializationId]);
        $this->student('approved', ['specialization_id' => $specializationId]);
        DB::flushQueryLog();
        $this->getJson(self::URL)->assertOk()->assertJsonCount(3, 'data');

        $this->assertCount($before, DB::getQueryLog());
    }

    public function test_a_pending_or_rejected_student_can_be_approved(): void
    {
        foreach (['pending', 'rejected', 'approved'] as $status) {
            $student = $this->student($status);

            $this->postJson(self::URL."/{$student->user_id}/approve")
                ->assertOk()
                ->assertJsonPath('data.id', $student->user_id)
                ->assertJsonPath('data.account_status', 'approved')
                ->assertJsonPath('data.profile.full_name', $student->profile->full_name);
            $this->assertSame('approved', $student->refresh()->account_status);
        }
    }

    public function test_approving_again_keeps_the_students_tokens(): void
    {
        $student = $this->student();
        $student->createToken('api');

        $this->postJson(self::URL."/{$student->user_id}/approve")->assertOk();

        $this->assertSame(1, $student->tokens()->count());
    }

    public function test_rejecting_revokes_only_that_students_tokens(): void
    {
        $student = $this->student();
        $student->createToken('api');
        $student->createToken('api');
        $other = $this->student();
        $other->createToken('api');

        $this->postJson(self::URL."/{$student->user_id}/reject")
            ->assertOk()
            ->assertJsonPath('data.account_status', 'rejected');

        $this->assertSame('rejected', $student->refresh()->account_status);
        $this->assertSame(0, $student->tokens()->count());
        $this->assertSame(1, $other->tokens()->count());
    }

    public function test_a_rejected_student_can_no_longer_use_an_old_token(): void
    {
        $student = $this->student();
        $token = $student->createToken('api')->plainTextToken;
        $this->postJson(self::URL."/{$student->user_id}/reject")->assertOk();
        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_a_pending_or_already_rejected_student_can_be_rejected(): void
    {
        foreach (['pending', 'rejected'] as $status) {
            $student = $this->student($status);

            $this->postJson(self::URL."/{$student->user_id}/reject")->assertOk()->assertJsonPath('data.account_status', 'rejected');
        }
    }

    public function test_an_id_that_is_not_a_student_is_not_found(): void
    {
        foreach (['approve', 'reject'] as $action) {
            $this->postJson(self::URL."/{$this->admin->user_id}/{$action}")->assertNotFound();
            $this->postJson(self::URL."/999999/{$action}")->assertNotFound();
        }

        $this->assertSame('approved', $this->admin->refresh()->account_status);
    }

    private function student(string $status = 'approved', array $profile = []): User
    {
        return StudentProfile::factory()
            ->for(User::factory()->state(['account_status' => $status]))
            ->create($profile)
            ->user;
    }
}
