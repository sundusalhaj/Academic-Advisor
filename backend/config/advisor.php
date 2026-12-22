<?php

return [

    'admin' => [
        'email' => env('ADMIN_EMAIL', 'admin@academic-advisor.local'),
        'password' => env('ADMIN_PASSWORD', 'Admin@12345'),
    ],

    'pass_grade' => 50,

    'credit_hours' => [
        'regular' => [
            'low_gpa_below' => 2.00,
            'high_gpa_from' => 3.00,
            'low' => 12,
            'default' => 18,
            'high' => 21,
        ],
        'summer' => 9,
    ],

];
