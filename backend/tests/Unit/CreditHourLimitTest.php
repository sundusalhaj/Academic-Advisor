<?php

namespace Tests\Unit;

use App\Services\CreditHourLimit;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CreditHourLimitTest extends TestCase
{
    public static function limits(): array
    {
        return [
            'regular, lowest GPA' => ['regular', 0.0, 12],
            'regular, just below 2' => ['regular', 1.99, 12],
            'regular, exactly 2' => ['regular', 2.00, 18],
            'regular, just below 3' => ['regular', 2.99, 18],
            'regular, exactly 3' => ['regular', 3.00, 21],
            'regular, highest GPA' => ['regular', 4.00, 21],
            'regular, no GPA' => ['regular', null, 18],
            'summer, low GPA' => ['summer', 1.99, 9],
            'summer, high GPA' => ['summer', 4.00, 9],
            'summer, no GPA' => ['summer', null, 9],
        ];
    }

    #[DataProvider('limits')]
    public function test_the_limit_depends_on_the_term_and_the_gpa(string $term, ?float $gpa, int $expected): void
    {
        $this->assertSame($expected, (new CreditHourLimit)->for($term, $gpa));
    }

    public function test_the_limits_come_from_the_configuration(): void
    {
        config(['advisor.credit_hours.regular.high' => 24, 'advisor.credit_hours.summer' => 10]);

        $this->assertSame(24, (new CreditHourLimit)->for('regular', 3.5));
        $this->assertSame(10, (new CreditHourLimit)->for('summer', 3.5));
    }
}
