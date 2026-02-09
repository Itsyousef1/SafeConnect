<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Authentication Settings
    |--------------------------------------------------------------------------
    */
    'defaults' => [
        // Default guard is fine, but we will use auth:mobile or auth:webuser in routes
        'guard' => 'web',
        'passwords' => 'users',
    ],

    /*
    |--------------------------------------------------------------------------
    | Authentication Guards
    |--------------------------------------------------------------------------
    */
    'guards' => [

        // Normal web sessions (optional)
        'web' => [
            'driver' => 'session',
            'provider' => 'users',
        ],

        // ✅ Mobile API guard (Sanctum + User model)
        'mobile' => [
            'driver' => 'sanctum',
            'provider' => 'users',
        ],

        // ✅ Web API guard (Sanctum + WebUser model)
        'webuser' => [
            'driver' => 'sanctum',
            'provider' => 'web_users',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | User Providers
    |--------------------------------------------------------------------------
    */
    'providers' => [

        // ✅ Mobile users table (users)
        'users' => [
            'driver' => 'eloquent',
            'model' => App\Models\User::class,
        ],

        // ✅ Web users table (web_users)
        'web_users' => [
            'driver' => 'eloquent',
            'model' => App\Models\WebUser::class,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Resetting Passwords
    |--------------------------------------------------------------------------
    */
    'passwords' => [

        'users' => [
            'provider' => 'users',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],

        'web_users' => [
            'provider' => 'web_users',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
    ],

    'password_timeout' => 10800,
];