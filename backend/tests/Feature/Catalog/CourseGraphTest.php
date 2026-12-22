<?php

namespace Tests\Feature\Catalog;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Specialization;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseGraphTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_the_graph_requires_authentication(): void
    {
        $this->getJson('/api/courses/graph')->assertUnauthorized();
    }

    public function test_an_admin_sees_every_course_by_default(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/graph')
            ->assertOk()
            ->assertJsonCount(58, 'data.nodes')
            ->assertJsonCount(32, 'data.edges')
            ->assertJsonPath('data.nodes.0', [
                'id' => $this->id('RQF104'),
                'code' => 'RQF104',
                'name' => 'رياضيات 1',
                'semester_number' => 1,
                'credit_hours' => 3,
                'status' => null,
                'in_career_path' => false,
            ]);
    }

    public function test_edges_go_from_the_prerequisite_to_the_course(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $edges = $this->getJson('/api/courses/graph')->json('data.edges');

        $this->assertContains(['source' => $this->id('RQF104'), 'target' => $this->id('RQF208')], $edges);
        $this->assertContains(['source' => $this->id('RQITC523'), 'target' => $this->id('RQITC628')], $edges);
        $this->assertContains(['source' => $this->id('RQITC521'), 'target' => $this->id('RQITC628')], $edges);
    }

    public function test_a_student_sees_their_own_specialization_by_default(): void
    {
        $this->student('الذكاء الصنعي');

        $response = $this->getJson('/api/courses/graph')
            ->assertOk()
            ->assertJsonCount(50, 'data.nodes')
            ->assertJsonCount(29, 'data.edges');

        $this->assertEdgesStayInsideTheGraph($response);
        $codes = collect($response->json('data.nodes'))->pluck('code');
        $this->assertTrue($codes->contains('RQITE058'));
        $this->assertFalse($codes->contains('RQITE948'));
    }

    public function test_the_specialization_can_be_chosen(): void
    {
        $this->student('الذكاء الصنعي');
        $se = Specialization::where('specialization_name', 'هندسة البرمجيات ونظم المعلومات')->sole();

        $response = $this->getJson("/api/courses/graph?specialization_id={$se->specialization_id}")
            ->assertOk()
            ->assertJsonCount(50, 'data.nodes')
            ->assertJsonCount(32, 'data.edges');

        $this->assertTrue(collect($response->json('data.nodes'))->pluck('code')->contains('RQITE948'));
    }

    public function test_a_student_without_a_specialization_sees_every_course(): void
    {
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        $this->getJson('/api/courses/graph')->assertOk()->assertJsonCount(58, 'data.nodes');
    }

    public function test_nodes_carry_the_students_status_and_career_path(): void
    {
        $student = $this->student('هندسة البرمجيات ونظم المعلومات');
        $path = CareerPath::create(['path_name' => 'Backend', 'description' => 'Server side']);
        $path->courses()->attach($this->id('RQITC625'), ['relevance_level' => 5]);
        $student->update(['career_path_id' => $path->career_path_id]);
        $student->completedCourses()->attach([
            $this->id('RQF104') => ['status' => 'passed'],
            $this->id('RQF208') => ['status' => 'failed'],
        ]);

        $nodes = collect($this->getJson('/api/courses/graph')->assertOk()->json('data.nodes'))->keyBy('code');

        $this->assertSame('passed', $nodes['RQF104']['status']);
        $this->assertSame('failed', $nodes['RQF208']['status']);
        $this->assertNull($nodes['RQF313']['status']);
        $this->assertTrue($nodes['RQITC625']['in_career_path']);
        $this->assertFalse($nodes['RQITC626']['in_career_path']);
    }

    public function test_an_unknown_specialization_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/graph?specialization_id=999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['specialization_id']);
    }

    private function student(string $specialization): StudentProfile
    {
        $profile = StudentProfile::factory()->create([
            'specialization_id' => Specialization::where('specialization_name', $specialization)->value('specialization_id'),
        ]);
        Sanctum::actingAs($profile->user);

        return $profile;
    }

    private function id(string $code): int
    {
        return Course::where('course_code', $code)->value('course_id');
    }

    private function assertEdgesStayInsideTheGraph(TestResponse $response): void
    {
        $ids = collect($response->json('data.nodes'))->pluck('id');

        foreach ($response->json('data.edges') as $edge) {
            $this->assertTrue($ids->contains($edge['source']) && $ids->contains($edge['target']));
        }
    }
}
