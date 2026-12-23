<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\StudentProfile;
use App\Models\StudyPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\CreatesAcademicRecords;
use Tests\TestCase;

class SavedPlansTest extends TestCase
{
    use CreatesAcademicRecords, RefreshDatabase;

    private const URL = '/api/student/plans';

    private StudentProfile $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = $this->readyStudent();
        Sanctum::actingAs($this->student->user);
    }

    public function test_a_pending_student_cannot_use_plans(): void
    {
        $pending = StudentProfile::factory()->for(User::factory()->pending())->create();
        $plan = $this->planFor($pending);
        Sanctum::actingAs($pending->user);

        $this->getJson(self::URL)->assertForbidden()->assertJsonPath('code', 'account_pending');
        $this->getJson(self::URL."/{$plan->plan_id}")->assertForbidden();
        $this->deleteJson(self::URL."/{$plan->plan_id}")->assertForbidden();
        $this->assertModelExists($plan);
    }

    public function test_the_list_holds_only_the_students_plans_newest_first(): void
    {
        $this->travelTo('2026-10-01 10:00:00');
        $old = $this->planFor($this->student);
        $this->travelTo('2026-10-02 10:00:00');
        $recent = $this->planFor($this->student);
        $sameSecond = $this->planFor($this->student);
        $this->planFor($this->readyStudent());

        $this->getJson(self::URL)
            ->assertOk()
            ->assertJsonPath('data.*.id', [$sameSecond->plan_id, $recent->plan_id, $old->plan_id])
            ->assertJsonPath('data.2.created_at', '2026-10-01T10:00:00.000000Z');
    }

    public function test_the_number_of_queries_does_not_grow_with_the_plans(): void
    {
        $this->planFor($this->student);
        $this->getJson(self::URL)->assertOk();
        DB::enableQueryLog();
        $this->getJson(self::URL)->assertOk();
        $before = count(DB::getQueryLog());

        $this->planFor($this->student);
        $this->planFor($this->student);
        DB::flushQueryLog();
        $this->getJson(self::URL)->assertOk()->assertJsonCount(3, 'data');

        $this->assertCount($before, DB::getQueryLog());
    }

    public function test_a_plan_shows_its_courses_in_catalog_order(): void
    {
        $plan = $this->planFor($this->student, ['term' => 'summer', 'target_semester' => 4]);
        $later = Course::factory()->create(['semester_number' => 9]);
        $earlier = Course::factory()->create(['semester_number' => 1]);
        $plan->courses()->sync([$later->course_id, $earlier->course_id]);

        $this->getJson(self::URL."/{$plan->plan_id}")
            ->assertOk()
            ->assertJsonPath('data.id', $plan->plan_id)
            ->assertJsonPath('data.term', 'summer')
            ->assertJsonPath('data.target_semester', 4)
            ->assertJsonPath('data.max_credit_hours', 9)
            ->assertJsonPath('data.courses.*.id', [$earlier->course_id, $later->course_id]);
    }

    public function test_the_limit_follows_the_students_current_gpa(): void
    {
        $plan = $this->planFor($this->student);
        $this->getJson(self::URL."/{$plan->plan_id}")->assertJsonPath('data.max_credit_hours', 18);

        $this->student->update(['gpa' => 3.2]);
        $this->getJson(self::URL."/{$plan->plan_id}")->assertJsonPath('data.max_credit_hours', 21);

        $this->student->update(['gpa' => null]);
        $this->getJson(self::URL."/{$plan->plan_id}")->assertOk()->assertJsonPath('data.max_credit_hours', 18);
    }

    public function test_a_plan_can_be_deleted(): void
    {
        $plan = $this->planFor($this->student);

        $this->deleteJson(self::URL."/{$plan->plan_id}")->assertNoContent();

        $this->assertDatabaseCount('study_plan', 0);
        $this->assertDatabaseCount('study_plan_course', 0);
        $this->deleteJson(self::URL."/{$plan->plan_id}")->assertNotFound();
    }

    public function test_another_students_plan_is_not_found(): void
    {
        $plan = $this->planFor($this->readyStudent());

        $this->getJson(self::URL."/{$plan->plan_id}")
            ->assertNotFound()
            ->assertJsonPath('message', 'العنصر المطلوب غير موجود');
        $this->deleteJson(self::URL."/{$plan->plan_id}")->assertNotFound();
        $this->assertModelExists($plan);
    }

    private function planFor(StudentProfile $student, array $attributes = []): StudyPlan
    {
        $plan = $student->studyPlans()->create(['target_semester' => 3, 'total_credit_hours' => 3, ...$attributes]);
        $plan->courses()->attach(Course::factory()->create(['credit_hours' => 3]));

        return $plan;
    }
}
