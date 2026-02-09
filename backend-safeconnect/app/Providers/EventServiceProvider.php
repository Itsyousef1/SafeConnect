<?php

namespace App\Providers;

use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Listeners\SendEmailVerificationNotification;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

use App\Events\AlertCreated;
use App\Listeners\SendEmergencySms;

class EventServiceProvider extends ServiceProvider
{
    /**
     * The event listener mappings for the application.
     *
     * @var array<class-string, array<int, class-string>>
     */
    protected $listen = [

        // Default Laravel example (keep it)
        Registered::class => [
            SendEmailVerificationNotification::class,
        ],

        // ✅ SafeConnect: when alert created -> send SMS automatically
        AlertCreated::class => [
            SendEmergencySms::class,
        ],
    ];

    /**
     * Register any events for your application.
     */
    public function boot(): void
    {
        //
    }
}