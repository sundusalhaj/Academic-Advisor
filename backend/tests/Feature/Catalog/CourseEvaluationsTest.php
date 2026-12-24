<?php

namespace Tests\Feature\Catalog;

use App\Models\Course;
use App\Models\CourseEvaluation;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseEvaluationsTest extends TestCase
{
    use RefreshDatabase;

    private Course $course;

    protected function setUp(): void
    {
        parent::setUp();

        $this->course = Course::factory()->create();
    }

    public function test_evaluations_require_authentication(): void
    {
        $this->getJson($this->url())->assertUnauthorized();
    }

    public function test_an_unknown_course_is_not_found(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/courses/999/evaluations')->assertNotFound();
    }

    public function test_a_course_without_evaluations_has_empty_stats(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson($this->url())->assertOk()->assertExactJson(['data' => [
            'stats' => [
                'count' => 0,
                'difficulty' => ['easy' => 0, 'medium' => 0, 'hard' => 0],
                'recommended_percentage' => null,
            ],
            'items' => [],
        ]]);
    }

    public function test_evaluations_are_listed_newest_first_with_their_stats(): void
    {
        $me = StudentProfile::factory()->create();
        $oldest = $this->evaluate($me, 'easy', true, '2026-01-01');
        $newest = $this->evaluate(StudentProfile::factory()->create(), 'hard', true, '2026-03-01');
        $middle = $this->evaluate(StudentProfile::factory()->create(), 'hard', false, '2026-02-01');
        $this->evaluate($me, 'medium', true, '2026-04-01', Course::factory()->create());
        Sanctum::actingAs($me->user);

        $response = $this->getJson($this->url())
            ->assertOk()
            ->assertJsonPath('data.stats', [
                'count' => 3,
                'difficulty' => ['easy' => 33.3, 'medium' => 0, 'hard' => 66.7],
                'recommended_percentage' => 66.7,
            ]);

        $this->assertSame(
            [$newest->evaluation_id, $middle->evaluation_id, $oldest->evaluation_id],
            array_column($response->json('data.items'), 'id'),
        );
        $this->assertSame([false, false, true], array_column($response->json('data.items'), 'is_mine'));
    }

    public function test_authors_are_anonymous(): void
    {
        $author = StudentProfile::factory()->create(['full_name' => 'سامر الخطيب', 'university_id' => '20219999']);
        $this->evaluate($author, 'easy', true, '2026-01-01');
        Sanctum::actingAs(StudentProfile::factory()->create()->user);

        foreach ([$this->url(), "/api/courses/{$this->course->course_id}"] as $url) {
            $body = json_encode($this->getJson($url)->assertOk()->json(), JSON_UNESCAPED_UNICODE);

            $this->assertStringNotContainsString('سامر الخطيب', $body);
            $this->assertStringNotContainsString('20219999', $body);
            $this->assertStringNotContainsString('user_id', $body);
        }

        $this->assertSame(
            ['id', 'course_id', 'difficulty', 'recommended', 'experience', 'created_at', 'updated_at', 'is_mine'],
            array_keys($this->getJson($this->url())->json('data.items.0')),
        );
    }

    private function url(): string
    {
        return "/api/courses/{$this->course->course_id}/evaluations";
    }

    private function evaluate(StudentProfile $student, string $difficulty, bool $recommended, string $date, ?Course $course = null): CourseEvaluation
    {
        $this->travelTo($date);

        $evaluation = ($course ?? $this->course)->evaluations()->create([
            'user_id' => $student->user_id,
            'difficulty' => $difficulty,
            'recommended' => $recommended,
        ]);

        $this->travelBack();

        return $evaluation;
    }
}
