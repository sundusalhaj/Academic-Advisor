<?php

namespace Tests\Feature\Models;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Skill;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RelationshipsTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_has_a_student_profile(): void
    {
        $user = User::factory()->has(StudentProfile::factory(), 'profile')->create();

        $this->assertInstanceOf(StudentProfile::class, $user->profile);
        $this->assertTrue($user->profile->user->is($user));
    }

    public function test_courses_link_prerequisites_and_dependents(): void
    {
        $intro = Course::factory()->create();
        $advanced = Course::factory()->create();
        $advanced->prerequisites()->attach($intro);

        $this->assertTrue($advanced->prerequisites->first()->is($intro));
        $this->assertTrue($intro->dependents->first()->is($advanced));
    }

    public function test_completed_courses_store_status_grade_and_update_time(): void
    {
        $profile = StudentProfile::factory()->create();
        $course = Course::factory()->create();

        $profile->completedCourses()->attach($course, ['status' => 'passed', 'grade' => 87.5]);

        $pivot = $profile->completedCourses()->first()->pivot;
        $this->assertSame('passed', $pivot->status);
        $this->assertSame(87.5, $pivot->grade);
        $this->assertNotNull($pivot->updated_at);
    }

    public function test_career_path_skills_are_ordered_by_step(): void
    {
        $path = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        $second = Skill::create(['skill_name' => 'Databases', 'description' => '...']);
        $first = Skill::create(['skill_name' => 'PHP', 'description' => '...']);

        $path->skills()->attach([$second->skill_id => ['step_order' => 2], $first->skill_id => ['step_order' => 1]]);

        $this->assertSame(['PHP', 'Databases'], $path->skills->pluck('skill_name')->all());
    }

    public function test_a_study_plan_holds_courses_for_a_term(): void
    {
        $profile = StudentProfile::factory()->create();
        $course = Course::factory()->create(['credit_hours' => 3]);

        $plan = $profile->studyPlans()->create(['target_semester' => 4, 'total_credit_hours' => 3]);
        $plan->courses()->attach($course);
        $summer = $profile->studyPlans()->create(['target_semester' => 4, 'term' => 'summer', 'total_credit_hours' => 0]);

        $this->assertSame('regular', $plan->fresh()->term);
        $this->assertSame('summer', $summer->fresh()->term);
        $this->assertTrue($plan->courses->first()->is($course));
    }

    public function test_a_specialization_groups_courses(): void
    {
        $specialization = Specialization::factory()->create();
        $course = Course::factory()->create();
        $specialization->courses()->attach($course);

        $this->assertTrue($course->specializations->first()->is($specialization));
    }
}
