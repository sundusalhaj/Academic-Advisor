<?php

namespace App\Services;

use App\Models\StudyPlan;

class CreditHourLimit
{
    public function for(string $term, ?float $gpa): int
    {
        if ($term === StudyPlan::TERM_SUMMER) {
            return config('advisor.credit_hours.summer');
        }

        $limits = config('advisor.credit_hours.regular');

        return match (true) {
            $gpa === null => $limits['default'],
            $gpa < $limits['low_gpa_below'] => $limits['low'],
            $gpa >= $limits['high_gpa_from'] => $limits['high'],
            default => $limits['default'],
        };
    }
}
