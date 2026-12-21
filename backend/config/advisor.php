<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Seeded admin account
    |--------------------------------------------------------------------------
    |
    | The admin signs in with this email. Change both values in .env before
    | seeding a shared or production database.
    |
    */

    'admin' => [
        'email' => env('ADMIN_EMAIL', 'admin@academic-advisor.local'),
        'password' => env('ADMIN_PASSWORD', 'Admin@12345'),
    ],

];
