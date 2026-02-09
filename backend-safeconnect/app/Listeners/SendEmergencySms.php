<?php

namespace App\Listeners;

use App\Events\AlertCreated;
use App\Models\EmergencyContact;
use App\Services\SmsService;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendEmergencySms implements ShouldQueue
{
    public function handle(AlertCreated $event): void
    {
        $alert = $event->alert;

        // Get emergency contacts for this user
        $contacts = EmergencyContact::where('user_id', $alert->user_id)->get();
        if ($contacts->isEmpty()) return;

        $sms = new SmsService();

        $message = "🚨 SafeConnect Alert\n"
            . "Type: {$alert->type}\n"
            . "Message: {$alert->message}\n"
            . "Time: {$alert->created_at}\n"
            . "Please check immediately.";

        foreach ($contacts as $c) {
            if (!$c->phone) continue;
            $sms->send($c->phone, $message);
        }
    }
}