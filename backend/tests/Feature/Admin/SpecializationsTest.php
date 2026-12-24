<?php

namespace Tests\Feature\Admin;

use App\Models\Course;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SpecializationsTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/admin/specializations';

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->admin()->create());
    }

    public function test_the_list_shows_how_many_students_chose_each_one(): void
    {
        [$used, $unused] = Specialization::factory()->count(2)->create();
        StudentProfile::factory()->count(2)->create(['specialization_id' => $used->specialization_id]);

        $this->getJson(self::URL)
            ->assertOk()
            ->assertJsonPath('data.*.id', [$used->specialization_id, $unused->specialization_id])
            ->assertJsonPath('data.*.students_count', [2, 0]);
    }

    public function test_a_specialization_can_be_created_shown_and_updated(): void
    {
        $response = $this->postJson(self::URL, ['name' => 'أمن المعلومات', 'description' => 'وصف'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'أمن المعلومات')
            ->assertJsonPath('data.description', 'وصف');
        $url = self::URL.'/'.$response->json('data.id');

        $this->getJson($url)->assertOk()->assertExactJson($response->json());
        $this->putJson($url, ['name' => 'أمن المعلومات'])->assertOk()->assertJsonPath('data.description', null);
        $this->putJson($url, ['name' => 'الأمن السيبراني'])->assertOk()->assertJsonPath('data.name', 'الأمن السيبراني');
    }

    public function test_the_name_is_required_and_unique(): void
    {
        [$first, $second] = Specialization::factory()->count(2)->create();

        $this->postJson(self::URL, [])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->postJson(self::URL, ['name' => str_repeat('ا', 101)])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->putJson(self::URL."/{$second->specialization_id}", ['name' => $first->specialization_name])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_only_an_unused_specialization_can_be_deleted(): void
    {
        [$used, $unused] = Specialization::factory()->count(2)->create();
        $student = StudentProfile::factory()->create(['specialization_id' => $used->specialization_id]);
        $used->courses()->attach(Course::factory()->count(2)->create());

        $this->deleteJson(self::URL."/{$used->specialization_id}")
            ->assertConflict()
            ->assertJsonPath('code', 'in_use')
            ->assertJsonPath('usage', ['students' => 1, 'courses' => 2]);
        $this->assertSame($used->specialization_id, $student->refresh()->specialization_id);
        $this->assertDatabaseCount('specialization_course', 2);

        $this->deleteJson(self::URL."/{$unused->specialization_id}")->assertNoContent();
        $this->assertModelMissing($unused);
    }
}
