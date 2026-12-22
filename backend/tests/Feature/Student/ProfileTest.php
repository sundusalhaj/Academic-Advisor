<?php

namespace Tests\Feature\Student;

use App\Models\CareerPath;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_profile_requires_authentication(): void
    {
        $this->getJson('/api/student/profile')->assertUnauthorized();
        $this->putJson('/api/student/profile', [])->assertUnauthorized();
    }

    public function test_only_students_reach_the_profile(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/student/profile')->assertForbidden()->assertJsonPath('code', 'forbidden');
    }

    public function test_only_approved_students_reach_the_profile(): void
    {
        $pending = StudentProfile::factory()->for(User::factory()->pending())->create();
        Sanctum::actingAs($pending->user);

        $this->getJson('/api/student/profile')->assertForbidden()->assertJsonPath('code', 'account_pending');
        $this->putJson('/api/student/profile', ['gpa' => 3])->assertForbidden()->assertJsonPath('code', 'account_pending');
    }

    public function test_a_student_reads_their_profile(): void
    {
        $profile = $this->student(['full_name' => 'سارة أحمد', 'university_id' => '202112345']);

        $this->getJson('/api/student/profile')
            ->assertOk()
            ->assertJsonPath('data.id', $profile->user_id)
            ->assertJsonPath('data.role', 'student')
            ->assertJsonPath('data.profile.full_name', 'سارة أحمد')
            ->assertJsonPath('data.profile.university_id', '202112345')
            ->assertJsonPath('data.profile.gpa', null)
            ->assertJsonPath('data.profile.specialization', null)
            ->assertJsonPath('data.profile.career_path', null);
    }

    public function test_a_student_updates_their_academic_profile(): void
    {
        $this->student();
        $specialization = Specialization::factory()->create(['specialization_name' => 'الذكاء الصنعي']);
        $path = CareerPath::create(['path_name' => 'Machine Learning Engineer', 'description' => 'ML']);

        $this->putJson('/api/student/profile', [
            'full_name' => 'سارة العلي',
            'academic_year' => 4,
            'gpa' => 3.25,
            'specialization_id' => $specialization->specialization_id,
            'career_path_id' => $path->career_path_id,
        ])
            ->assertOk()
            ->assertJsonPath('data.profile.full_name', 'سارة العلي')
            ->assertJsonPath('data.profile.academic_year', 4)
            ->assertJsonPath('data.profile.gpa', 3.25)
            ->assertJsonPath('data.profile.specialization.name', 'الذكاء الصنعي')
            ->assertJsonPath('data.profile.career_path', ['id' => $path->career_path_id, 'name' => 'Machine Learning Engineer']);
    }

    public function test_only_the_fields_sent_are_changed(): void
    {
        $path = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        $profile = $this->student(['full_name' => 'سارة أحمد', 'academic_year' => 3, 'gpa' => 2.5, 'career_path_id' => $path->career_path_id]);

        $this->putJson('/api/student/profile', ['career_path_id' => null])
            ->assertOk()
            ->assertJsonPath('data.profile.career_path', null)
            ->assertJsonPath('data.profile.full_name', 'سارة أحمد')
            ->assertJsonPath('data.profile.academic_year', 3)
            ->assertJsonPath('data.profile.gpa', 2.5);

        $this->assertNull($profile->fresh()->career_path_id);
    }

    public function test_invalid_values_are_rejected_with_arabic_messages(): void
    {
        $this->student();

        $this->putJson('/api/student/profile', [
            'full_name' => '',
            'academic_year' => 6,
            'gpa' => 4.5,
            'specialization_id' => 999,
            'career_path_id' => 999,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['full_name', 'academic_year', 'gpa', 'specialization_id', 'career_path_id'])
            ->assertJsonPath('errors.gpa.0', 'يجب أن تكون قيمة المعدل بين 0 و 4.')
            ->assertJsonPath('errors.specialization_id.0', 'قيمة الاختصاص غير موجودة.');
    }

    public function test_the_gpa_has_at_most_two_decimals(): void
    {
        $this->student();

        $this->putJson('/api/student/profile', ['gpa' => 3.255])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['gpa']);

        $this->putJson('/api/student/profile', ['gpa' => -1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['gpa']);
    }

    public function test_the_specialization_cannot_be_cleared(): void
    {
        $this->student();

        $this->putJson('/api/student/profile', ['specialization_id' => null])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['specialization_id']);
    }

    private function student(array $attributes = []): StudentProfile
    {
        $profile = StudentProfile::factory()->create($attributes);
        Sanctum::actingAs($profile->user);

        return $profile;
    }
}
