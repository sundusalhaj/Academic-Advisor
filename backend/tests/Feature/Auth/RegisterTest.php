<?php

namespace Tests\Feature\Auth;

use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RegisterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    public function test_a_student_can_request_an_account(): void
    {
        $response = $this->post('/api/auth/register', $this->payload(['email' => 'sara@example.com']), ['Accept' => 'application/json']);

        $response->assertCreated()
            ->assertJsonPath('message', 'تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير')
            ->assertJsonPath('data.role', 'student')
            ->assertJsonPath('data.account_status', 'pending')
            ->assertJsonPath('data.email', 'sara@example.com')
            ->assertJsonPath('data.profile.university_id', '202112345')
            ->assertJsonPath('data.profile.full_name', 'سارة أحمد')
            ->assertJsonPath('data.profile.academic_year', 3)
            ->assertJsonPath('data.profile.gpa', null)
            ->assertJsonPath('data.profile.specialization', null)
            ->assertJsonPath('data.profile.career_path', null)
            ->assertJsonMissingPath('data.token')
            ->assertJsonMissingPath('token');

        $user = User::firstOrFail();
        $this->assertSame(User::STATUS_PENDING, $user->account_status);
        $this->assertTrue(Hash::check('secret-pass', $user->password_hash));

        $profile = $user->profile;
        $this->assertStringStartsWith('student-cards/', $profile->student_card_image);
        Storage::disk('public')->assertExists($profile->student_card_image);
        $response->assertJsonPath('data.profile.student_card_image_url', Storage::disk('public')->url($profile->student_card_image));
    }

    public function test_email_is_optional(): void
    {
        $this->post('/api/auth/register', $this->payload(), ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.email', null);
    }

    public function test_a_university_id_can_only_be_registered_once(): void
    {
        StudentProfile::factory()->create(['university_id' => '202112345']);

        $this->post('/api/auth/register', $this->payload(), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.university_id.0', 'الرقم الجامعي مسجل مسبقاً');

        $this->assertSame(1, User::count());
        $this->assertEmpty(Storage::disk('public')->allFiles());
    }

    public function test_required_fields_are_validated_with_arabic_messages(): void
    {
        $this->postJson('/api/auth/register', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'university_id', 'full_name', 'academic_year', 'password', 'password_confirmation', 'student_card_image',
            ])
            ->assertJsonPath('errors.full_name.0', 'حقل الاسم الكامل مطلوب.');
    }

    public function test_invalid_values_are_rejected(): void
    {
        $this->post('/api/auth/register', $this->payload([
            'academic_year' => 6,
            'password_confirmation' => 'something-else',
            'email' => 'not-an-email',
            'student_card_image' => UploadedFile::fake()->create('card.pdf', 10, 'application/pdf'),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['academic_year', 'password', 'email', 'student_card_image']);

        $this->assertSame(0, User::count());
    }

    public function test_the_student_card_must_not_exceed_4_mb(): void
    {
        $this->post('/api/auth/register', $this->payload([
            'student_card_image' => $this->card()->size(4097),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['student_card_image']);
    }

    public function test_a_taken_email_is_rejected(): void
    {
        User::factory()->create(['email' => 'sara@example.com']);

        $this->post('/api/auth/register', $this->payload(['email' => 'sara@example.com']), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'university_id' => '202112345',
            'full_name' => 'سارة أحمد',
            'academic_year' => 3,
            'password' => 'secret-pass',
            'password_confirmation' => 'secret-pass',
            'student_card_image' => $this->card(),
        ], $overrides);
    }

    /**
     * A real 1x1 PNG (GD is not available to generate one).
     */
    private function card(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            'card.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
        );
    }
}
