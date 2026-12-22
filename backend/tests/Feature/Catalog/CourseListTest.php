<?php

namespace Tests\Feature\Catalog;

use App\Models\Course;
use App\Models\Specialization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseListTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_catalog_requires_authentication(): void
    {
        $this->getJson('/api/courses')->assertUnauthorized();
        $this->getJson('/api/specializations')->assertUnauthorized();
    }

    public function test_specializations_are_listed(): void
    {
        $this->seed();
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/specializations')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonStructure(['data' => [['id', 'name', 'description']]])
            ->assertJsonPath('data.0.name', 'هندسة البرمجيات ونظم المعلومات');
    }

    public function test_courses_are_listed_in_the_course_shape(): void
    {
        $course = Course::factory()->create(['course_code' => 'RQF104', 'course_name' => 'رياضيات 1', 'credit_hours' => 3, 'semester_number' => 1]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses')
            ->assertOk()
            ->assertExactJson(['data' => [[
                'id' => $course->course_id,
                'code' => 'RQF104',
                'name' => 'رياضيات 1',
                'credit_hours' => 3,
                'semester_number' => 1,
                'description' => null,
            ]]]);
    }

    public function test_courses_are_ordered_by_semester_then_code(): void
    {
        Course::factory()->create(['course_code' => 'B2', 'semester_number' => 2]);
        Course::factory()->create(['course_code' => 'Z1', 'semester_number' => 1]);
        Course::factory()->create(['course_code' => 'A2', 'semester_number' => 2]);
        Course::factory()->create(['course_code' => 'A1', 'semester_number' => 1]);
        Sanctum::actingAs(User::factory()->create());

        $codes = collect($this->getJson('/api/courses')->json('data'))->pluck('code')->all();

        $this->assertSame(['A1', 'Z1', 'A2', 'B2'], $codes);
    }

    public function test_courses_are_filtered_by_semester(): void
    {
        $this->seed();
        Sanctum::actingAs(User::factory()->create());

        $response = $this->getJson('/api/courses?semester=9')->assertOk()->assertJsonCount(10, 'data');

        $this->assertSame([9], collect($response->json('data'))->pluck('semester_number')->unique()->values()->all());
    }

    public function test_courses_are_filtered_by_specialization(): void
    {
        $this->seed();
        Sanctum::actingAs(User::factory()->create());
        $ai = Specialization::where('specialization_name', 'الذكاء الصنعي')->sole();

        $response = $this->getJson("/api/courses?specialization_id={$ai->specialization_id}&semester=10")->assertOk();

        $this->assertEqualsCanonicalizing(
            ['RQITC043', 'RQITE051', 'RQITE058', 'RQITE059'],
            collect($response->json('data'))->pluck('code')->all(),
        );
    }

    public function test_courses_are_searched_by_name_or_code(): void
    {
        $this->seed();
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/courses?search='.urlencode('قواعد معطيات'))
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.code', 'RQITC625');

        $this->getJson('/api/courses?search=rqite05')
            ->assertOk()
            ->assertJsonCount(6, 'data');
    }

    public function test_invalid_filters_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/courses?semester=11&specialization_id=999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['semester', 'specialization_id']);
    }
}
