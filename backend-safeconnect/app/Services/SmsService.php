<?php

namespace App\Services;

use Twilio\Rest\Client;

class SmsService
{
    public function send(string $to, string $message): void
    {
        $sid = env("TWILIO_SID");
        $token = env("TWILIO_AUTH_TOKEN");
        $from = env("TWILIO_PHONE");

        $client = new Client($sid, $token);

        $client->messages->create($to, [
            "from" => $from,
            "body" => $message
        ]);
    }
}